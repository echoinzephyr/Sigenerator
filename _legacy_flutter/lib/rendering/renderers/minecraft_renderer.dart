import 'package:flutter/material.dart';
import '../../models/text_line_data.dart';
import '../../models/pattern_definitions.dart';

abstract class SignRenderer {
  void drawBackground(Canvas canvas, Size size, dynamic board);
  void drawGrid(Canvas canvas, Size size, dynamic board, bool showGrid);
  void drawTextLine(Canvas canvas, TextLineData line, Size canvasSize, int pixelsPerBlock, String canvasMode);
  void drawPattern(Canvas canvas, PatternDefinition pattern, Size bounds, int color);
}

class MinecraftRenderer extends SignRenderer {
  @override
  void drawBackground(Canvas canvas, Size size, dynamic board) {
    final paint = Paint()..isAntiAlias = false;
    // Wood plank background
    paint.color = const Color(0xFFBC8F5F);
    canvas.drawRect(Rect.fromLTWH(0, 0, size.width, size.height), paint);
    // Grain
    paint.color = const Color(0xFFA0824A);
    for (double y = 4; y < size.height; y += 16) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y + 1), paint);
    }
    for (double y = 2; y < size.height; y += 4) {
      paint.color = paint.color.withAlpha((paint.color.a * 255).round().clamp(0, 255) ~/ 2);
      canvas.drawLine(Offset(0, y), Offset(size.width, y - 0.5), paint);
    }
  }

  @override
  void drawGrid(Canvas canvas, Size size, dynamic board, bool showGrid) {
    if (!showGrid) return;
    final paint = Paint()..isAntiAlias = false..color = const Color(0x408B6914)..strokeWidth = 1;
    final bw = size.width / _blocksW(board);
    final bh = size.height / _blocksH(board);
    for (int i = 1; i < _blocksW(board); i++) canvas.drawLine(Offset(i * bw, 0), Offset(i * bw, size.height), paint);
    for (int i = 1; i < _blocksH(board); i++) canvas.drawLine(Offset(0, i * bh), Offset(size.width, i * bh), paint);
  }

  @override
  void drawTextLine(Canvas canvas, TextLineData line, Size size, int ppb, String mode) {
    if (!line.visible || line.type == LineType.pattern) return;
    if (line.shadow) _paintText(canvas, line, size, ppb, mode, const Color(0xFF3F3F3F), shadow: true);
    _paintText(canvas, line, size, ppb, mode, Color(line.color));
  }

  void _paintText(Canvas canvas, TextLineData line, Size size, int ppb, String mode, Color color, {bool shadow = false}) {
    final tp = TextPainter(
      text: TextSpan(text: line.content, style: _style(line, color)),
      textDirection: TextDirection.ltr,
      textAlign: _align(line.alignH),
    )..layout(maxWidth: size.width);
    final ox = _px(line.offsetX, size.width, ppb, mode) + (shadow ? 1.0 : 0);
    final oy = _px(line.offsetY, size.height, ppb, mode) + (shadow ? 1.0 : 0);
    tp.paint(canvas, Offset((size.width - tp.width) / 2 + ox, (size.height - tp.height) / 2 + oy));
  }

  TextStyle _style(TextLineData line, Color color) => TextStyle(
    color: color, fontSize: line.size, fontWeight: line.bold ? FontWeight.bold : FontWeight.normal,
    fontStyle: line.italic ? FontStyle.italic : FontStyle.normal,
    decoration: TextDecoration.combine([if (line.underline) TextDecoration.underline, if (line.strikethrough) TextDecoration.lineThrough]),
  );

  @override
  void drawPattern(Canvas canvas, PatternDefinition pattern, Size bounds, int color) {
    final p = Paint()..isAntiAlias = false..color = Color(color)..style = PaintingStyle.fill;
    canvas.drawPath(pattern.buildPath(bounds), p);
    p..color = const Color(0xFF3F3F3F)..style = PaintingStyle.stroke..strokeWidth = 1;
    canvas.drawPath(pattern.buildPath(bounds), p);
  }
}

class ModernRenderer extends SignRenderer {
  @override
  void drawBackground(Canvas canvas, Size size, dynamic board) {
    final r = Rect.fromLTWH(0, 0, size.width, size.height);
    final p = Paint()..isAntiAlias = true;
    p.shader = const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF1A1A2E), Color(0xFF16213E), Color(0xFF0F3460)]).createShader(r);
    canvas.drawRect(r, p);
  }

  @override
  void drawGrid(Canvas canvas, Size size, dynamic board, bool showGrid) {
    if (!showGrid) return;
    final p = Paint()..isAntiAlias = true..color = const Color(0x20888888)..strokeWidth = 0.5;
    final bw = size.width / _blocksW(board);
    final bh = size.height / _blocksH(board);
    for (int i = 1; i < _blocksW(board); i++) canvas.drawLine(Offset(i * bw, 0), Offset(i * bw, size.height), p);
    for (int i = 1; i < _blocksH(board); i++) canvas.drawLine(Offset(0, i * bh), Offset(size.width, i * bh), p);
  }

  @override
  void drawTextLine(Canvas canvas, TextLineData line, Size size, int ppb, String mode) {
    if (!line.visible || line.type == LineType.pattern) return;
    final color = Color(line.color);
    if (line.shadow) {
      final tp = TextPainter(
        text: TextSpan(text: line.content, style: _style(line, const Color(0x40000000))),
        textDirection: TextDirection.ltr, textAlign: _align(line.alignH),
      )..layout(maxWidth: size.width);
      tp.paint(canvas, Offset((size.width - tp.width) / 2 + _px(line.offsetX, size.width, ppb, mode) + 2, (size.height - tp.height) / 2 + _px(line.offsetY, size.height, ppb, mode) + 2));
    }
    final tp = TextPainter(
      text: TextSpan(text: line.content, style: _style(line, color)),
      textDirection: TextDirection.ltr, textAlign: _align(line.alignH),
    )..layout(maxWidth: size.width);
    tp.paint(canvas, Offset((size.width - tp.width) / 2 + _px(line.offsetX, size.width, ppb, mode), (size.height - tp.height) / 2 + _px(line.offsetY, size.height, ppb, mode)));
  }

  TextStyle _style(TextLineData line, Color color) => TextStyle(
    color: color, fontSize: line.size, fontWeight: line.bold ? FontWeight.bold : FontWeight.normal,
    fontStyle: line.italic ? FontStyle.italic : FontStyle.normal,
    decoration: TextDecoration.combine([if (line.underline) TextDecoration.underline, if (line.strikethrough) TextDecoration.lineThrough]),
  );

  @override
  void drawPattern(Canvas canvas, PatternDefinition pattern, Size bounds, int color) {
    final p = Paint()..isAntiAlias = true..color = Color(color)..style = PaintingStyle.fill;
    canvas.drawPath(pattern.buildPath(bounds), p);
    p..color = Color(color).withAlpha(180)..style = PaintingStyle.stroke..strokeWidth = 1;
    canvas.drawPath(pattern.buildPath(bounds), p);
  }
}

// helpers
double _px(double v, double dim, int ppb, String mode) => mode == 'minecraft' ? v * ppb : v;
TextAlign _align(AlignH a) => a == AlignH.left ? TextAlign.left : a == AlignH.right ? TextAlign.right : TextAlign.center;
int _blocksW(dynamic b) => b.blocksWidth ?? 1;
int _blocksH(dynamic b) => b.blocksHeight ?? 1;
