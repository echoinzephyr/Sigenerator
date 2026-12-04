import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/editor_state.dart';
import '../../models/text_line_data.dart';

class EditorPanel extends ConsumerWidget {
  const EditorPanel({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final board = ref.watch(editorStateProvider);
    final selectedIndices = ref.watch(selectedLineIndicesProvider);
    final notifier = ref.read(editorStateProvider.notifier);

    return Container(
      width: 264,
      color: const Color(0xFF16161A),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        // Header
        Container(height: 36, padding: const EdgeInsets.symmetric(horizontal: 12), color: const Color(0xFF1C1C22),
          child: Row(children: [
            const Text('文本行', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFFB0B0BA))),
            const SizedBox(width: 8),
            Container(padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1), decoration: BoxDecoration(color: const Color(0xFF2A2A34), borderRadius: BorderRadius.circular(8)), child: Text('${board.lines.length}', style: const TextStyle(fontSize: 10, color: Color(0xFF8A8AA0)))),
            const Spacer(),
            _hdrBtn(Icons.add, '添加行', () => notifier.addLine()),
            const SizedBox(width: 4),
            _hdrBtn(Icons.reorder, '全部重排', () => _rearrangeAll(ref)),
            const SizedBox(width: 4),
            _hdrBtn(Icons.flip, '翻转', () => _flipSelected(ref, selectedIndices)),
          ])),
        Expanded(
          child: board.lines.isEmpty
              ? const Center(child: Text('点击 + 添加文本行', style: TextStyle(fontSize: 12, color: Color(0xFF4A4A5A))))
              : ListView.builder(
                  padding: const EdgeInsets.all(6),
                  itemCount: board.lines.length,
                  itemBuilder: (ctx, i) => _LineCard(
                    key: ValueKey('line_$i'),
                    index: i,
                    line: board.lines[i],
                    selected: selectedIndices.contains(i),
                    selectedCount: selectedIndices.length,
                    onTap: () => _toggleSelection(ref, i, selectedIndices),
                    onChanged: (l) => notifier.updateLine(i, l),
                    onDelete: () { notifier.removeLine(i); _removeSelection(ref, i); },
                    onDup: () => notifier.duplicateLine(i),
                    onMoveUp: () { if (i > 0) notifier.moveLine(i, i - 1); },
                    onMoveDown: () { if (i < board.lines.length - 1) notifier.moveLine(i, i + 1); },
                    onApplyToAll: (fn) { for (final si in selectedIndices) { notifier.updateLine(si, fn(board.lines[si])); } },
                  ),
                ),
        ),
      ]),
    );
  }

  Widget _hdrBtn(IconData icon, String tip, VoidCallback cb) {
    return Tooltip(message: tip, child: GestureDetector(onTap: cb, child: Container(width: 24, height: 24, decoration: BoxDecoration(color: const Color(0xFF2A2A34), borderRadius: BorderRadius.circular(4)), child: Icon(icon, size: 13, color: const Color(0xFF8A8AA0)))));
  }

  void _toggleSelection(WidgetRef ref, int i, List<int> sel) { final set = sel.toSet(); set.contains(i) ? set.remove(i) : set.add(i); ref.read(selectedLineIndicesProvider.notifier).state = set.toList(); }
  void _removeSelection(WidgetRef ref, int i) { final list = [...ref.read(selectedLineIndicesProvider)]; list.remove(i); ref.read(selectedLineIndicesProvider.notifier).state = list; }
  void _rearrangeAll(WidgetRef ref) { final b = ref.read(editorStateProvider); final n = ref.read(editorStateProvider.notifier); if (b.lines.isEmpty) return; final gap = b.pixelHeight.toDouble() / (b.lines.length + 1); for (int i = 0; i < b.lines.length; i++) { if (b.lines[i].absoluteMode) continue; n.updateLine(i, b.lines[i].copyWith(offsetY: (i + 1) * gap / b.pixelHeight - 0.5)); } }
  void _flipSelected(WidgetRef ref, List<int> sel) { final n = ref.read(editorStateProvider.notifier); final b = ref.read(editorStateProvider); for (final i in sel) { final l = b.lines[i]; n.updateLine(i, l.copyWith(offsetX: -l.offsetX, alignH: l.alignH == AlignH.left ? AlignH.right : l.alignH == AlignH.right ? AlignH.left : AlignH.center)); } }
}

