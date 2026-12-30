import 'package:flutter/material.dart';

class LanguagePickerScreen extends StatelessWidget {
  const LanguagePickerScreen({
    super.key,
    required this.buildHome,
    this.onToggleTheme,
  });

  final Widget Function(String language) buildHome;
  final VoidCallback? onToggleTheme;

  static const languages = [
    ('English', 'English'),
    ('Hindi', 'हिन्दी'),
    ('Telugu', 'తెలుగు'),
    ('Tamil', 'தமிழ்'),
    ('Hinglish', 'Hindi in English letters'),
    ('Tanglish', 'Tamil in English letters'),
    ('Tenglish', 'Telugu in English letters'),
  ];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Scaffold(
      appBar: AppBar(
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
                  fontWeight: FontWeight.w800,
                  fontSize: 12,
                ),
              ),
            ),
            const SizedBox(width: 8),
            const Text('PayRight · Saathi'),
          ],
        ),
        actions: [
          IconButton(
            tooltip: dark ? 'Switch to light theme' : 'Switch to dark theme',
            onPressed: onToggleTheme,
            icon: Icon(
              dark ? Icons.light_mode_outlined : Icons.dark_mode_outlined,
            ),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
          children: [
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: scheme.onSurface,
                border: Border.all(color: scheme.primary),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.shield_outlined, size: 36, color: scheme.primary),
                  const SizedBox(height: 20),
                  Text(
                    'Pause before\nyou pay.',
                    style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                      color: scheme.surface,
                      fontWeight: FontWeight.w700,
                      height: .98,
                      letterSpacing: -1,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Text(
                    'Choose a language to start checking messages on this device.',
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: scheme.surface.withOpacity(.82),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 26),
            Text(
              'GET STARTED',
              style: TextStyle(
                color: scheme.primary,
                fontSize: 10,
                fontWeight: FontWeight.w700,
                letterSpacing: 1.1,
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'Choose your language',
              style: TextStyle(
                fontSize: 25,
                fontWeight: FontWeight.w700,
                letterSpacing: -.5,
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'You can change this later. Your messages stay on this device.',
            ),
            const SizedBox(height: 14),
            for (final (language, displayName) in languages)
              Card(
                margin: const EdgeInsets.only(bottom: 8),
                child: ListTile(
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 3,
                  ),
                  title: Text(displayName),
                  subtitle: language == displayName ? null : Text(language),
                  trailing: const Icon(Icons.arrow_forward, size: 18),
                  onTap:
                      () => Navigator.of(context).pushReplacement(
                        MaterialPageRoute<void>(
                          builder: (_) => buildHome(language),
                        ),
                      ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
