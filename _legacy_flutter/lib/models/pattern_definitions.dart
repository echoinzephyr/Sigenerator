import 'dart:math';
import 'package:flutter/material.dart';

class PatternDefinition {
  final String name;
  final List<String> aliases;
  final Path Function(Size bounds) buildPath;

  const PatternDefinition({
    required this.name,
    this.aliases = const [],
    required this.buildPath,
  });

  /// Resolve a name or alias to the canonical pattern name.
  static String resolve(String input, Map<String, PatternDefinition> registry) {
    final lower = input.toLowerCase();
    for (final entry in registry.entries) {
      if (entry.key.toLowerCase() == lower) return entry.key;
      for (final alias in entry.value.aliases) {
        if (alias.toLowerCase() == lower) return entry.key;
      }
    }
    return input;
  }
}

/// All 40 built-in patterns from PRD.md §3.
Map<String, PatternDefinition> buildPatternRegistry() {
  final map = <String, PatternDefinition>{};

  void add(PatternDefinition p) {
    map[p.name] = p;
  }

  // ── Direction arrows (§3.1) ──
  add(PatternDefinition(
    name: 'arrow-left',
    aliases: const ['al'],
    buildPath: (s) => _arrowPath(s, _Direction.left),
  ));
  add(PatternDefinition(
    name: 'arrow-right',
    aliases: const ['ar'],
    buildPath: (s) => _arrowPath(s, _Direction.right),
  ));
  add(PatternDefinition(
    name: 'arrow-up',
    aliases: const ['arrow-top', 'au', 'at'],
    buildPath: (s) => _arrowPath(s, _Direction.up),
  ));
  add(PatternDefinition(
    name: 'arrow-down',
    aliases: const ['arrow-bottom', 'ad', 'ab'],
    buildPath: (s) => _arrowPath(s, _Direction.down),
  ));

  // Thin arrows
  add(PatternDefinition(
    name: 'arrow-left-thin',
    aliases: const [],
    buildPath: (s) => _arrowPath(s, _Direction.left, thin: true),
  ));
  add(PatternDefinition(
    name: 'arrow-right-thin',
    aliases: const [],
    buildPath: (s) => _arrowPath(s, _Direction.right, thin: true),
  ));
  add(PatternDefinition(
    name: 'arrow-up-thin',
    aliases: const [],
    buildPath: (s) => _arrowPath(s, _Direction.up, thin: true),
  ));
  add(PatternDefinition(
    name: 'arrow-down-thin',
    aliases: const [],
    buildPath: (s) => _arrowPath(s, _Direction.down, thin: true),
  ));

  // ── Diagonal arrows (§3.2) ──
  add(PatternDefinition(
    name: 'arrow-left-up',
    aliases: const ['arrow-left-top', 'alu', 'alt'],
    buildPath: (s) => _diagonalArrow(s, _Direction.left, _Direction.up),
  ));
  add(PatternDefinition(
    name: 'arrow-right-up',
    aliases: const ['arrow-right-top', 'aru', 'art'],
    buildPath: (s) => _diagonalArrow(s, _Direction.right, _Direction.up),
  ));
  add(PatternDefinition(
    name: 'arrow-left-down',
    aliases: const ['arrow-left-bottom', 'ald', 'alb'],
    buildPath: (s) => _diagonalArrow(s, _Direction.left, _Direction.down),
  ));
  add(PatternDefinition(
    name: 'arrow-right-down',
    aliases: const ['arrow-right-bottom', 'ard', 'arb'],
    buildPath: (s) => _diagonalArrow(s, _Direction.right, _Direction.down),
  ));

  // ── Turn arrows (§3.3) ──
  add(PatternDefinition(
    name: 'arrow-left-turn-up',
    aliases: const ['altu'],
    buildPath: (s) => _turnArrow(s, _Direction.left, _Direction.up),
  ));
  add(PatternDefinition(
    name: 'arrow-right-turn-up',
    aliases: const ['artu'],
    buildPath: (s) => _turnArrow(s, _Direction.right, _Direction.up),
  ));
  add(PatternDefinition(
    name: 'arrow-left-turn-down',
    aliases: const ['altd'],
    buildPath: (s) => _turnArrow(s, _Direction.left, _Direction.down),
  ));
  add(PatternDefinition(
    name: 'arrow-right-turn-down',
    aliases: const ['artd'],
    buildPath: (s) => _turnArrow(s, _Direction.right, _Direction.down),
  ));

  // ── Bidirectional arrows (§3.4) ──
  add(PatternDefinition(
    name: 'arrow-left-right',
    aliases: const ['alr'],
    buildPath: (s) => _bidirectionalArrow(s, horizontal: true),
  ));
  add(PatternDefinition(
    name: 'arrow-up-down',
    aliases: const ['aud'],
    buildPath: (s) => _bidirectionalArrow(s, horizontal: false),
  ));

  // ── U-turns (§3.5) ──
  add(PatternDefinition(
    name: 'u-turn-left-down',
    aliases: const ['u-turn-left-bottom', 'uld', 'ulb'],
    buildPath: (s) => _uTurn(s, _Direction.left, _Direction.down),
  ));
  add(PatternDefinition(
    name: 'u-turn-right-down',
    aliases: const ['u-turn-right-bottom', 'urd', 'urb'],
    buildPath: (s) => _uTurn(s, _Direction.right, _Direction.down),
  ));
  add(PatternDefinition(
    name: 'u-turn-left-up',
    aliases: const ['u-turn-left-top', 'ulu', 'ult'],
    buildPath: (s) => _uTurn(s, _Direction.left, _Direction.up),
  ));
  add(PatternDefinition(
    name: 'u-turn-right-up',
    aliases: const ['u-turn-right-top', 'uru', 'urt'],
    buildPath: (s) => _uTurn(s, _Direction.right, _Direction.up),
  ));

  // ── Geometric shapes (§3.6) ──
  add(PatternDefinition(
    name: 'circle-small',
    aliases: const ['small-circle'],
    buildPath: (s) => _circlePath(s, 0.25),
  ));
  add(PatternDefinition(
    name: 'circle-medium',
    aliases: const ['medium-circle', 'circle', 'O'],
    buildPath: (s) => _circlePath(s, 0.4),
  ));

  add(PatternDefinition(
    name: 'ban',
    aliases: const [],
    buildPath: (s) => _banPath(s),
  ));

  add(PatternDefinition(
    name: 'cross-small',
    aliases: const ['small-cross'],
    buildPath: (s) => _crossPath(s, 0.3),
  ));
  add(PatternDefinition(
    name: 'cross-medium',
    aliases: const ['medium-cross', 'cross', 'X'],
    buildPath: (s) => _crossPath(s, 0.5),
  ));
  add(PatternDefinition(
    name: 'cross-large',
    aliases: const ['large-cross'],
    buildPath: (s) => _crossPath(s, 0.7),
  ));

  add(PatternDefinition(
    name: 'square-small',
    aliases: const ['small-square'],
    buildPath: (s) => _rectPath(s, 0.3),
  ));
  add(PatternDefinition(
    name: 'square-medium',
    aliases: const ['medium-square', 'square'],
    buildPath: (s) => _rectPath(s, 0.5),
  ));
  add(PatternDefinition(
    name: 'square-large',
    aliases: const ['large-square'],
    buildPath: (s) => _rectPath(s, 0.7),
  ));

  add(PatternDefinition(
    name: 'square-slant-small',
    aliases: const ['small-slant-square'],
    buildPath: (s) => _slantRectPath(s, 0.3),
  ));
  add(PatternDefinition(
    name: 'square-slant-medium',
    aliases: const ['medium-slant-square'],
    buildPath: (s) => _slantRectPath(s, 0.5),
  ));
  add(PatternDefinition(
    name: 'square-slant-large',
    aliases: const ['large-slant-square'],
    buildPath: (s) => _slantRectPath(s, 0.7),
  ));

  return map;
}

