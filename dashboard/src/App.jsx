import React, { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
const COLORS = ["#a96e28", "#c96643", "#5f8050", "#8265a5", "#d8aa42", "#4a8a88", "#845f43"];
const TYPE_LABELS = {
  collect_request: "Collect request",
  kyc_expiry: "KYC expiry",
  prize: "Prize / lottery",
  fake_refund: "Fake refund",
  account_block: "Account block",
  lookalike_link: "Lookalike link",
  other_scam: "Other scam",
};

function number(value) {
  return new Intl.NumberFormat("en-IN").format(value || 0);
}

function timeAgo(value) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (!Number.isFinite(seconds)) return "Recently";
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return new Date(value).toLocaleDateString();
}

async function fetchJson(path, signal) {
  const response = await fetch(`${API_BASE}${path}`, { signal });
  if (!response.ok) throw new Error(`API returned ${response.status}`);
  return response.json();
}

function StatCard({ label, value, note }) {
  return (
    <article className="stat-card">
      <span className="stat-label">{label}</span>
      <strong>{number(value)}</strong>
      <span className="stat-note">{note}</span>
    </article>
  );
}

function ChartCard({ title, subtitle, children, className = "" }) {
  return (
    <section className={`chart-card ${className}`}>
      <div className="section-heading">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

const VERDICT_COPY = {
  English: {
    green: "No common scam warning signs were detected.",
    amber: "Some warning signs found. Verify before paying.",
    red: "Strong scam warning signs. Do not pay or share your PIN.",
  },
  Hindi: {
    green: "धोखाधड़ी के सामान्य संकेत नहीं मिले।",
    amber: "कुछ चेतावनी संकेत मिले। भुगतान से पहले जाँचें।",
    red: "धोखाधड़ी के प्रबल संकेत हैं। पैसे न भेजें और PIN साझा न करें।",
  },
  Telugu: {
    green: "సాధారణ మోస సూచనలు కనిపించలేదు.",
    amber: "కొన్ని హెచ్చరిక సూచనలు ఉన్నాయి. చెల్లించే ముందు తనిఖీ చేయండి.",
    red: "మోసానికి బలమైన సూచనలు ఉన్నాయి. డబ్బు పంపకండి, PIN పంచుకోకండి.",
  },
  Tamil: {
    green: "பொதுவான மோசடி எச்சரிக்கை அறிகுறிகள் இல்லை.",
    amber: "சில எச்சரிக்கை அறிகுறிகள் உள்ளன. பணம் செலுத்தும் முன் சரிபார்க்கவும்.",
    red: "மோசடிக்கான வலுவான அறிகுறிகள் உள்ளன. பணம் அனுப்பவோ PIN பகிரவோ வேண்டாம்.",
  },
  Hinglish: {
    green: "Scam ke common warning signs nahi mile.",
    amber: "Kuch warning signs mile. Pay karne se pehle verify karo.",
    red: "Scam ke strong signs hain. Pay mat karo, PIN share mat karo.",
  },
  Tanglish: {
    green: "Common scam warning signs edhuvum kidaikkala.",
    amber: "Sila warning signs irukku. Pay panna munnaadi verify pannunga.",
    red: "Scam signs strong-aa irukku. Pay pannadheenga, PIN share pannadheenga.",
  },
  Tenglish: {
    green: "Common scam warning signs kanipinchaledu.",
    amber: "Konni warning signs unnayi. Pay chese mundu verify cheyyandi.",
    red: "Scam signs strong-ga unnayi. Pay cheyyakandi, PIN share cheyyakandi.",
  },
};

const SAMPLE_MESSAGES = [
  {
    label: "Pay to receive a refund",
    message: "Your refund is ready. Approve this UPI collect request and enter your PIN to receive the money today.",
  },
  {
    label: "KYC expiry link",
    message: "URGENT: Your bank account will be blocked today. Update KYC immediately at http://bit.ly/kyc-update",
  },
  {
    label: "Prize claim",
    message: "Congratulations! You won a prize. Click this link to claim your reward now.",
  },
  {
    label: "Routine bank notice",
    message: "Your account statement is available in the official bank app. Never share your OTP or PIN.",
  },
];

function assessDemoMessage(message, language) {
  const text = message.toLowerCase();
  const signals = [];
  let score = 0;
  const addSignal = (points, label) => {
    score += points;
    signals.push(label);
  };

  if (/(collect\s+(?:payment\s+)?request|request\s+to\s+collect|pay\s+to\s+receive|paise\s+(?:paane|lene)|డబ్బు పొందడానికి|பணம் பெற)/i.test(text)) {
    addSignal(35, "A collect request is framed as a way to receive money.");
  }
  if (/(kyc|account|bank|pan|aadhaar|electricity|bijli|sim|\b(?:blocked|suspended|expire[sd]?|बंद|तुरंत|వెంటనే|உடனே)\b)/i.test(text) && /(urgent|immediately|today|act now|abhi|turant|अभी|तुरंत|ఇప్పుడే|விரைவில்)/i.test(text)) {
    addSignal(35, "Urgency is paired with an account or service threat.");
  }
  if (/(lottery|prize|won|winner|reward|claim|inaam|इनाम|లాటరీ|பரிசு)/i.test(text) && /(click|link|claim|pay|send|verify|करें|క్లిక్|பெற)/i.test(text)) {
    addSignal(35, "A prize or reward is tied to an action.");
  }
  if (/(https?:\/\/|www\.)/i.test(text)) {
    const shortener = /bit\.ly|tinyurl\.com|t\.co|goo\.gl|cutt\.ly|is\.gd|rb\.gy/i.test(text);
    if (shortener) addSignal(25, "The message contains a shortened link.");
  }
  if (/(pin|otp|password|share your|enter your|upi pin)/i.test(text) && /(refund|receive|get money|claim|reward|prize|kyc)/i.test(text)) {
    addSignal(35, "Sensitive credentials are requested in a money-related message.");
  }

  const verdict = score >= 60 ? "red" : score >= 30 ? "amber" : "green";
  return {
    verdict,
    score: Math.min(score, 100),
    reason: VERDICT_COPY[language]?.[verdict] || VERDICT_COPY.English[verdict],
    signals: signals.length ? signals : ["No common warning pattern matched this demo check."],
  };
}

function assessDemoLink(value) {
  let url;
  try {
    url = new URL(value.match(/^https?:\/\//i) ? value : `https://${value}`);
  } catch {
    return { verdict: "amber", score: 30, reason: "This does not look like a complete web address.", signals: ["Check the address carefully before opening it."] };
  }
  const host = url.hostname.toLowerCase();
  const shortener = /(^|\.)(bit\.ly|tinyurl\.com|t\.co|goo\.gl|cutt\.ly|is\.gd|rb\.gy)$/.test(host);
  const rawIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
  const suspicious = shortener || rawIp || host.startsWith("xn--") || host.includes("xn--");
  return suspicious
    ? { verdict: "red", score: 65, reason: "This address has a link pattern that deserves extra caution.", signals: [shortener ? "Link-shortening service hides the final destination." : rawIp ? "The address uses a raw IP instead of a recognizable domain." : "The domain contains an encoded internationalized name."] }
    : { verdict: "amber", score: 30, reason: "A familiar-looking address is not proof that a site is genuine.", signals: ["Open your bank or service from its official app instead of following an unexpected message link."] };
}

function VerdictPanel({ result }) {
  if (!result) {
    return (
      <aside className="result-panel result-empty" aria-live="polite">
        <span className="result-kicker">YOUR CHECK</span>
        <div className="result-placeholder" aria-hidden="true">?</div>
        <h2>Check before you act</h2>
        <p>Your result will appear here. This browser demo uses a small local heuristic.</p>
        <div className="privacy-note"><span aria-hidden="true">●</span> Nothing you enter is sent to the API.</div>
      </aside>
    );
  }
  return (
    <aside className={`result-panel verdict-${result.verdict}`} aria-live="polite">
      <span className="result-kicker">DEMO RESULT · {result.score}/100 SIGNAL SCORE</span>
      <span className="verdict-word">{result.verdict.toUpperCase()}</span>
      <h2>{result.reason}</h2>
      <ul className="signal-list">
        {result.signals.map((signal) => <li key={signal}>{signal}</li>)}
      </ul>
      <div className="privacy-note"><span aria-hidden="true">●</span> Checked in this browser only.</div>
    </aside>
  );
}

function ShieldExperience({ language, setLanguage }) {
  const [tool, setTool] = useState("message");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [amount, setAmount] = useState("500");
  const [receiver, setReceiver] = useState("merchant@upi");
  const [receiveRequest, setReceiveRequest] = useState(true);
  const [result, setResult] = useState(null);

  function runCheck(event) {
    event.preventDefault();
    if (tool === "message") {
      setResult(message.trim() ? assessDemoMessage(message, language) : null);
    } else if (tool === "link") {
      setResult(link.trim() ? assessDemoLink(link.trim()) : null);
    } else {
      setResult(receiveRequest
        ? { verdict: "red", score: 85, reason: "You never need to enter your UPI PIN to receive money.", signals: [`A request says you must pay or approve to receive ₹${amount || "0"}.`, `Review the request from ${receiver || "this payee"} in your UPI app; do not approve it.`] }
        : { verdict: "amber", score: 30, reason: "Confirm the payee and amount in your UPI app before approving.", signals: [`Payment request for ₹${amount || "0"} to ${receiver || "an unknown payee"}.`, "This is a mock flow; no payment is initiated."] });
    }
  }

  return (
    <section className="shield-page">
      <div className="shield-heading">
        <div>
          <p className="eyebrow">PERSONAL SCAM SHIELD · DEMO</p>
          <h1>Pause before you pay.</h1>
          <p className="intro-copy">Check a suspicious message, link, or payment request on this device.</p>
        </div>
        <label className="language-select">Reason language
          <select value={language} onChange={(event) => setLanguage(event.target.value)}>
            {Object.keys(VERDICT_COPY).map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>

      <div className="shield-layout">
        <div className="check-workspace">
          <div className="tool-tabs" role="tablist" aria-label="Choose what to check">
            {[ ["message", "Message"], ["link", "Link"], ["upi", "UPI request"] ].map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tool === id} className={tool === id ? "is-active" : ""} onClick={() => { setTool(id); setResult(null); }}>{label}</button>
            ))}
          </div>

          <form className="check-form" onSubmit={runCheck}>
            {tool === "message" && (
              <>
                <label htmlFor="message-input">Paste the message you want to check</label>
                <textarea id="message-input" rows="7" maxLength={2000} value={message} onChange={(event) => { setMessage(event.target.value); setResult(null); }} placeholder="Paste an SMS or chat message here…" />
                <div className="field-meta"><span>Message stays in this browser</span><span>{message.length}/2000</span></div>
                <div className="sample-row" aria-label="Try a sample message">
                  {SAMPLE_MESSAGES.map((sample) => <button key={sample.label} type="button" className="sample-button" onClick={() => { setMessage(sample.message); setResult(null); }}>{sample.label}</button>)}
                </div>
              </>
            )}
            {tool === "link" && (
              <>
                <label htmlFor="link-input">Suspicious web address</label>
                <input id="link-input" type="text" inputMode="url" autoComplete="url" value={link} onChange={(event) => { setLink(event.target.value); setResult(null); }} placeholder="example.com/verify" />
                <p className="field-help">This demo checks a few visible URL patterns. It does not open the link or verify website ownership.</p>
                <div className="sample-row"><button type="button" className="sample-button" onClick={() => { setLink("http://bit.ly/bank-kyc-now"); setResult(null); }}>Try shortened link</button></div>
              </>
            )}
            {tool === "upi" && (
              <>
                <p className="form-label">Review a mock payment request</p>
                <div className="form-fields">
                  <label>Payee UPI ID<input value={receiver} onChange={(event) => { setReceiver(event.target.value); setResult(null); }} /></label>
                  <label>Amount (₹)<input type="number" min="1" max="1000000" value={amount} onChange={(event) => { setAmount(event.target.value); setResult(null); }} /></label>
                </div>
                <label className="check-option"><input type="checkbox" checked={receiveRequest} onChange={(event) => { setReceiveRequest(event.target.checked); setResult(null); }} /><span>They say I must approve or pay to receive money</span></label>
                <p className="field-help">Mock only: this does not connect to a UPI app or move money.</p>
              </>
            )}
            <button type="submit" className="primary-button">Check locally <span aria-hidden="true">→</span></button>
          </form>
        </div>
        <VerdictPanel result={result} />
      </div>

      <div className="shield-footnote"><strong>Demo limitation</strong><span>This web preview is a lightweight heuristic, not the PayRight mobile app's full risk assessor. When unsure, verify through your bank's official app or phone number.</span></div>
    </section>
  );
}

function HomeExperience({ setView }) {
  function tiltArt(event) {
    if (event.pointerType === "touch") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty("--tilt-x", `${x * 10}deg`);
    event.currentTarget.style.setProperty("--tilt-y", `${y * -9}deg`);
  }

  function resetArt(event) {
    event.currentTarget.style.setProperty("--tilt-x", "0deg");
    event.currentTarget.style.setProperty("--tilt-y", "0deg");
  }

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-hero-copy">
          <p className="eyebrow">PAYRIGHT SAATHI · YOUR DIGITAL SAFETY COMPANION</p>
          <h1>Pause.<br />Check.<br /><span>Pay safely.</span></h1>
          <p className="intro-copy">A calmer way to handle suspicious messages, unfamiliar links, and unexpected payment requests.</p>
          <div className="home-actions">
            <button type="button" className="primary-button" onClick={() => setView("shield")}>Open scam shield <span aria-hidden="true">↗</span></button>
            <a className="primary-button app-download-button" href={`${import.meta.env.BASE_URL}PayRight.apk`} download="PayRight.apk" aria-label="Download the PayRight Android app APK">Get the Android app <span aria-hidden="true">↓</span></a>
            <button type="button" className="home-text-link" onClick={() => setView("signals")}>Explore community signals <span aria-hidden="true">↓</span></button>
          </div>
          <p className="download-note">Android app · APK download · 7 supported languages</p>
        </div>
        <div className="home-art interactive-art" onPointerMove={tiltArt} onPointerLeave={resetArt}>
          <svg className="safety-illustration" viewBox="0 0 500 480" role="img" aria-labelledby="safety-art-title safety-art-desc">
            <title id="safety-art-title">PayRight Saathi scam shield</title>
            <desc id="safety-art-desc">A phone displays a suspicious refund message in front of a protective shield.</desc>
            <defs>
              <pattern id="pixel-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M24 0H0V24" fill="none" stroke="var(--sodium)" strokeOpacity=".13" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="500" height="480" fill="var(--ink)" />
            <rect width="500" height="480" fill="url(#pixel-grid)" />
            <circle className="art-sun" cx="390" cy="91" r="43" fill="var(--blue)" />
            <path d="M0 368h500v112H0z" fill="var(--sodium)" opacity=".09" />
            <path d="M0 389h500M0 414h500M0 439h500" stroke="var(--sodium)" strokeOpacity=".21" strokeWidth="2" />
            <g className="art-shield">
              <path d="M350 162 442 195v77c0 69-42 108-92 133-50-25-92-64-92-133v-77z" fill="var(--green)" stroke="var(--sodium)" strokeWidth="3" />
              <path d="m313 264 25 25 52-57" fill="none" stroke="var(--paper)" strokeWidth="11" strokeLinecap="square" strokeLinejoin="miter" />
              <text x="350" y="345" fill="var(--paper)" fontSize="12" fontWeight="700" textAnchor="middle" letterSpacing="2">PROTECTED</text>
            </g>
            <g className="art-phone">
              <rect x="62" y="54" width="232" height="364" fill="var(--paper)" stroke="var(--sodium)" strokeWidth="3" />
              <rect x="75" y="78" width="206" height="322" fill="var(--field)" />
              <rect x="145" y="64" width="65" height="5" fill="var(--muted-soft)" />
              <text x="92" y="110" fill="var(--muted)" fontSize="10" fontWeight="700" letterSpacing="1.5">PAYRIGHT SAATHI</text>
              <path d="M92 127h172" stroke="var(--ink)" strokeOpacity=".25" />
              <rect x="92" y="148" width="150" height="31" fill="var(--pink)" />
              <text x="105" y="168" fill="var(--ink)" fontSize="10" fontWeight="700" letterSpacing="1">MESSAGE ALERT</text>
              <text x="92" y="211" fill="var(--ink)" fontSize="17" fontWeight="700">Refund is ready.</text>
              <text x="92" y="236" fill="var(--muted)" fontSize="12">Enter your UPI PIN</text>
              <text x="92" y="254" fill="var(--muted)" fontSize="12">to receive the money.</text>
              <path d="M92 275h155" stroke="var(--muted-soft)" strokeOpacity=".35" />
              <rect x="92" y="295" width="158" height="42" fill="var(--ink)" />
              <text x="171" y="321" fill="var(--sodium)" fontSize="12" fontWeight="700" textAnchor="middle">CHECK BEFORE PAYING</text>
              <rect x="145" y="381" width="65" height="5" fill="var(--muted-soft)" />
            </g>
            <rect className="art-pixel pixel-a" x="321" y="91" width="12" height="12" fill="var(--coral)" />
            <rect className="art-pixel pixel-b" x="456" y="341" width="8" height="8" fill="var(--blue)" />
          </svg>
          <span className="home-art-label">01 / SCAM SHIELD</span>
          <span className="home-art-index">PAUSE · CHECK · PROTECT</span>
        </div>
      </section>

      <section className="home-facts" aria-label="PayRight features">
        <div><strong>7</strong><span>languages supported</span></div>
        <div><strong>On device</strong><span>personal message checks</span></div>
        <div><strong>Always</strong><span>pause before you approve</span></div>
      </section>

      <section className="home-tools">
        <div className="home-section-head">
          <p className="eyebrow">A LITTLE MORE CERTAINTY</p>
          <h2>Choose what you want to check.</h2>
        </div>
        <div className="home-tool-grid">
          <button type="button" className="home-tool-card" onClick={() => setView("shield")}>
            <span className="home-tool-number">01 / MESSAGE</span>
            <svg className="tool-visual message-visual" viewBox="0 0 100 66" aria-hidden="true"><path d="M10 8h80v43H45L26 62V51H10z" fill="var(--sodium)" stroke="var(--ink)" strokeWidth="2" /><path d="M22 22h52M22 32h42" stroke="var(--ink)" strokeWidth="3" /><rect x="72" y="40" width="18" height="18" fill="var(--coral)" stroke="var(--ink)" strokeWidth="2" /><path d="M81 44v6m0 3v1" stroke="var(--ink)" strokeWidth="2" /></svg>
            <strong>Something feels off?</strong><span>Check a text before you reply, click, or pay.</span><b aria-hidden="true">↗</b>
          </button>
          <button type="button" className="home-tool-card" onClick={() => setView("shield")}>
            <span className="home-tool-number">02 / PAYMENT</span>
            <svg className="tool-visual payment-visual" viewBox="0 0 100 66" aria-hidden="true"><rect x="18" y="5" width="54" height="58" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" /><rect x="25" y="14" width="40" height="7" fill="var(--blue)" /><text x="45" y="48" fill="var(--ink)" fontSize="25" fontWeight="700" textAnchor="middle">₹</text><path d="M72 43h18m-7-7 7 7-7 7" fill="none" stroke="var(--coral)" strokeWidth="3" /></svg>
            <strong>Review a UPI request</strong><span>Understand why paying to receive money is a warning sign.</span><b aria-hidden="true">↗</b>
          </button>
          <button type="button" className="home-tool-card dark-card" onClick={() => setView("signals")}>
            <span className="home-tool-number">03 / COMMUNITY</span>
            <svg className="tool-visual signal-visual" viewBox="0 0 100 66" aria-hidden="true"><path d="M11 56h78M17 56V38h13v18m8 0V24h13v32m8 0V31h13v25m8 0V12h13v44" fill="var(--blue)" stroke="var(--sodium)" strokeWidth="2" /><circle cx="76" cy="13" r="4" fill="var(--coral)" /></svg>
            <strong>See the wider picture</strong><span>Explore anonymous scam trends and common categories.</span><b aria-hidden="true">↗</b>
          </button>
        </div>
      </section>
      <div className="home-note"><span>YOUR DETAILS STAY YOURS</span><p>Personal checks in this preview stay in your browser. Take a breath, verify through an official channel, and never share your PIN.</p></div>
    </div>
  );
}

function App() {
  const [stats, setStats] = useState(null);
  const [blocklist, setBlocklist] = useState([]);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [view, setView] = useState("home");
  const [language, setLanguage] = useState("English");
  const [theme, setTheme] = useState(() => {
    try { return window.localStorage.getItem("payright.theme") === "dark" ? "dark" : "light"; }
    catch { return "light"; }
  });

  const [motionEnabled, setMotionEnabled] = useState(() => {
    try {
      const saved = window.localStorage.getItem("payright.motion");
      return saved === null
        ? !window.matchMedia("(prefers-reduced-motion: reduce)").matches
        : saved === "on";
    } catch {
      return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
  });

  const navigateTo = useCallback((target) => {
    document.getElementById(`${target}-section`)?.scrollIntoView({
      behavior: motionEnabled ? "smooth" : "auto",
      block: "start",
    });
  }, [motionEnabled]);

  function toggleMotion() {
    setMotionEnabled((current) => {
      const next = !current;
      try { window.localStorage.setItem("payright.motion", next ? "on" : "off"); } catch { /* Motion still works when storage is unavailable. */ }
      return next;
    });
  }

  function toggleTheme() {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      try { window.localStorage.setItem("payright.theme", next); } catch { /* The selected theme still applies for this visit. */ }
      return next;
    });
  }

  const refresh = useCallback(async (signal) => {
    try {
      const [nextStats, nextBlocklist] = await Promise.all([
        fetchJson("/stats?limit=12", signal),
        fetchJson("/blocklist", signal),
      ]);
      setStats(nextStats);
      setBlocklist(nextBlocklist.items || []);
      setLastUpdated(new Date());
      setError("");
    } catch (requestError) {
      if (requestError.name !== "AbortError") {
        setError(requestError instanceof TypeError
          ? `The browser could not connect to ${API_BASE}. Check the API process and its CORS origins, then retry.`
          : `The report API request failed: ${requestError.message}`);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal);
    const timer = window.setInterval(() => refresh(), 10_000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [refresh]);

  useEffect(() => {
    const sections = ["home", "shield", "signals"]
      .map((name) => document.getElementById(`${name}-section`))
      .filter(Boolean);
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setView(visible.target.id.replace("-section", ""));
    }, { rootMargin: "-15% 0px -60% 0px", threshold: [0, 0.2, 0.5] });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const regions = (stats?.by_region || []).map((item) => ({
    ...item,
    region: item.region.length > 15 ? `${item.region.slice(0, 13)}…` : item.region,
  }));
  const scamTypes = (stats?.by_type || []).map((item) => ({
    ...item,
    name: TYPE_LABELS[item.scam_type] || item.scam_type,
  }));
  const languages = stats?.by_language || [];
  const recent = stats?.recent || [];

  return (
    <div className={`app-shell ${motionEnabled ? "motion-on" : "motion-off"}`} data-theme={theme}>
      <PixelTrail enabled={motionEnabled} theme={theme} />
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="PayRight home">
          <span className="brand-mark">PR</span>
          <span><strong>PayRight</strong><small>Saathi · safety tools</small></span>
        </a>
        <span className="sidebar-caption">WORKSPACE</span>
        <nav className="side-nav" aria-label="Main navigation">
          <button type="button" className={view === "home" ? "is-active" : ""} aria-current={view === "home" ? "location" : undefined} onClick={() => navigateTo("home")}><span className="nav-symbol">⌂</span> Home</button>
          <button type="button" className={view === "shield" ? "is-active" : ""} aria-current={view === "shield" ? "location" : undefined} onClick={() => navigateTo("shield")}><span className="nav-symbol">⌕</span> Scam shield</button>
          <button type="button" className={view === "signals" ? "is-active" : ""} aria-current={view === "signals" ? "location" : undefined} onClick={() => navigateTo("signals")}><span className="nav-symbol">▥</span> Community signals</button>
        </nav>
        <div className="sidebar-bottom"><span className="live-dot" /> Offline-first protection<br /><small>Personal checks stay on device</small></div>
      </aside>

      <main className="dashboard">
        <header className="topbar">
          <div className="topbar-title"><span className="page-kicker">PAYRIGHT SAATHI</span><strong>{view === "home" ? "Home" : view === "shield" ? "Scam shield" : "Community signals"}</strong></div>
          <div className="topbar-actions">
            {view === "signals" ? <div className="live-status"><span className="live-dot" /><span>Live overview</span><button type="button" className="refresh-button" onClick={() => refresh()} aria-label="Refresh dashboard">↻</button></div> : <span className="local-status"><span className="live-dot" /> {view === "home" ? "A safer way to pay" : "Runs on this device"}</span>}
            <button type="button" className="theme-toggle" aria-pressed={theme === "dark"} onClick={toggleTheme}>{theme === "dark" ? "Light" : "Dark"} mode</button>
            <button type="button" className="motion-toggle" aria-pressed={motionEnabled} onClick={toggleMotion}>Motion: {motionEnabled ? "on" : "off"}</button>
          </div>
        </header>
        <nav className="mobile-nav" aria-label="Main navigation">
          <button type="button" className={view === "home" ? "is-active" : ""} onClick={() => navigateTo("home")}>Home</button>
          <button type="button" className={view === "shield" ? "is-active" : ""} onClick={() => navigateTo("shield")}>Scam shield</button>
          <button type="button" className={view === "signals" ? "is-active" : ""} onClick={() => navigateTo("signals")}>Community signals</button>
        </nav>

        <div className="page-stage">
          <section id="home-section" className="scroll-section home-section" aria-label="Home">
            <HomeExperience setView={navigateTo} />
          </section>
          <section id="shield-section" className="scroll-section shield-section" aria-label="Scam shield">
            <ShieldExperience language={language} setLanguage={setLanguage} />
          </section>
          <section id="signals-section" className="scroll-section signals-section" aria-label="Community signals">
            <section className="intro">
              <div>
                <p className="eyebrow">ANONYMOUS COMMUNITY SIGNALS</p>
                <h1>Scam activity at a glance</h1>
                <p className="intro-copy">Regional trends reported by PayRight users. Message text and personal identifiers are never collected.</p>
              </div>
              <div className="updated">Auto-refreshes every 10 seconds{lastUpdated && ` · Updated ${lastUpdated.toLocaleTimeString()}`}</div>
            </section>

            {error && (
              <div className="error-banner" role="alert">
                <span>{error}</span>
                <button type="button" onClick={() => refresh()}>Retry</button>
              </div>
            )}

            <section className="stats-grid" aria-label="Summary statistics">
        <StatCard label="Scams blocked" value={stats?.total_blocked} note="Across all reporting regions" />
        <StatCard label="Regions reporting" value={stats?.by_region?.length} note="Aggregated location totals" />
        <StatCard label="Scam categories" value={stats?.by_type?.length} note="Tracked scam patterns" />
        <StatCard label="Blocklist indicators" value={blocklist.length} note="Domains and known indicators" />
      </section>

      <section className="charts-grid">
        <ChartCard title="Scams blocked by region" subtitle="Reported cases by region" className="wide-chart">
          <div className="chart-area">
            {regions.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={regions} margin={{ top: 10, right: 12, left: 0, bottom: 30 }}>
                  <CartesianGrid stroke="var(--muted-soft)" strokeOpacity={0.24} vertical={false} />
                  <XAxis dataKey="region" tick={{ fill: "var(--muted)", fontSize: 10 }} tickLine={false} axisLine={false} angle={-20} textAnchor="end" interval={0} />
                  <YAxis tick={{ fill: "var(--muted)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(value) => [number(value), "Blocked"]} contentStyle={{ backgroundColor: "var(--paper)", border: "1px solid var(--ink)", color: "var(--ink)" }} labelStyle={{ color: "var(--ink)" }} />
                  <Bar dataKey="count" fill="var(--blue)" radius={[0, 0, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState loading={!stats} />}
          </div>
        </ChartCard>

        <ChartCard title="Scam types" subtitle="Share by detected category">
          <div className="chart-area donut-area">
            {scamTypes.length ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={scamTypes} dataKey="count" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3}>
                      {scamTypes.map((entry, index) => <Cell key={entry.scam_type} fill={COLORS[index % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(value) => [number(value), "Reports"]} contentStyle={{ backgroundColor: "var(--paper)", border: "1px solid var(--ink)", color: "var(--ink)" }} labelStyle={{ color: "var(--ink)" }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-total">{number(stats?.total_blocked)}<small>blocked</small></div>
              </>
            ) : <EmptyState loading={!stats} />}
          </div>
          <div className="legend-list">
            {scamTypes.map((item, index) => (
              <div className="legend-item" key={item.scam_type}>
                <span className="legend-dot" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                <span>{item.name}</span><strong>{number(item.count)}</strong>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard title="Language split" subtitle="Reports by user language">
          <div className="language-list">
            {languages.map((item, index) => {
              const percent = stats?.total_blocked ? (item.count / stats.total_blocked) * 100 : 0;
              return (
                <div className="language-item" key={item.language}>
                  <div className="language-label"><span>{item.language}</span><strong>{number(item.count)}</strong></div>
                  <div className="progress-track">
                    <span style={{ width: `${percent}%`, backgroundColor: COLORS[index % COLORS.length] }} />
                  </div>
                </div>
              );
            })}
            {!languages.length && <EmptyState loading={!stats} />}
          </div>
        </ChartCard>

        <ChartCard title="Recent anonymous reports" subtitle="Latest category counts · refreshes every 10 seconds" className="feed-card">
          <div className="feed-list">
            {recent.map((item) => (
              <article className="feed-item" key={item.id}>
                <span className="feed-icon">!</span>
                <div className="feed-copy">
                  <strong>{TYPE_LABELS[item.scam_type] || item.scam_type}</strong>
                  <span>{item.region} · {item.language}</span>
                </div>
                <div className="feed-count"><strong>+{number(item.count)}</strong><small>{timeAgo(item.created_at)}</small></div>
              </article>
            ))}
            {!recent.length && <EmptyState loading={!stats} />}
          </div>
        </ChartCard>
      </section>

      <footer>
        <span>Privacy by design: aggregate region, category, language and count only.</span>
        <span>API: {API_BASE}</span>
      </footer>
          </section>
        </div>
    </main>
    </div>
  );
}

function EmptyState({ loading }) {
  return <div className="empty-state">{loading ? "Loading reports…" : "No report data yet."}</div>;
}

function PixelTrail({ enabled, theme }) {
  useEffect(() => {
    const canvas = document.querySelector(".pointer-trail");
    if (!enabled || !window.matchMedia || !window.matchMedia("(pointer: fine)").matches) return undefined;

    const context = canvas?.getContext("2d");
    if (!context) return undefined;

    const appSurface = document.querySelector(".app-shell");
    const styles = getComputedStyle(appSurface);
    const colors = ["--blue", "--pink", "--green", "--lavender", "--coral", "--mint"]
      .map((name) => styles.getPropertyValue(name).trim());
    const cells = [];
    let lastCell = "";
    let frame = 0;
    let pointer = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const ink = styles.getPropertyValue("--ink").trim();
    const surface = styles.getPropertyValue("--sodium").trim();
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const draw = (now) => {
      context.clearRect(0, 0, width, height);
      for (let index = cells.length - 1; index >= 0; index -= 1) {
        const cell = cells[index];
        const age = now - cell.born;
        if (age >= 420) {
          cells.splice(index, 1);
          continue;
        }
        const inset = age < 140 ? 0 : age < 280 ? 4 : 6;
        const size = age < 140 ? 16 : age < 280 ? 8 : 4;
        context.globalAlpha = age < 140 ? 0.9 : age < 280 ? 0.65 : 0.35;
        context.fillStyle = cell.color;
        context.fillRect(cell.x * 16 + inset, cell.y * 16 + inset, size, size);
      }
      context.globalAlpha = 1;
      if (pointer) {
        const label = "PAYRIGHT SAATHI";
        context.font = '600 9px "Inter Tight", sans-serif';
        const labelWidth = context.measureText(label).width + 14;
        const labelX = Math.min(pointer.x + 18, width - labelWidth - 4);
        const labelY = Math.max(20, Math.min(pointer.y + 20, height - 8));
        context.fillStyle = ink;
        context.fillRect(labelX, labelY - 13, labelWidth, 19);
        context.fillStyle = surface;
        context.fillText(label, labelX + 7, labelY);
      }
      if (cells.length) frame = window.requestAnimationFrame(draw);
      else frame = 0;
    };
    const move = (event) => {
      if (document.elementFromPoint(event.clientX, event.clientY)?.closest(".result-panel")) return;
      pointer = { x: event.clientX, y: event.clientY };
      const x = Math.floor(event.clientX / 16);
      const y = Math.floor(event.clientY / 16);
      const key = `${x},${y}`;
      if (key === lastCell) return;
      lastCell = key;
      cells.push({ x, y, born: performance.now(), color: colors[Math.floor(Math.random() * colors.length)] });
      if (cells.length > 14) cells.shift();
      if (!frame) frame = window.requestAnimationFrame(draw);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      if (frame) window.cancelAnimationFrame(frame);
      context.clearRect(0, 0, width, height);
    };
  }, [enabled, theme]);

  return <canvas className="pointer-trail" aria-hidden="true" />;
}

export default App;
