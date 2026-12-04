class ExportSettings {
  final String format; // png, svg, pdf
  final int width;
  final int height;
  final bool transparentBackground;
  final String theme; // minecraft, modern
  final String fileName;
  final String? pdfPageSize; // A4 or custom
  final double pdfMargin; // mm

  const ExportSettings({
    this.format = 'png',
    this.width = 512,
    this.height = 512,
    this.transparentBackground = true,
    this.theme = 'minecraft',
    this.fileName = 'sign_export',
    this.pdfPageSize,
    this.pdfMargin = 20.0,
  });

  ExportSettings copyWith({
    String? format,
    int? width,
    int? height,
    bool? transparentBackground,
    String? theme,
    String? fileName,
    String? pdfPageSize,
    double? pdfMargin,
  }) {
    return ExportSettings(
      format: format ?? this.format,
      width: width ?? this.width,
      height: height ?? this.height,
      transparentBackground: transparentBackground ?? this.transparentBackground,
      theme: theme ?? this.theme,
      fileName: fileName ?? this.fileName,
      pdfPageSize: pdfPageSize ?? this.pdfPageSize,
      pdfMargin: pdfMargin ?? this.pdfMargin,
    );
  }

  Map<String, dynamic> toJson() => {
        'format': format,
        'width': width,
        'height': height,
        'transparentBackground': transparentBackground,
        'theme': theme,
        'fileName': fileName,
        if (pdfPageSize != null) 'pdfPageSize': pdfPageSize,
        'pdfMargin': pdfMargin,
      };

  factory ExportSettings.fromJson(Map<String, dynamic> json) {
    return ExportSettings(
      format: json['format'] ?? 'png',
      width: json['width'] ?? 512,
      height: json['height'] ?? 512,
      transparentBackground: json['transparentBackground'] ?? true,
      theme: json['theme'] ?? 'minecraft',
      fileName: json['fileName'] ?? 'sign_export',
      pdfPageSize: json['pdfPageSize'],
      pdfMargin: (json['pdfMargin'] as num?)?.toDouble() ?? 20.0,
    );
  }
}
