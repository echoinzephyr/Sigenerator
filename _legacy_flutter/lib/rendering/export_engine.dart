import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import '../models/sign_board.dart';
import 'sign_painter.dart';
import 'renderers/minecraft_renderer.dart';

class ExportEngine {
  final SignRenderer renderer;

  ExportEngine(this.renderer);

  /// Render the board to a ui.Image for PNG export.
  Future<ui.Image> render(SignBoard board, int width, int height) async {
    final recorder = ui.PictureRecorder();
    final canvas = Canvas(recorder);
    final size = Size(width.toDouble(), height.toDouble());

    final painter = SignPainter(board: board, renderer: renderer);
    painter.paint(canvas, size);

    final picture = recorder.endRecording();
    final image = await picture.toImage(width, height);
    return image;
  }
}
