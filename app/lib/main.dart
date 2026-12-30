import 'dart:async';

import 'package:flutter/material.dart';
import 'package:receive_sharing_intent/receive_sharing_intent.dart';

import 'screens/home_screen.dart';
import 'screens/language_picker_screen.dart';

void main() {
  runApp(const PayRightApp());
}

class PayRightApp extends StatefulWidget {
  const PayRightApp({super.key});

  @override
  State<PayRightApp> createState() => _PayRightAppState();
}

class _PayRightAppState extends State<PayRightApp> {
  ThemeMode _themeMode = ThemeMode.light;

  void _toggleTheme() {
    setState(() {
      _themeMode =
          _themeMode == ThemeMode.light ? ThemeMode.dark : ThemeMode.light;
    });
  }

  Widget _languagePicker() => LanguagePickerScreen(
    onToggleTheme: _toggleTheme,
    buildHome:
        (language) =>
            PayRightHome(language: language, onToggleTheme: _toggleTheme),
  );

  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'PayRight',
    themeMode: _themeMode,
    theme: _buildTheme(Brightness.light),
    darkTheme: _buildTheme(Brightness.dark),
    home: _languagePicker(),
    routes: {'/language': (_) => _languagePicker()},
  );

  ThemeData _buildTheme(Brightness brightness) {
    final dark = brightness == Brightness.dark;
    const sodium = Color(0xFFDFB65D);
    const ink = Color(0xFF24180D);
    const paper = Color(0xFFFFFAF0);
    const accent = Color(0xFF86521F);
    const darkSodium = Color(0xFF1B160F);
    const darkPaper = Color(0xFF2B2419);
    const darkAccent = Color(0xFFE3B961);
    final scheme = ColorScheme.fromSeed(
      seedColor: dark ? darkAccent : accent,
      brightness: brightness,
      surface: dark ? darkPaper : paper,
    ).copyWith(
      primary: dark ? darkAccent : accent,
      onPrimary: dark ? ink : paper,
      secondary: dark ? const Color(0xFFDF986A) : const Color(0xFFC87A4D),
      tertiary: dark ? const Color(0xFF91B878) : const Color(0xFF47724D),
      surface: dark ? darkPaper : paper,
      onSurface: dark ? const Color(0xFFF7EDDA) : ink,
      error: dark ? const Color(0xFFF17D5A) : const Color(0xFFD56445),
    );
    return ThemeData(
      colorScheme: scheme,
      useMaterial3: true,
      scaffoldBackgroundColor: dark ? darkSodium : sodium,
      appBarTheme: AppBarTheme(
        backgroundColor: dark ? darkSodium : sodium,
        foregroundColor: dark ? const Color(0xFFF7EDDA) : ink,
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardThemeData(
        color: dark ? darkPaper : paper,
        elevation: 0,
        shape: const RoundedRectangleBorder(
          side: BorderSide(color: Color(0x3324140A)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: dark ? const Color(0xFF211B13) : const Color(0xFFFFFDF7),
        border: const OutlineInputBorder(),
        enabledBorder: OutlineInputBorder(
          borderSide: BorderSide(
            color: dark ? const Color(0xFF8B7656) : ink,
          ),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: dark ? darkAccent : ink,
          foregroundColor: dark ? ink : paper,
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 15),
          shape: const RoundedRectangleBorder(),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          shape: const RoundedRectangleBorder(),
        ),
      ),
      dividerColor: dark ? const Color(0xFF4B3A24) : ink,
    );
  }
}

class PayRightHome extends StatefulWidget {
  const PayRightHome({super.key, required this.language, this.onToggleTheme});

  final String language;
  final VoidCallback? onToggleTheme;

  @override
  State<PayRightHome> createState() => _PayRightHomeState();
}

class _PayRightHomeState extends State<PayRightHome> {
  StreamSubscription<List<SharedMediaFile>>? _sharedMediaSubscription;

  @override
  void initState() {
    super.initState();
    _sharedMediaSubscription = ReceiveSharingIntent.instance
        .getMediaStream()
        .listen(_openSharedMedia);
    ReceiveSharingIntent.instance.getInitialMedia().then((media) {
      _openSharedMedia(media);
      ReceiveSharingIntent.instance.reset();
    });
  }

  void _openSharedMedia(List<SharedMediaFile> media) {
    String? content;
    for (final item in media) {
      if (item.type != SharedMediaType.text &&
          item.type != SharedMediaType.url) {
        continue;
      }
      final itemContent =
          item.message?.trim().isNotEmpty == true
              ? item.message!.trim()
              : item.path.trim();
      if (itemContent.isNotEmpty) {
        content = itemContent;
        break;
      }
    }
    if (!mounted || content == null) return;
    _openSharedText(content);
  }

  void _openSharedText(String? text) {
    if (!mounted || text == null || text.trim().isEmpty) return;
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder:
            (_) => HomeScreen(
              language: widget.language,
              initialText: text,
              onToggleTheme: widget.onToggleTheme,
            ),
      ),
    );
  }

  @override
  void dispose() {
    _sharedMediaSubscription?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => HomeScreen(
    language: widget.language,
    onToggleTheme: widget.onToggleTheme,
  );
}
