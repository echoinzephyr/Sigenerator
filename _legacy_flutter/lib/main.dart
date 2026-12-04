import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:window_manager/window_manager.dart';
import 'app.dart';
import 'rendering/sign_painter.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Preload mishanguc textures
  await preloadTextures();

  // ── Window manager setup ──
  await windowManager.ensureInitialized();

  const windowOptions = WindowOptions(
    size: Size(1280, 800),
    minimumSize: Size(900, 600),
    center: true,
    title: 'Sign Generation',
    backgroundColor: Colors.transparent,
    skipTaskbar: false,
    titleBarStyle: TitleBarStyle.normal,
  );

  await windowManager.waitUntilReadyToShow(windowOptions, () async {
    await windowManager.show();
    await windowManager.focus();
  });

  // ── Launch app ──
  runApp(
    const ProviderScope(
      child: SignGenerationApp(),
    ),
  );
}