// ── Path builders ──

enum _Direction { left, right, up, down }

Path _arrowPath(Size s, _Direction dir, {bool thin = false}) {
  final w = s.width;
  final h = s.height;
  final headLen = thin ? w * 0.3 : w * 0.35;
  final shaftW = thin ? h * 0.08 : h * 0.15;
  final headW = thin ? h * 0.2 : h * 0.35;
  final cx = w / 2;
  final cy = h / 2;
  final path = Path();

  switch (dir) {
    case _Direction.left:
      path.moveTo(w, cy - shaftW);
      path.lineTo(headLen, cy - shaftW);
      path.lineTo(headLen, cy - headW);
      path.lineTo(0, cy);
      path.lineTo(headLen, cy + headW);
      path.lineTo(headLen, cy + shaftW);
      path.lineTo(w, cy + shaftW);
    case _Direction.right:
      path.moveTo(0, cy - shaftW);
      path.lineTo(w - headLen, cy - shaftW);
      path.lineTo(w - headLen, cy - headW);
      path.lineTo(w, cy);
      path.lineTo(w - headLen, cy + headW);
      path.lineTo(w - headLen, cy + shaftW);
      path.lineTo(0, cy + shaftW);
    case _Direction.up:
      path.moveTo(cx - shaftW, h);
      path.lineTo(cx - shaftW, headLen);
      path.lineTo(cx - headW, headLen);
      path.lineTo(cx, 0);
      path.lineTo(cx + headW, headLen);
      path.lineTo(cx + shaftW, headLen);
      path.lineTo(cx + shaftW, h);
    case _Direction.down:
      path.moveTo(cx - shaftW, 0);
      path.lineTo(cx - shaftW, h - headLen);
      path.lineTo(cx - headW, h - headLen);
      path.lineTo(cx, h);
      path.lineTo(cx + headW, h - headLen);
      path.lineTo(cx + shaftW, h - headLen);
      path.lineTo(cx + shaftW, 0);
  }
  path.close();
  return path;
}

