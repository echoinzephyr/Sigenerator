enum LineType { text, json, nbt, rect, pattern, texture }

enum AlignH { left, center, right }

enum AlignV { top, center, bottom }

class TextLineData {
  final LineType type;
  final String content;
  final double size;
  final double offsetX;
  final double offsetY;
  final double offsetZ;
  final double scaleX;
  final double scaleY;
  final double rotationX;
  final double rotationY;
  final double rotationZ;
  final int color;
  final String outlineColor;
  final bool bold;
  final bool italic;
  final bool underline;
  final bool strikethrough;
  final bool obfuscated;
  final bool shadow;
  final bool absoluteMode;
  final AlignH alignH;
  final AlignV alignV;
  final bool visible;
  final String? patternName;

  const TextLineData({
    this.type = LineType.text,
    this.content = '',
    this.size = 6.0,
    this.offsetX = 0.0,
    this.offsetY = 0.0,
    this.offsetZ = 0.0,
    this.scaleX = 1.0,
    this.scaleY = 1.0,
    this.rotationX = 0.0,
    this.rotationY = 0.0,
    this.rotationZ = 0.0,
    this.color = 0xFFFFFFFF,
    this.outlineColor = 'auto',
    this.bold = false,
    this.italic = false,
    this.underline = false,
    this.strikethrough = false,
    this.obfuscated = false,
    this.shadow = false,
    this.absoluteMode = false,
    this.alignH = AlignH.center,
    this.alignV = AlignV.center,
    this.visible = true,
    this.patternName,
  });

  TextLineData copyWith({
    LineType? type,
    String? content,
    double? size,
    double? offsetX,
    double? offsetY,
    double? offsetZ,
    double? scaleX,
    double? scaleY,
    double? rotationX,
    double? rotationY,
    double? rotationZ,
    int? color,
    String? outlineColor,
    bool? bold,
    bool? italic,
    bool? underline,
    bool? strikethrough,
    bool? obfuscated,
    bool? shadow,
    bool? absoluteMode,
    AlignH? alignH,
    AlignV? alignV,
    bool? visible,
    String? patternName,
  }) {
    return TextLineData(
      type: type ?? this.type,
      content: content ?? this.content,
      size: size ?? this.size,
      offsetX: offsetX ?? this.offsetX,
      offsetY: offsetY ?? this.offsetY,
      offsetZ: offsetZ ?? this.offsetZ,
      scaleX: scaleX ?? this.scaleX,
      scaleY: scaleY ?? this.scaleY,
      rotationX: rotationX ?? this.rotationX,
      rotationY: rotationY ?? this.rotationY,
      rotationZ: rotationZ ?? this.rotationZ,
      color: color ?? this.color,
      outlineColor: outlineColor ?? this.outlineColor,
      bold: bold ?? this.bold,
      italic: italic ?? this.italic,
      underline: underline ?? this.underline,
      strikethrough: strikethrough ?? this.strikethrough,
      obfuscated: obfuscated ?? this.obfuscated,
      shadow: shadow ?? this.shadow,
      absoluteMode: absoluteMode ?? this.absoluteMode,
      alignH: alignH ?? this.alignH,
      alignV: alignV ?? this.alignV,
      visible: visible ?? this.visible,
      patternName: patternName ?? this.patternName,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'type': type.name,
      'content': content,
      'size': size,
      'offsetX': offsetX,
      'offsetY': offsetY,
      'offsetZ': offsetZ,
      'scaleX': scaleX,
      'scaleY': scaleY,
      'rotationX': rotationX,
      'rotationY': rotationY,
      'rotationZ': rotationZ,
      'color': colorToHex(color),
      'outlineColor': outlineColor,
      'bold': bold,
      'italic': italic,
      'underline': underline,
      'strikethrough': strikethrough,
      'obfuscated': obfuscated,
      'shadow': shadow,
      'absoluteMode': absoluteMode,
      'alignH': alignH.name,
      'alignV': alignV.name,
      'visible': visible,
      if (patternName != null) 'patternName': patternName,
    };
  }

  factory TextLineData.fromJson(Map<String, dynamic> json) {
    return TextLineData(
      type: _parseLineType(json['type']),
      content: json['content'] ?? '',
      size: (json['size'] as num?)?.toDouble() ?? 6.0,
      offsetX: (json['offsetX'] as num?)?.toDouble() ?? 0.0,
      offsetY: (json['offsetY'] as num?)?.toDouble() ?? 0.0,
      offsetZ: (json['offsetZ'] as num?)?.toDouble() ?? 0.0,
      scaleX: (json['scaleX'] as num?)?.toDouble() ?? 1.0,
      scaleY: (json['scaleY'] as num?)?.toDouble() ?? 1.0,
      rotationX: (json['rotationX'] as num?)?.toDouble() ?? 0.0,
      rotationY: (json['rotationY'] as num?)?.toDouble() ?? 0.0,
      rotationZ: (json['rotationZ'] as num?)?.toDouble() ?? 0.0,
      color: parseHexColor(json['color'] ?? '#FFFFFFFF'),
      outlineColor: json['outlineColor'] ?? 'auto',
      bold: json['bold'] ?? false,
      italic: json['italic'] ?? false,
      underline: json['underline'] ?? false,
      strikethrough: json['strikethrough'] ?? false,
      obfuscated: json['obfuscated'] ?? false,
      shadow: json['shadow'] ?? false,
      absoluteMode: json['absoluteMode'] ?? false,
      alignH: _parseAlignH(json['alignH']),
      alignV: _parseAlignV(json['alignV']),
      visible: json['visible'] ?? true,
      patternName: json['patternName'],
    );
  }

