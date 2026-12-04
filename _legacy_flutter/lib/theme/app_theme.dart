import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

ThemeData appTheme() {
  const p = Color(0xFFB3C5FF);
  const s = Color(0xFF4EDEA3);
  const bg = Color(0xFF0A0A0C);
  const sf = Color(0xFF131315);
  const sm = Color(0xFF222224);
  const sh = Color(0xFF2C2C2E);
  const st = Color(0xFF363639);
  const onS = Color(0xFFE4E2E0);
  const ol = Color(0xFF8C90A1);
  const olV = Color(0xFF3E3E44);

  final cs = ColorScheme(
    brightness: Brightness.dark,
    primary: p, onPrimary: const Color(0xFF002B75),
    primaryContainer: const Color(0xFF0066FF), onPrimaryContainer: const Color(0xFFF8F7FF),
    secondary: s, onSecondary: const Color(0xFF003824),
    surface: sf, onSurface: onS,
    surfaceContainerHighest: st, surfaceContainerHigh: sh,
    surfaceContainer: sm, surfaceContainerLow: const Color(0xFF1C1C1E),
    surfaceContainerLowest: bg,
    error: const Color(0xFFFFB4AB), onError: const Color(0xFF690005),
    outline: ol, outlineVariant: olV,
  );

  return ThemeData(
    colorScheme: cs,
    useMaterial3: true,
    scaffoldBackgroundColor: sf,
    textTheme: GoogleFonts.interTextTheme(ThemeData.dark().textTheme),
    dividerTheme: const DividerThemeData(color: olV, thickness: 1, space: 0),
    cardTheme: const CardThemeData(shape: RoundedRectangleBorder(borderRadius: BorderRadius.all(Radius.circular(6))), margin: EdgeInsets.zero),
    inputDecorationTheme: InputDecorationTheme(
      filled: true, fillColor: bg, isDense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(4), borderSide: const BorderSide(color: olV)),
      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(4), borderSide: const BorderSide(color: olV)),
      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(4), borderSide: const BorderSide(color: p)),
      hintStyle: GoogleFonts.jetBrainsMono(fontSize: 10, color: olV),
    ),
    tooltipTheme: TooltipThemeData(
      decoration: BoxDecoration(color: st, borderRadius: BorderRadius.circular(4)),
      textStyle: GoogleFonts.jetBrainsMono(fontSize: 10, color: onS),
    ),
    scrollbarTheme: ScrollbarThemeData(
      thumbColor: WidgetStateProperty.all(olV),
      thickness: WidgetStateProperty.all(4),
      radius: const Radius.circular(2),
    ),
  );
}