// ═══════════════════════════════════════════
// LINE CARD
// ═══════════════════════════════════════════
class _LineCard extends StatefulWidget {
  final int index, selectedCount;
  final TextLineData line;
  final bool selected;
  final VoidCallback onTap, onDelete, onDup, onMoveUp, onMoveDown;
  final ValueChanged<TextLineData> onChanged;
  final void Function(TextLineData Function(TextLineData)) onApplyToAll;

  const _LineCard({Key? key, required this.index, required this.line, required this.selected, required this.selectedCount, required this.onTap, required this.onChanged, required this.onDelete, required this.onDup, required this.onMoveUp, required this.onMoveDown, required this.onApplyToAll}) : super(key: key);

  @override
  State<_LineCard> createState() => _LineCardState();
}

class _LineCardState extends State<_LineCard> {
  late TextEditingController _ctrl;
  bool _expanded = true;
  bool _committed = true;

  @override
  void initState() { super.initState(); _ctrl = TextEditingController(text: widget.line.content); }
  @override
  void didUpdateWidget(_LineCard old) { super.didUpdateWidget(old); if (old.line.content != widget.line.content && _committed) { final sel = _ctrl.selection; _ctrl.text = widget.line.content; _ctrl.selection = sel; } }
  @override
  void dispose() { _ctrl.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext ctx) {
    final l = widget.line; final sel = widget.selected;
    final bc = sel ? const Color(0xFFB3C5FF) : const Color(0xFF2A2A34);
    final bg = sel ? const Color(0xFF1E2030) : const Color(0xFF1C1C22);

    return Container(
      margin: const EdgeInsets.only(bottom: 4),
      decoration: BoxDecoration(border: Border.all(color: bc, width: sel ? 1.5 : 1), borderRadius: BorderRadius.circular(6), color: bg),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        // Header
        GestureDetector(
          onTap: widget.onTap,
          child: Container(height: 30, padding: const EdgeInsets.symmetric(horizontal: 8),
            child: Row(children: [
              GestureDetector(onTap: () => setState(() => _expanded = !_expanded), child: Icon(_expanded ? Icons.keyboard_arrow_up : Icons.keyboard_arrow_down, size: 16, color: const Color(0xFF8A8AA0))),
              const SizedBox(width: 4),
              Text('行${widget.index + 1}', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: Color(0xFF8A8AA0))),
              const SizedBox(width: 6),
              Container(padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1), decoration: BoxDecoration(color: const Color(0xFF2A2A34), borderRadius: BorderRadius.circular(3)), child: Text(_t(l.type), style: const TextStyle(fontSize: 8, color: Color(0xFF8A8AA0)))),
              const Spacer(),
              GestureDetector(onTap: () => widget.onChanged(l.copyWith(visible: !l.visible)), child: Icon(l.visible ? Icons.visibility : Icons.visibility_off, size: 13, color: l.visible ? const Color(0xFF6A6A7A) : const Color(0xFF8B4B4B))),
              const SizedBox(width: 4),
              GestureDetector(onTap: widget.onMoveUp, child: const Icon(Icons.keyboard_arrow_up, size: 14, color: Color(0xFF6A6A7A))),
              GestureDetector(onTap: widget.onMoveDown, child: const Icon(Icons.keyboard_arrow_down, size: 14, color: Color(0xFF6A6A7A))),
              const SizedBox(width: 2),
              GestureDetector(onTap: widget.onDelete, child: const Icon(Icons.close, size: 13, color: Color(0xFF8B4B4B))),
            ])),
        ),
        if (_expanded) Padding(padding: const EdgeInsets.fromLTRB(8, 0, 8, 8), child: Column(children: [
          const SizedBox(height: 4),
          // Content
          TextField(
            controller: _ctrl,
            style: const TextStyle(fontSize: 12, color: Color(0xFFE0DED8)),
            maxLines: 2,
            decoration: const InputDecoration(
              hintText: '文本内容 (-json / -pattern / -rect)',
              hintStyle: TextStyle(fontSize: 10, color: Color(0xFF4A4A5A)),
              contentPadding: EdgeInsets.symmetric(horizontal: 8, vertical: 6),
              filled: true,
              fillColor: Color(0xFF12121A),
              border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(4)), borderSide: BorderSide(color: Color(0xFF2A2A34))),
              enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(4)), borderSide: BorderSide(color: Color(0xFF2A2A34))),
              focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(4)), borderSide: BorderSide(color: Color(0xFFB3C5FF))),
              isDense: true,
            ),
            onChanged: (v) { _committed = false; widget.onChanged(l.copyWith(content: v)); },
            onSubmitted: (_) => _committed = true,
            onTapOutside: (_) => _committed = true,
          ),
          const SizedBox(height: 6),
          // Type chips
          Wrap(spacing: 4, runSpacing: 2, children: LineType.values.map((t) {
            final a = l.type == t;
            return GestureDetector(
              onTap: () => widget.onChanged(l.copyWith(type: t)),
              child: Container(padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3), decoration: BoxDecoration(color: a ? const Color(0xFFB3C5FF).withAlpha(20) : const Color(0xFF1C1C22), borderRadius: BorderRadius.circular(4), border: Border.all(color: a ? const Color(0xFFB3C5FF).withAlpha(60) : const Color(0xFF2A2A34))), child: Text(t.name, style: TextStyle(fontSize: 9, fontWeight: FontWeight.w600, color: a ? const Color(0xFFB3C5FF) : const Color(0xFF6A6A7A)))),
            );
          }).toList()),
          const SizedBox(height: 6),
          // Format + toggles
          Row(children: [
            _fmt('B', l.bold, () => _apply(l.copyWith(bold: !l.bold))),
            _fmt('I', l.italic, () => _apply(l.copyWith(italic: !l.italic))),
            _fmt('U', l.underline, () => _apply(l.copyWith(underline: !l.underline))),
            _fmt('S', l.strikethrough, () => _apply(l.copyWith(strikethrough: !l.strikethrough))),
            _fmt('O', l.obfuscated, () => _apply(l.copyWith(obfuscated: !l.obfuscated))),
            const SizedBox(width: 8),
            _chip('阴影', l.shadow, (v) => _apply(l.copyWith(shadow: v))),
            const SizedBox(width: 6),
            _chip('绝对', l.absoluteMode, (v) => _apply(l.copyWith(absoluteMode: v))),
          ]),
          const SizedBox(height: 6),
          // Spinners
          Row(children: [
            Expanded(child: _SpinBar('大小', l.size, 0.1, 512, 0.5, (v) => _applyNum(l, (nl) => nl.copyWith(size: v)))),
            const SizedBox(width: 4),
            Expanded(child: _SpinBar('X', l.offsetX, -4096, 4096, 0.01, (v) => _applyNum(l, (nl) => nl.copyWith(offsetX: v)))),
            const SizedBox(width: 4),
            Expanded(child: _SpinBar('Y', l.offsetY, -4096, 4096, 0.01, (v) => _applyNum(l, (nl) => nl.copyWith(offsetY: v)))),
          ]),
          const SizedBox(height: 4),
          Row(children: [
            Expanded(child: _SpinBar('SX', l.scaleX, 0, 10, 0.1, (v) => _applyNum(l, (nl) => nl.copyWith(scaleX: v)))),
            const SizedBox(width: 4),
            Expanded(child: _SpinBar('SY', l.scaleY, 0, 10, 0.1, (v) => _applyNum(l, (nl) => nl.copyWith(scaleY: v)))),
            const SizedBox(width: 4),
            Expanded(child: _SpinBar('RZ', l.rotationZ, -180, 180, 5, (v) => _applyNum(l, (nl) => nl.copyWith(rotationZ: v)))),
          ]),
          const SizedBox(height: 6),
          // Color + Align
          Row(children: [
            _colorBtn('颜色', l.color, (c) => _apply(l.copyWith(color: c))),
            const SizedBox(width: 6),
            _outlineBtn('描边', l.outlineColor, (c) => _apply(l.copyWith(outlineColor: c))),
            const Spacer(),
            _smallBtn('L', l.alignH == AlignH.left, () => _apply(l.copyWith(alignH: AlignH.left))),
            _smallBtn('C', l.alignH == AlignH.center, () => _apply(l.copyWith(alignH: AlignH.center))),
            _smallBtn('R', l.alignH == AlignH.right, () => _apply(l.copyWith(alignH: AlignH.right))),
            const SizedBox(width: 4),
            _smallBtn('T', l.alignV == AlignV.top, () => _apply(l.copyWith(alignV: AlignV.top))),
            _smallBtn('M', l.alignV == AlignV.center, () => _apply(l.copyWith(alignV: AlignV.center))),
            _smallBtn('B', l.alignV == AlignV.bottom, () => _apply(l.copyWith(alignV: AlignV.bottom))),
          ]),
          if (widget.selectedCount > 1 && widget.selected)
            Padding(padding: const EdgeInsets.only(top: 4), child: Text('${widget.selectedCount} 行选中', style: const TextStyle(fontSize: 9, color: Color(0xFFB3C5FF), fontStyle: FontStyle.italic))),
        ])),
      ]),
    );
  }

  Widget _fmt(String label, bool active, VoidCallback cb) {
    return GestureDetector(onTap: cb, child: Container(width: 24, height: 24, decoration: BoxDecoration(borderRadius: BorderRadius.circular(3), border: Border.all(color: active ? const Color(0xFFB3C5FF) : const Color(0xFF2A2A34)), color: active ? const Color(0xFFB3C5FF).withAlpha(16) : null), alignment: Alignment.center, child: Text(label, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: active ? const Color(0xFFB3C5FF) : const Color(0xFF6A6A7A)))));
  }

  Widget _chip(String label, bool val, ValueChanged<bool> cb) {
    return GestureDetector(onTap: () => cb(!val), child: Row(mainAxisSize: MainAxisSize.min, children: [
      Container(width: 14, height: 14, decoration: BoxDecoration(borderRadius: BorderRadius.circular(3), border: Border.all(color: val ? const Color(0xFFB3C5FF) : const Color(0xFF2A2A34)), color: val ? const Color(0xFFB3C5FF).withAlpha(30) : null), child: val ? const Icon(Icons.check, size: 9, color: Color(0xFFB3C5FF)) : null),
      const SizedBox(width: 4),
      Text(label, style: const TextStyle(fontSize: 10, color: Color(0xFF9A9A9A))),
    ]));
  }

  Widget _smallBtn(String label, bool active, VoidCallback cb) {
    return GestureDetector(onTap: cb, child: Container(width: 22, height: 20, decoration: BoxDecoration(borderRadius: BorderRadius.circular(3), border: Border.all(color: active ? const Color(0xFFB3C5FF) : const Color(0xFF2A2A34)), color: active ? const Color(0xFFB3C5FF).withAlpha(16) : null), alignment: Alignment.center, child: Text(label, style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, color: active ? const Color(0xFFB3C5FF) : const Color(0xFF6A6A7A)))));
  }

  Widget _colorBtn(String label, int color, ValueChanged<int> cb) {
    return GestureDetector(
      onTap: () => _showColorPicker(color, cb),
      child: Container(height: 24, padding: const EdgeInsets.symmetric(horizontal: 6), decoration: BoxDecoration(borderRadius: BorderRadius.circular(4), border: Border.all(color: const Color(0xFF2A2A34)), color: const Color(0xFF1C1C22)), child: Row(mainAxisSize: MainAxisSize.min, children: [
        Container(width: 12, height: 12, decoration: BoxDecoration(borderRadius: BorderRadius.circular(2), color: Color(color), border: Border.all(color: const Color(0xFF3A3A44)))),
        const SizedBox(width: 4),
        Text(label, style: const TextStyle(fontSize: 9, color: Color(0xFF8A8AA0))),
        const Icon(Icons.arrow_drop_down, size: 12, color: Color(0xFF6A6A7A)),
      ])),
    );
  }

  void _showColorPicker(int current, ValueChanged<int> cb) {
    final p = [0xFF000000, 0xFF0000AA, 0xFF00AA00, 0xFF00AAAA, 0xFFAA0000, 0xFFAA00AA, 0xFFFFAA00, 0xFFAAAAAA, 0xFF555555, 0xFF5555FF, 0xFF55FF55, 0xFF55FFFF, 0xFFFF5555, 0xFFFF55FF, 0xFFFFFF55, 0xFFFFFFFF];
    showDialog(context: context, builder: (ctx) => AlertDialog(backgroundColor: const Color(0xFF1C1C22), title: const Text('选择颜色', style: TextStyle(fontSize: 13, color: Color(0xFFE4E2E0))), content: Wrap(spacing: 4, runSpacing: 4, children: p.map((c) => GestureDetector(onTap: () { cb(c); Navigator.pop(ctx); }, child: Container(width: 30, height: 30, decoration: BoxDecoration(borderRadius: BorderRadius.circular(4), color: Color(c), border: Border.all(color: c == current ? const Color(0xFFB3C5FF) : const Color(0xFF2A2A34), width: c == current ? 2 : 1))))).toList())));
  }

  Widget _outlineBtn(String label, String cur, ValueChanged<String> cb) {
    return PopupMenuButton<String>(offset: const Offset(0, 24), onSelected: cb,
      child: Container(height: 24, padding: const EdgeInsets.symmetric(horizontal: 6), decoration: BoxDecoration(borderRadius: BorderRadius.circular(4), border: Border.all(color: const Color(0xFF2A2A34)), color: const Color(0xFF1C1C22)), child: Row(mainAxisSize: MainAxisSize.min, children: [Text(label, style: const TextStyle(fontSize: 9, color: Color(0xFF8A8AA0))), const SizedBox(width: 4), Text(cur, style: const TextStyle(fontSize: 9, color: Color(0xFFC0BEB8))), const Icon(Icons.arrow_drop_down, size: 12, color: Color(0xFF6A6A7A))])),
      itemBuilder: (_) => ['none', 'auto', '#000000', '#FFFFFF'].map((v) => PopupMenuItem(value: v, child: Text(v, style: const TextStyle(fontSize: 11, color: Color(0xFFC0BEB8))))).toList());
  }

  void _apply(TextLineData u) { if (widget.selectedCount > 1 && widget.selected) widget.onApplyToAll((l) => l.copyWith(bold: u.bold, italic: u.italic, underline: u.underline, strikethrough: u.strikethrough, obfuscated: u.obfuscated, shadow: u.shadow, absoluteMode: u.absoluteMode, color: u.color, outlineColor: u.outlineColor, alignH: u.alignH, alignV: u.alignV)); else widget.onChanged(u); }
  void _applyNum(TextLineData l, TextLineData Function(TextLineData) fn) { if (widget.selectedCount > 1 && widget.selected) widget.onApplyToAll(fn); else widget.onChanged(fn(l)); }

  String _t(LineType t) { switch (t) { case LineType.text: return 'text'; case LineType.json: return 'json'; case LineType.pattern: return 'pattern'; case LineType.nbt: return 'nbt'; case LineType.rect: return 'rect'; case LineType.texture: return 'texture'; } }
}

