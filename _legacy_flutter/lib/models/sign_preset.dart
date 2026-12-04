import 'text_line_data.dart';

class SignPreset {
  final String id;
  final String name;
  final String description;
  final List<TextLineData> lines;

  const SignPreset({
    required this.id,
    required this.name,
    required this.description,
    required this.lines,
  });
}

/// All 6 built-in presets from PRD.md §4.
const List<SignPreset> builtinPresets = [
  SignPreset(
    id: 'left_arrow_one_line',
    name: '左箭头 + 1 行文本',
    description: '箭头居左，1 行默认大小文本居右',
    lines: [
      TextLineData(
        type: LineType.pattern,
        content: 'arrow-left',
        patternName: 'arrow-left',
        size: 6.0,
        offsetX: -0.125,
        color: 0xFFFFFFFF,
      ),
      TextLineData(
        type: LineType.text,
        content: '文本',
        size: 6.0,
        offsetX: 0.125,
        color: 0xFFFFFFFF,
      ),
    ],
  ),
  SignPreset(
    id: 'one_line',
    name: '1 行文本',
    description: '单行居中文本，默认大小',
    lines: [
      TextLineData(
        type: LineType.text,
        content: '文本',
        size: 6.0,
        color: 0xFFFFFFFF,
      ),
    ],
  ),
  SignPreset(
    id: 'right_arrow_one_line',
    name: '右箭头 + 1 行文本',
    description: '箭头居右，1 行默认大小文本居左',
    lines: [
      TextLineData(
        type: LineType.pattern,
        content: 'arrow-right',
        patternName: 'arrow-right',
        size: 6.0,
        offsetX: 0.125,
        color: 0xFFFFFFFF,
      ),
      TextLineData(
        type: LineType.text,
        content: '文本',
        size: 6.0,
        offsetX: -0.125,
        color: 0xFFFFFFFF,
      ),
    ],
  ),
  SignPreset(
    id: 'left_arrow_two_lines',
    name: '左箭头 + 2 行文本',
    description: '箭头居左，2 行文本 (大小 6 + 大小 3)',
    lines: [
      TextLineData(
        type: LineType.pattern,
        content: 'arrow-left',
        patternName: 'arrow-left',
        size: 6.0,
        offsetX: -0.125,
        color: 0xFFFFFFFF,
      ),
      TextLineData(
        type: LineType.text,
        content: '第一行',
        size: 6.0,
        offsetX: 0.125,
        offsetY: -0.05,
        color: 0xFFFFFFFF,
      ),
      TextLineData(
        type: LineType.text,
        content: '第二行',
        size: 3.0,
        offsetX: 0.125,
        offsetY: 0.05,
        color: 0xFFFFFFFF,
      ),
    ],
  ),
  SignPreset(
    id: 'two_lines',
    name: '2 行文本',
    description: '2 行居中文本 (大小 6 + 大小 3)',
    lines: [
      TextLineData(
        type: LineType.text,
        content: '第一行',
        size: 6.0,
        offsetY: -0.05,
        color: 0xFFFFFFFF,
      ),
      TextLineData(
        type: LineType.text,
        content: '第二行',
        size: 3.0,
        offsetY: 0.05,
        color: 0xFFFFFFFF,
      ),
    ],
  ),
  SignPreset(
    id: 'right_arrow_two_lines',
    name: '右箭头 + 2 行文本',
    description: '箭头居右，2 行文本 (大小 6 + 大小 3)',
    lines: [
      TextLineData(
        type: LineType.pattern,
        content: 'arrow-right',
        patternName: 'arrow-right',
        size: 6.0,
        offsetX: 0.125,
        color: 0xFFFFFFFF,
      ),
      TextLineData(
        type: LineType.text,
        content: '第一行',
        size: 6.0,
        offsetX: -0.125,
        offsetY: -0.05,
        color: 0xFFFFFFFF,
      ),
      TextLineData(
        type: LineType.text,
        content: '第二行',
        size: 3.0,
        offsetX: -0.125,
        offsetY: 0.05,
        color: 0xFFFFFFFF,
      ),
    ],
  ),
];