Path _diagonalArrow(Size s, _Direction hDir, _Direction vDir) {
  final w = s.width;
  final h = s.height;
  final path = Path();
  final cx = w / 2;
  final cy = h / 2;
  final armLen = w * 0.35;
  final tailW = min(w, h) * 0.12;
  final headW = min(w, h) * 0.22;
  final hSign = hDir == _Direction.right ? 1.0 : -1.0;
  final vSign = vDir == _Direction.down ? 1.0 : -1.0;

  path.moveTo(cx - hSign * armLen, cy - vSign * tailW);
  path.lineTo(cx + hSign * (armLen - headW), cy - vSign * tailW);
  path.lineTo(cx + hSign * (armLen - headW), cy - vSign * headW);
  path.lineTo(cx + hSign * armLen, cy);
  path.lineTo(cx + hSign * (armLen - headW), cy + vSign * headW);
  path.lineTo(cx + hSign * (armLen - headW), cy + vSign * tailW);
  path.lineTo(cx - hSign * armLen, cy + vSign * tailW);
  path.close();
  return path;
}

Path _turnArrow(Size s, _Direction hDir, _Direction vDir) {
  final w = s.width;
  final h = s.height;
  final path = Path();
  final cx = w / 2;
  final cy = h / 2;
  final armOuter = w * 0.4;
  final armInner = w * 0.15;
  final headLen = h * 0.2;
  final shaftW = h * 0.12;
  final headW = h * 0.22;

  final hSign = hDir == _Direction.right ? 1.0 : -1.0;

  // Horizontal arm
  path.moveTo(cx - hSign * armOuter, cy - shaftW);
  path.lineTo(cx + hSign * armInner, cy - shaftW);
  path.lineTo(cx + hSign * armInner, cy);
  // Vertical arm
  if (vDir == _Direction.up) {
    path.lineTo(cx + hSign * armInner, cy - headLen + headW);
    path.lineTo(cx + hSign * (armInner + headW), cy - headLen);
    path.lineTo(cx, cy - headLen - headW);
    path.lineTo(cx - hSign * (armInner + headW), cy - headLen);
    path.lineTo(cx + hSign * armInner, cy - headLen + headW);
  } else {
    path.lineTo(cx + hSign * armInner, cy + headLen - headW);
    path.lineTo(cx + hSign * (armInner + headW), cy + headLen);
    path.lineTo(cx, cy + headLen + headW);
    path.lineTo(cx - hSign * (armInner + headW), cy + headLen);
    path.lineTo(cx + hSign * armInner, cy + headLen - headW);
  }
  path.close();
  return path;
}

