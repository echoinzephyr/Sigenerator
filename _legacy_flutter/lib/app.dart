import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'theme/app_theme.dart';
import 'widgets/editor_page.dart';

class SignGenerationApp extends ConsumerWidget {
  const SignGenerationApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MaterialApp(
      title: 'Sign Generation',
      theme: appTheme(),
      debugShowCheckedModeBanner: false,
      home: const EditorPage(),
    );
  }
}