  static LineType _parseLineType(dynamic value) {
    if (value == null) return LineType.text;
    return LineType.values.firstWhere(
      (e) => e.name == value.toString(),
      orElse: () => LineType.text,
    );
  }

  static AlignH _parseAlignH(dynamic value) {
    if (value == null) return AlignH.center;
    return AlignH.values.firstWhere(
      (e) => e.name == value.toString(),
      orElse: () => AlignH.center,
    );
  }

  static AlignV _parseAlignV(dynamic value) {
    if (value == null) return AlignV.center;
    return AlignV.values.firstWhere(
      (e) => e.name == value.toString(),
      orElse: () => AlignV.center,
    );
  }
}

// ── Standard color names (from PRD.md §2.4) ──

const Map<String, int> standardColors = {
  'black': 0xFF000000,
  'dark_blue': 0xFF0000AA,
  'dark_green': 0xFF00AA00,
  'dark_aqua': 0xFF00AAAA,
  'dark_red': 0xFFAA0000,
  'dark_purple': 0xFFAA00AA,
  'gold': 0xFFFFAA00,
  'gray': 0xFFAAAAAA,
  'dark_gray': 0xFF555555,
  'blue': 0xFF5555FF,
  'green': 0xFF55FF55,
  'aqua': 0xFF55FFFF,
  'red': 0xFFFF5555,
  'light_purple': 0xFFFF55FF,
  'yellow': 0xFFFFFF55,
  'white': 0xFFFFFFFF,
};

/// Parse hex color string in #rgb / #rgba / #rrggbb / #rrggbbaa formats.
int parseHexColor(String hex) {
  hex = hex.trim();
  if (hex.isEmpty) return 0xFFFFFFFF;

  // Try standard color name first
  final lower = hex.toLowerCase();
  if (standardColors.containsKey(lower)) {
    return standardColors[lower]!;
  }

  if (!hex.startsWith('#')) {
    // Try as color name again without # prefix
    if (standardColors.containsKey(hex)) {
      return standardColors[hex]!;
    }
    return 0xFFFFFFFF;
  }

  hex = hex.substring(1);
  if (hex.length == 3) {
    final r = int.parse(hex[0] + hex[0], radix: 16);
    final g = int.parse(hex[1] + hex[1], radix: 16);
    final b = int.parse(hex[2] + hex[2], radix: 16);
    return (0xFF << 24) | (r << 16) | (g << 8) | b;
  }
  if (hex.length == 4) {
    final r = int.parse(hex[0] + hex[0], radix: 16);
    final g = int.parse(hex[1] + hex[1], radix: 16);
    final b = int.parse(hex[2] + hex[2], radix: 16);
    final a = int.parse(hex[3] + hex[3], radix: 16);
    return (a << 24) | (r << 16) | (g << 8) | b;
  }
  if (hex.length == 6) {
    final r = int.parse(hex.substring(0, 2), radix: 16);
    final g = int.parse(hex.substring(2, 4), radix: 16);
    final b = int.parse(hex.substring(4, 6), radix: 16);
    return (0xFF << 24) | (r << 16) | (g << 8) | b;
  }
  if (hex.length == 8) {
    final r = int.parse(hex.substring(0, 2), radix: 16);
    final g = int.parse(hex.substring(2, 4), radix: 16);
    final b = int.parse(hex.substring(4, 6), radix: 16);
    final a = int.parse(hex.substring(6, 8), radix: 16);
    return (a << 24) | (r << 16) | (g << 8) | b;
  }
  return 0xFFFFFFFF;
}

/// Convert ARGB int to #rrggbbaa hex string.
String colorToHex(int color) {
  final r = (color >> 16) & 0xFF;
  final g = (color >> 8) & 0xFF;
  final b = color & 0xFF;
  final a = (color >> 24) & 0xFF;
  return '#${r.toRadixString(16).padLeft(2, '0')}${g.toRadixString(16).padLeft(2, '0')}${b.toRadixString(16).padLeft(2, '0')}${a.toRadixString(16).padLeft(2, '0')}';
}
