import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/sign_board.dart';
import '../providers/editor_state.dart';
import '../rendering/sign_painter.dart';
import '../rendering/renderers/minecraft_renderer.dart';

class SignCanvas extends ConsumerStatefulWidget {
  const SignCanvas({super.key});
  @override
  ConsumerState<SignCanvas> createState() => _SignCanvasState();
}

class _SignCanvasState extends ConsumerState<SignCanvas> {
  double _zoom = 1.0;
  Offset _pan = Offset.zero;
  Offset? _lf;
  double _is = 1.0;
  Offset _ip = Offset.zero;
  int? _dragIdx;
  Offset _dragStart = Offset.zero;

  void _onSignal(PointerSignalEvent e) {
    if (e is PointerScrollEvent) setState(() => _zoom = (_zoom * (1 - e.scrollDelta.dy / 200)).clamp(0.05, 16.0));
  }

  @override
  Widget build(BuildContext context) {
    final board = ref.watch(editorStateProvider);
    final renderer = ref.watch(themeModeProvider) == 'modern' ? ModernRenderer() as SignRenderer : MinecraftRenderer();
    final sg = ref.watch(showGridProvider);

    return Listener(
      onPointerSignal: _onSignal,
      child: GestureDetector(
        onScaleStart: (d) { _is = _zoom; _ip = _pan; _lf = d.localFocalPoint; },
        onScaleUpdate: (d) { setState(() { _zoom = (_is * d.scale).clamp(0.05, 16.0); if (_lf != null) _pan = _ip + d.localFocalPoint - _lf!; }); },
        onDoubleTap: () => setState(() { _zoom = 1.0; _pan = Offset.zero; }),
        onPanStart: (d) {
          final hit = _hitsAny(board, d.localPosition);
          if (hit != null) { _dragIdx = hit; _dragStart = d.localPosition; ref.read(selectedLineIndexProvider.notifier).state = hit; }
        },
        onPanUpdate: (d) {
          if (_dragIdx != null && _dragIdx! < board.lines.length) {
            final l = board.lines[_dragIdx!];
            final sf = board.canvasMode == CanvasMode.minecraft ? board.pixelsPerBlock.toDouble() : 1.0;
            final dx = (d.localPosition.dx - _dragStart.dx) / sf / _zoom;
            final dy = (d.localPosition.dy - _dragStart.dy) / sf / _zoom;
            ref.read(editorStateProvider.notifier).updateLineSilent(_dragIdx!, l.copyWith(offsetX: l.offsetX + dx, offsetY: l.offsetY + dy));
            _dragStart = d.localPosition;
          }
        },
        onPanEnd: (_) { if (_dragIdx != null) { ref.read(editorStateProvider.notifier).commitHistory(); _dragIdx = null; } },
        child: CustomPaint(painter: SignPainter(board: board, renderer: renderer, showGrid: sg, scale: _zoom, pan: _pan), size: Size.infinite),
      ),
    );
  }

  int? _hitsAny(board, Offset pos) {
    final s = context.size; if (s == null) return null;
    final pw = board.pixelWidth.toDouble(), ph = board.pixelHeight.toDouble();
    final ox = (s.width - pw * _zoom) / 2 + _pan.dx;
    final oy = (s.height - ph * _zoom) / 2 + _pan.dy;
    final mc = board.canvasMode == CanvasMode.minecraft ? board.pixelsPerBlock.toDouble() : 1.0;
    for (int i = board.lines.length - 1; i >= 0; i--) {
      final l = board.lines[i];
      if (!l.visible) continue;
      final sz = (l.type == 'pattern' ? l.size * 6 : l.size * 6);
      final lx = (pw / 2) + l.offsetX * mc - sz / 2;
      final ly = (ph / 2) + l.offsetY * mc - sz / 2;
      if (Rect.fromLTWH(ox + lx * _zoom, oy + ly * _zoom, sz * _zoom, sz * _zoom).contains(pos)) return i;
    }
    return null;
  }
}
