import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../risk/risk_assessor.dart';
import 'mock_payment_screen.dart';
import 'qr_scan_screen.dart';
import 'result_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({
    super.key,
    required this.language,
    this.initialText,
    this.onToggleTheme,
  });

  final String language;
  final String? initialText;
  final VoidCallback? onToggleTheme;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _messageController = TextEditingController();
  final _messageFocusNode = FocusNode();
  final _messageFieldKey = GlobalKey();
  final _riskAssessor = RiskAssessor();

  @override
  void initState() {
    super.initState();
    _messageController.text = widget.initialText ?? '';
  }

  @override
  void didUpdateWidget(covariant HomeScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.initialText != null &&
        widget.initialText != oldWidget.initialText) {
      _messageController.text = widget.initialText!;
    }
  }

  @override
  void dispose() {
    _messageController.dispose();
    _messageFocusNode.dispose();
    super.dispose();
  }

  Future<void> _checkMessage([String? text]) async {
    final message = (text ?? _messageController.text).trim();
    if (message.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Paste a message or scan a QR code first.'),
        ),
      );
      return;
    }
    _messageController.text = message;
    final assessment = _riskAssessor.assess(message, language: widget.language);
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder:
            (_) => ResultScreen(
              language: widget.language,
              message: message,
              assessment: assessment,
            ),
      ),
    );
  }

  Future<void> _pasteFromClipboard() async {
    final data = await Clipboard.getData(Clipboard.kTextPlain);
    if (!mounted || data?.text == null) return;
    _messageController.text = data!.text!;
  }

  Future<void> _scanQr() async {
    final payload = await Navigator.of(context).push<String>(
      MaterialPageRoute<String>(builder: (_) => const QrScanScreen()),
    );
    if (payload != null && mounted) await _checkMessage(payload);
  }

  Future<void> _focusMessageField() async {
    final fieldContext = _messageFieldKey.currentContext;
    if (fieldContext != null) {
      await Scrollable.ensureVisible(
        fieldContext,
        duration: const Duration(milliseconds: 350),
        curve: Curves.easeInOutCubic,
        alignment: .15,
      );
    }
    if (mounted) _messageFocusNode.requestFocus();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Scaffold(
      appBar: AppBar(
        titleSpacing: 20,
        title: Row(
          children: [
            Container(
              width: 34,
              height: 34,
              alignment: Alignment.center,
              color: scheme.primary,
              child: Text(
                'PR',
                style: TextStyle(
                  color: scheme.onPrimary,
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
            const SizedBox(width: 10),
            const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('PayRight', style: TextStyle(fontWeight: FontWeight.w700)),
                Text(
                  'SAATHI · SAFETY TOOLS',
                  style: TextStyle(fontSize: 9, letterSpacing: 1),
                ),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: dark ? 'Switch to light theme' : 'Switch to dark theme',
            onPressed: widget.onToggleTheme,
            icon: Icon(
              dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined,
            ),
          ),
          TextButton(
            onPressed:
                () => Navigator.of(context).pushReplacementNamed('/language'),
            child: Text(widget.language),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: SafeArea(
        top: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
          children: [
            Text(
              'PERSONAL SCAM SHIELD · ON DEVICE',
              style: TextStyle(
                color: scheme.primary,
                fontSize: 10,
                fontWeight: FontWeight.w700,
                letterSpacing: 1.1,
              ),
            ),
            const SizedBox(height: 12),
            Text.rich(
              TextSpan(
                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  height: .98,
                  fontWeight: FontWeight.w700,
                  letterSpacing: -1.2,
                ),
                children: [
                  const TextSpan(text: 'Pause. Check.\n'),
                  TextSpan(
                    text: 'Pay safely.',
                    style: TextStyle(color: scheme.primary),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 10),
            Text(
              'Take a moment before you tap a link or approve a payment.',
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            const SizedBox(height: 20),
            const InteractiveSafetyIllustration(height: 260),
            const SizedBox(height: 26),
            _sectionLabel(context, 'CHOOSE WHAT YOU NEED'),
            const SizedBox(height: 10),
            _ActionCard(
              icon: Icons.sms_outlined,
              title: 'Check a message',
              subtitle: 'Paste a text and see its warning signs.',
              onTap: _focusMessageField,
            ),
            _ActionCard(
              icon: Icons.qr_code_scanner,
              title: 'Scan a payment QR',
              subtitle: 'Read the payment details before acting.',
              onTap: _scanQr,
            ),
            _ActionCard(
              icon: Icons.account_balance_wallet_outlined,
              title: 'Try a safe payment demo',
              subtitle: 'Review a simulated UPI request. No money moves.',
              onTap:
                  () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder:
                          (_) => MockPaymentScreen(language: widget.language),
                    ),
                  ),
            ),
            const SizedBox(height: 24),
            _sectionLabel(context, 'CHECK A MESSAGE'),
            const SizedBox(height: 10),
            TextField(
              key: _messageFieldKey,
              controller: _messageController,
              focusNode: _messageFocusNode,
              minLines: 4,
              maxLines: 7,
              maxLength: 2000,
              decoration: const InputDecoration(
                labelText: 'Paste message or UPI payment text',
                alignLabelWithHint: true,
                helperText: 'Your text stays on this device.',
              ),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                OutlinedButton.icon(
                  onPressed: _pasteFromClipboard,
                  icon: const Icon(Icons.content_paste, size: 18),
                  label: const Text('Paste'),
                ),
                FilledButton.icon(
                  onPressed: () => _checkMessage(),
                  icon: const Icon(Icons.shield_outlined, size: 19),
                  label: const Text('Check this message'),
                ),
              ],
            ),
            const SizedBox(height: 22),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                border: Border(
                  left: BorderSide(color: scheme.primary, width: 3),
                ),
                color: scheme.surface,
              ),
              child: const Text(
                'A green result is not proof that a message is genuine. Never share your UPI PIN.',
                style: TextStyle(fontSize: 12, height: 1.45),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _sectionLabel(BuildContext context, String label) => Text(
    label,
    style: TextStyle(
      color: Theme.of(context).colorScheme.primary,
      fontSize: 10,
      fontWeight: FontWeight.w700,
      letterSpacing: 1.1,
    ),
  );
}

class _ActionCard extends StatelessWidget {
  const _ActionCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          child: Row(
            children: [
              Container(
                width: 42,
                height: 42,
                alignment: Alignment.center,
                color: scheme.primary.withOpacity(.12),
                child: Icon(icon, color: scheme.primary),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      subtitle,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              const Icon(Icons.arrow_forward, size: 18),
            ],
          ),
        ),
      ),
    );
  }
}

class InteractiveSafetyIllustration extends StatefulWidget {
  const InteractiveSafetyIllustration({super.key, required this.height});

  final double height;

  @override
  State<InteractiveSafetyIllustration> createState() =>
      _InteractiveSafetyIllustrationState();
}

class _InteractiveSafetyIllustrationState
    extends State<InteractiveSafetyIllustration> {
  double _tiltX = 0;
  double _tiltY = 0;

  void _updateTilt(Offset position, Size size) {
    setState(() {
      _tiltY = ((position.dx / size.width) - .5) * .12;
      _tiltX = ((position.dy / size.height) - .5) * -.10;
    });
  }

  void _resetTilt() => setState(() {
    _tiltX = 0;
    _tiltY = 0;
  });

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return MouseRegion(
      onHover: (event) {
        final box = context.findRenderObject() as RenderBox?;
        if (box != null) _updateTilt(event.localPosition, box.size);
      },
      onExit: (_) => _resetTilt(),
      child: GestureDetector(
        onPanUpdate: (event) {
          final box = context.findRenderObject() as RenderBox?;
          if (box != null)
            _updateTilt(box.globalToLocal(event.globalPosition), box.size);
        },
        onPanEnd: (_) => _resetTilt(),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 120),
          curve: Curves.easeOutCubic,
          height: widget.height,
          transformAlignment: Alignment.center,
          transform:
              Matrix4.identity()
                ..setEntry(3, 2, .001)
                ..rotateX(_tiltX)
                ..rotateY(_tiltY),
          decoration: BoxDecoration(
            color: scheme.onSurface,
            border: Border.all(color: scheme.primary, width: 1.5),
          ),
          child: CustomPaint(
            painter: _SafetyIllustrationPainter(
              background: const Color(0xFF2F1C0B),
              paper: const Color(0xFFFFFAF0),
              accent: scheme.primary,
              secondary: scheme.tertiary,
              grid: const Color(0xFFD6A844).withOpacity(.22),
            ),
            child: Stack(
              children: [
                const Positioned(
                  left: 14,
                  top: 12,
                  child: Text(
                    '01 / SCAM SHIELD',
                    style: TextStyle(
                      color: Color(0xFFFFE8B0),
                      fontSize: 9,
                      letterSpacing: 1.1,
                    ),
                  ),
                ),
                Positioned(
                  right: 14,
                  bottom: 12,
                  child: Text(
                    'PAYRIGHT SAATHI',
                    style: const TextStyle(
                      color: Color(0xFFFFE8B0),
                      fontSize: 9,
                      letterSpacing: 1.2,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _SafetyIllustrationPainter extends CustomPainter {
  const _SafetyIllustrationPainter({
    required this.background,
    required this.paper,
    required this.accent,
    required this.secondary,
    required this.grid,
  });

  final Color background;
  final Color paper;
  final Color accent;
  final Color secondary;
  final Color grid;

  void _label(
    Canvas canvas,
    String value,
    Offset point,
    double size,
    Color color, {
    FontWeight weight = FontWeight.w500,
  }) {
    final painter = TextPainter(
      text: TextSpan(
        text: value,
        style: TextStyle(color: color, fontSize: size, fontWeight: weight),
      ),
      textDirection: TextDirection.ltr,
      maxLines: 1,
    )..layout();
    painter.paint(canvas, point);
  }

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final fill = Paint()..style = PaintingStyle.fill;
    fill.color = background;
    canvas.drawRect(Offset.zero & size, fill);
    final line =
        Paint()
          ..color = grid
          ..strokeWidth = 1;
    for (var x = 20.0; x < w; x += 24) {
      canvas.drawLine(Offset(x, 0), Offset(x, h), line);
    }
    for (var y = 20.0; y < h; y += 24) {
      canvas.drawLine(Offset(0, y), Offset(w, y), line);
    }
    fill.color = accent.withValues(alpha: .85);
    canvas.drawCircle(Offset(w * .82, h * .25), 30, fill);

    final shield =
        Path()
          ..moveTo(w * .70, h * .28)
          ..lineTo(w * .91, h * .36)
          ..lineTo(w * .90, h * .63)
          ..cubicTo(w * .89, h * .78, w * .78, h * .86, w * .70, h * .90)
          ..cubicTo(w * .61, h * .86, w * .51, h * .78, w * .50, h * .63)
          ..lineTo(w * .50, h * .36)
          ..close();
    fill
      ..color = secondary
      ..style = PaintingStyle.fill;
    canvas.drawPath(shield, fill);
    fill
      ..color = paper
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2;
    canvas.drawPath(shield, fill);
    final check =
        Paint()
          ..color = paper
          ..strokeWidth = 6
          ..strokeCap = StrokeCap.square
          ..style = PaintingStyle.stroke;
    canvas.drawPath(
      Path()
        ..moveTo(w * .62, h * .57)
        ..lineTo(w * .68, h * .64)
        ..lineTo(w * .80, h * .48),
      check,
    );

    final phone = Rect.fromLTWH(w * .12, h * .14, w * .48, h * .73);
    fill
      ..color = paper
      ..style = PaintingStyle.fill;
    canvas.drawRect(phone, fill);
    fill.color = background.withValues(alpha: .08);
    final screen = phone.deflate(10);
    canvas.drawRect(screen, fill);
    final phoneText = background.computeLuminance() > .45 ? background : paper;
    _label(
      canvas,
      'PAYRIGHT SAATHI',
      Offset(phone.left + 18, phone.top + 27),
      9,
      accent,
      weight: FontWeight.w700,
    );
    final alert = Rect.fromLTWH(
      phone.left + 16,
      phone.top + 47,
      phone.width - 32,
      25,
    );
    fill.color = accent;
    canvas.drawRect(alert, fill);
    _label(
      canvas,
      'MESSAGE ALERT',
      Offset(alert.left + 8, alert.top + 8),
      8,
      phoneText,
      weight: FontWeight.w700,
    );
    _label(
      canvas,
      'Refund is ready.',
      Offset(phone.left + 17, phone.top + 94),
      13,
      phoneText,
      weight: FontWeight.w700,
    );
    _label(
      canvas,
      'Enter UPI PIN to',
      Offset(phone.left + 17, phone.top + 117),
      10,
      phoneText,
    );
    _label(
      canvas,
      'receive your money.',
      Offset(phone.left + 17, phone.top + 132),
      10,
      phoneText,
    );
    fill.color = background;
    canvas.drawRect(
      Rect.fromLTWH(phone.left + 16, phone.top + 158, phone.width - 32, 31),
      fill,
    );
    _label(
      canvas,
      'CHECK BEFORE PAYING',
      Offset(phone.left + 25, phone.top + 169),
      8,
      paper,
      weight: FontWeight.w700,
    );

    fill
      ..color = secondary
      ..style = PaintingStyle.fill;
    final pixel = 8.0;
    canvas.drawRect(Rect.fromLTWH(w * .91, h * .78, pixel, pixel), fill);
    fill.color = accent;
    canvas.drawRect(Rect.fromLTWH(w * .68, h * .15, pixel, pixel), fill);
  }

  @override
  bool shouldRepaint(covariant _SafetyIllustrationPainter oldDelegate) =>
      oldDelegate.background != background ||
      oldDelegate.paper != paper ||
      oldDelegate.accent != accent ||
      oldDelegate.secondary != secondary ||
      oldDelegate.grid != grid;
}
