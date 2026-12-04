import 'text_line_data.dart';

enum CanvasMode { normal, minecraft }
enum BackgroundType { transparent, solidColor, woodPlanks, stoneBricks, concrete, metalPanel, customColor }

class SignBoard {
  final int version;
  final String name;
  final int width;
  final int height;
  final CanvasMode canvasMode;
  final int blocksWidth;
  final int blocksHeight;
  final int pixelsPerBlock;
  final String theme; // minecraft / modern
  final BackgroundType backgroundType;
  final int backgroundColor;
  final List<TextLineData> lines;

  const SignBoard({
    this.version = 1,
    this.name = 'Untitled',
    this.width = 512,
    this.height = 512,
    this.canvasMode = CanvasMode.normal,
    this.blocksWidth = 1,
    this.blocksHeight = 1,
    this.pixelsPerBlock = 128,
    this.theme = 'minecraft',
    this.backgroundType = BackgroundType.transparent,
    this.backgroundColor = 0x00000000,
    this.lines = const [],
  });

  int get pixelWidth => canvasMode == CanvasMode.minecraft ? blocksWidth * pixelsPerBlock : width;
  int get pixelHeight => canvasMode == CanvasMode.minecraft ? blocksHeight * pixelsPerBlock : height;

  SignBoard copyWith({
    int? version, String? name, int? width, int? height,
    CanvasMode? canvasMode, int? blocksWidth, int? blocksHeight,
    int? pixelsPerBlock, String? theme,
    BackgroundType? backgroundType, int? backgroundColor,
    List<TextLineData>? lines,
  }) {
    return SignBoard(
      version: version ?? this.version,
      name: name ?? this.name,
      width: width ?? this.width,
      height: height ?? this.height,
      canvasMode: canvasMode ?? this.canvasMode,
      blocksWidth: blocksWidth ?? this.blocksWidth,
      blocksHeight: blocksHeight ?? this.blocksHeight,
      pixelsPerBlock: pixelsPerBlock ?? this.pixelsPerBlock,
      theme: theme ?? this.theme,
      backgroundType: backgroundType ?? this.backgroundType,
      backgroundColor: backgroundColor ?? this.backgroundColor,
      lines: lines ?? this.lines,
    );
  }

  Map<String, dynamic> toJson() => {
    'version': version, 'name': name,
    'width': width, 'height': height,
    'canvasMode': canvasMode.name,
    if (canvasMode == CanvasMode.minecraft) ...{
      'blocksWidth': blocksWidth, 'blocksHeight': blocksHeight,
      'pixelsPerBlock': pixelsPerBlock,
    },
    'theme': theme,
    'backgroundType': backgroundType.name,
    'background': colorToHex(backgroundColor),
    'lines': lines.map((l) => l.toJson()).toList(),
  };

  factory SignBoard.fromJson(Map<String, dynamic> json) => SignBoard(
    version: json['version'] ?? 1,
    name: json['name'] ?? 'Untitled',
    width: json['width'] ?? 512,
    height: json['height'] ?? 512,
    canvasMode: _parseCM(json['canvasMode']),
    blocksWidth: json['blocksWidth'] ?? 1,
    blocksHeight: json['blocksHeight'] ?? 1,
    pixelsPerBlock: json['pixelsPerBlock'] ?? 128,
    theme: json['theme'] ?? 'minecraft',
    backgroundType: _parseBG(json['backgroundType']),
    backgroundColor: parseHexColor(json['background'] ?? '#00000000'),
    lines: (json['lines'] as List<dynamic>?)?.map((l) => TextLineData.fromJson(l as Map<String, dynamic>)).toList() ?? [],
  );

  SignBoard clone() => SignBoard.fromJson(toJson());

  static CanvasMode _parseCM(dynamic v) => CanvasMode.values.firstWhere((e) => e.name == v.toString(), orElse: () => CanvasMode.normal);
  static BackgroundType _parseBG(dynamic v) => BackgroundType.values.firstWhere((e) => e.name == v.toString(), orElse: () => BackgroundType.transparent);
}
