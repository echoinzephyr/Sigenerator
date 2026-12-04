import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../models/sign_board.dart';
import '../models/text_line_data.dart';
import '../models/pattern_definitions.dart';
import 'renderers/minecraft_renderer.dart';

// ═══════════ Texture cache ═══════════
final Map<String, ui.Image> _texCache = {};

Future<ui.Image?> _load(String path) async {
  if (_texCache.containsKey(path)) return _texCache[path]!;
  try {
    final data = await rootBundle.load(path);
    final codec = await ui.instantiateImageCodec(data.buffer.asUint8List());
    final frame = await codec.getNextFrame();
    _texCache[path] = frame.image;
    return frame.image;
  } catch (_) { return null; }
}

/// Preload commonly used textures during init.
Future<void> preloadTextures() async {
  await Future.wait([
    _load('assets/textures/backgrounds/asphalt.png'),
    _load('assets/textures/backgrounds/pale_planks.png'),
    _load('assets/textures/backgrounds/pale_stone.png'),
    _load('assets/textures/backgrounds/pale_stone_bricks.png'),
    _load('assets/textures/backgrounds/pale_cobblestone.png'),
    _load('assets/textures/arrows/arrow_left.png'),
    _load('assets/textures/arrows/arrow_right.png'),
    _load('assets/textures/arrows/arrow_straight.png'),
  ]);
}

String _bgPath(BackgroundType t) {
  switch (t) {
    case BackgroundType.woodPlanks: return 'assets/textures/backgrounds/pale_planks.png';
    case BackgroundType.stoneBricks: return 'assets/textures/backgrounds/pale_stone_bricks.png';
    case BackgroundType.concrete: return 'assets/textures/backgrounds/pale_stone.png';
    case BackgroundType.metalPanel: return 'assets/textures/backgrounds/pale_cobblestone.png';
    default: return 'assets/textures/backgrounds/asphalt.png';
  }
}

/// Check if there's a mishanguc arrow texture for this pattern name.
String? _arrowTex(String patternName) {
  final name = patternName.replaceAll('-', '_');
  // Known arrow textures from mishanguc:
  const known = {
    'arrow_left', 'arrow_right', 'arrow_straight',
    'arrow_left_right', 'arrow_straight_left', 'arrow_straight_right',
    'arrow_uturn_left', 'arrow_uturn_right', 'arrow_straight_uturn_left',
    'arrow_straight_uturn_right', 'arrow_left_merge', 'arrow_right_merge',
    'arrow_left_uturn', 'arrow_right_uturn', 'arrow_straight_left_right',
  };
  if (known.contains(patternName)) return 'assets/textures/arrows/$patternName.png';
  return null;
}

// ═══════════ SignPainter ═══════════
class SignPainter extends CustomPainter {
  final SignBoard board;
  final SignRenderer renderer;
  final bool showGrid;
  final double scale;
  final Offset pan;

  SignPainter({required this.board, required this.renderer, this.showGrid = true, this.scale = 1.0, this.pan = Offset.zero});

  @override
  void paint(Canvas canvas, Size size) {
    final pw = board.pixelWidth.toDouble();
    final ph = board.pixelHeight.toDouble();

    canvas.drawRect(Rect.fromLTWH(0, 0, size.width, size.height), Paint()..color = const Color(0xFF0A0A0C));

    canvas.save();
    final ox = (size.width - pw * scale) / 2 + pan.dx;
    final oy = (size.height - ph * scale) / 2 + pan.dy;
    canvas.translate(ox, oy);
    canvas.scale(scale);

    // Background — use real textures when available
    _drawBg(canvas, pw, ph, board);

    // Grid
    if (showGrid && board.canvasMode == CanvasMode.minecraft) _drawGrid(canvas, pw, ph, board);

    // Draw lines
    final reg = buildPatternRegistry();
    for (final line in board.lines) {
      if (!line.visible) continue;
      if (line.type == LineType.pattern) {
        final name = PatternDefinition.resolve(line.patternName ?? line.content, reg);
        // Try real texture first, fall back to Path
        final texPath = _arrowTex(name);
        if (texPath != null) {
          _drawPatternTex(canvas, texPath, line, pw, ph);
        } else {
          final pat = reg[name];
          if (pat != null) renderer.drawPattern(canvas, pat, Size((line.size / 6) * 48, (line.size / 6) * 48), line.color);
        }
      } else {
        renderer.drawTextLine(canvas, line, Size(pw, ph), board.pixelsPerBlock, 'minecraft');
      }
    }

    // Border
    canvas.drawRect(Rect.fromLTWH(0, 0, pw, ph), Paint()..color = const Color(0xFF3E3E44)..style = PaintingStyle.stroke..strokeWidth = 1 / scale);
    canvas.restore();
  }

  void _drawBg(Canvas canvas, double w, double h, SignBoard board) {
    if (board.canvasMode == CanvasMode.minecraft) {
      final texPath = _bgPath(board.backgroundType);
      final img = _texCache[texPath];
      if (img != null) {
        // Tile the texture per block
        final bw = w / board.blocksWidth;
        final bh = h / board.blocksHeight;
        for (int by = 0; by < board.blocksHeight; by++) {
          for (int bx = 0; bx < board.blocksWidth; bx++) {
            final src = Rect.fromLTWH(0, 0, img.width.toDouble(), img.height.toDouble());
            final dst = Rect.fromLTWH(bx * bw, by * bh, bw, bh);
            canvas.drawImageRect(img, src, dst, Paint());
            // Block border
            canvas.drawRect(dst, Paint()..color = const Color(0x30FFFFFF)..style = PaintingStyle.stroke..strokeWidth = 0.5);
          }
        }
      } else {
        renderer.drawBackground(canvas, Size(w, h), board);
      }
    } else {
      final color = Color(board.backgroundColor);
      canvas.drawRect(Rect.fromLTWH(0, 0, w, h), Paint()..color = color.withAlpha(board.backgroundType == BackgroundType.transparent ? 8 : 255));
    }
  }

  void _drawGrid(Canvas canvas, double w, double h, SignBoard board) {
    final bw = w / board.blocksWidth;
    final bh = h / board.blocksHeight;
    final p = Paint()..color = const Color(0x60FFFFFF)..strokeWidth = 1..isAntiAlias = false;
    for (int i = 1; i < board.blocksWidth; i++) canvas.drawLine(Offset(i * bw, 0), Offset(i * bw, h), p);
    for (int i = 1; i < board.blocksHeight; i++) canvas.drawLine(Offset(0, i * bh), Offset(w, i * bh), p);
  }

  void _drawPatternTex(Canvas canvas, String texPath, TextLineData line, double cw, double ch) {
    final img = _texCache[texPath];
    if (img == null) return;
    final ps = line.size * 6; // scale by line size
    final x = (cw - ps) / 2 + line.offsetX * (board.canvasMode == CanvasMode.minecraft ? board.pixelsPerBlock.toDouble() : 1.0);
    final y = (ch - ps) / 2 + line.offsetY * (board.canvasMode == CanvasMode.minecraft ? board.pixelsPerBlock.toDouble() : 1.0);
    canvas.drawImageRect(img, Rect.fromLTWH(0, 0, img.width.toDouble(), img.height.toDouble()), Rect.fromLTWH(x, y, ps, ps), Paint()..colorFilter = ColorFilter.mode(Color(line.color), BlendMode.modulate));
  }

  @override
  bool shouldRepaint(covariant SignPainter o) => o.board != board || o.renderer != renderer || o.showGrid != showGrid || o.scale != scale || o.pan != pan;
}