// ═══════════════════════════════════════════
// COMPACT SPINNER BAR (StatefulWidget so controller survives)
// ═══════════════════════════════════════════
class _SpinBar extends StatefulWidget {
  final String label;
  final double value, min, max, step;
  final ValueChanged<double> onChanged;

  const _SpinBar(this.label, this.value, this.min, this.max, this.step, this.onChanged);

  @override
  State<_SpinBar> createState() => _SpinBarState();
}

class _SpinBarState extends State<_SpinBar> {
  late TextEditingController _ctrl;

  @override
  void initState() { super.initState(); _ctrl = TextEditingController(text: _fmt(widget.value)); }

  @override
  void didUpdateWidget(_SpinBar old) {
    super.didUpdateWidget(old);
    if (old.value != widget.value && widget.value != double.tryParse(_ctrl.text)) {
      _ctrl.text = _fmt(widget.value);
    }
  }

  @override
  void dispose() { _ctrl.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 28,
      padding: const EdgeInsets.symmetric(horizontal: 6),
      decoration: BoxDecoration(borderRadius: BorderRadius.circular(4), border: Border.all(color: const Color(0xFF2A2A34)), color: const Color(0xFF12121A)),
      child: Row(children: [
        Expanded(child: TextField(
          controller: _ctrl,
          style: const TextStyle(fontSize: 10, color: Color(0xFFE0DED8)),
          textAlign: TextAlign.center,
          decoration: InputDecoration(
            labelText: widget.label,
            labelStyle: const TextStyle(fontSize: 7, color: Color(0xFF5A5A6A)),
            border: InputBorder.none, contentPadding: EdgeInsets.zero, isDense: true,
          ),
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          onSubmitted: (s) { final v = double.tryParse(s); if (v != null) widget.onChanged(v.clamp(widget.min, widget.max)); },
        )),
      ]),
    );
  }

  String _fmt(double v) {
    if (v == v.roundToDouble() && v.abs() < 1000) return v.toStringAsFixed(0);
    if (v.abs() < 10) return v.toStringAsFixed(2);
    return v.toStringAsFixed(1);
  }
}