Path _bidirectionalArrow(Size s, {required bool horizontal}) {
  final w = s.width;
  final h = s.height;
  final path = Path();
  if (horizontal) {
    final cy = h / 2;
    final shaftW = h * 0.15;
    final headLen = w * 0.25;
    final headW = h * 0.35;
    path.moveTo(0, cy);
    path.lineTo(headLen, cy - headW);
    path.lineTo(headLen, cy - shaftW);
    path.lineTo(w - headLen, cy - shaftW);
    path.lineTo(w - headLen, cy - headW);
    path.lineTo(w, cy);
    path.lineTo(w - headLen, cy + headW);
    path.lineTo(w - headLen, cy + shaftW);
    path.lineTo(headLen, cy + shaftW);
    path.lineTo(headLen, cy + headW);
  } else {
    final cx = w / 2;
    final shaftW = w * 0.15;
    final headLen = h * 0.25;
    final headW = w * 0.35;
    path.moveTo(cx, 0);
    path.lineTo(cx - headW, headLen);
    path.lineTo(cx - shaftW, headLen);
    path.lineTo(cx - shaftW, h - headLen);
    path.lineTo(cx - headW, h - headLen);
    path.lineTo(cx, h);
    path.lineTo(cx + headW, h - headLen);
    path.lineTo(cx + shaftW, h - headLen);
    path.lineTo(cx + shaftW, headLen);
    path.lineTo(cx + headW, headLen);
  }
  path.close();
  return path;
}

Path _uTurn(Size s, _Direction hDir, _Direction vDir) {
  final w = s.width;
  final h = s.height;
  final path = Path();
  final cx = w / 2;
  final cy = h / 2;
  final hSign = hDir == _Direction.right ? 1.0 : -1.0;
  final vSign = vDir == _Direction.down ? 1.0 : -1.0;
  final shaftW = min(w, h) * 0.12;
  final headLen = w * 0.2;
  final headW = h * 0.25;
  final turnR = w * 0.15;

  path.moveTo(cx - hSign * headLen, cy - shaftW);
  path.lineTo(cx + hSign * turnR, cy - shaftW);
  path.arcTo(
      Rect.fromCenter(center: Offset(cx + hSign * turnR, cy), width: turnR * 2, height: turnR * 2),
      vDir == _Direction.up ? -3.14159 / 2 : 3.14159 / 2,
      vSign * 3.14159,
      false);
  path.lineTo(cx - hSign * shaftW, cy + vSign * turnR);
  path.lineTo(cx - hSign * headW, cy + vSign * turnR);
  path.lineTo(cx, cy + vSign * (turnR + headLen));
  path.lineTo(cx + hSign * headW, cy + vSign * turnR);
  path.lineTo(cx + hSign * shaftW, cy + vSign * turnR);
  path.close();
  return path;
}

Path _circlePath(Size s, double radiusFrac) {
  final r = min(s.width, s.height) * radiusFrac;
  return Path()..addOval(Rect.fromCenter(center: Offset(s.width / 2, s.height / 2), width: r * 2, height: r * 2));
}

Path _banPath(Size s) {
  final r = min(s.width, s.height) * 0.4;
  final cx = s.width / 2;
  final cy = s.height / 2;
  final path = Path()..addOval(Rect.fromCenter(center: Offset(cx, cy), width: r * 2, height: r * 2));
  path.moveTo(cx + r * 0.3, cy - r * 0.3);
  path.lineTo(cx - r * 0.3, cy + r * 0.3);
  return path;
}

Path _crossPath(Size s, double armFrac) {
  final l = min(s.width, s.height);
  final cx = s.width / 2;
  final cy = s.height / 2;
  final armLen = l * armFrac;
  final armW = l * 0.08;
  final path = Path();
  path.moveTo(cx - armW, cy - armLen);
  path.lineTo(cx + armW, cy - armLen);
  path.lineTo(cx + armW, cy - armW);
  path.lineTo(cx + armLen, cy - armW);
  path.lineTo(cx + armLen, cy + armW);
  path.lineTo(cx + armW, cy + armW);
  path.lineTo(cx + armW, cy + armLen);
  path.lineTo(cx - armW, cy + armLen);
  path.lineTo(cx - armW, cy + armW);
  path.lineTo(cx - armLen, cy + armW);
  path.lineTo(cx - armLen, cy - armW);
  path.lineTo(cx - armW, cy - armW);
  path.close();
  return path;
}

Path _rectPath(Size s, double frac) {
  final l = min(s.width, s.height) * frac;
  return Path()..addRect(Rect.fromCenter(center: Offset(s.width / 2, s.height / 2), width: l, height: l));
}

Path _slantRectPath(Size s, double frac) {
  final l = min(s.width, s.height) * frac;
  final cx = s.width / 2;
  final cy = s.height / 2;
  final a = l * 0.15;
  final path = Path();
  path.moveTo(cx - l / 2 + a, cy - l / 2);
  path.lineTo(cx + l / 2, cy - l / 2 + a);
  path.lineTo(cx + l / 2 - a, cy + l / 2);
  path.lineTo(cx - l / 2, cy + l / 2 - a);
  path.close();
  return path;
}
