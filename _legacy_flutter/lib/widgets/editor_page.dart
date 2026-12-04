import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/sign_board.dart';
import '../models/text_line_data.dart';
import '../providers/editor_state.dart';
import '../rendering/sign_painter.dart';
import '../rendering/renderers/minecraft_renderer.dart';
import 'sign_canvas.dart';

class EditorPage extends ConsumerStatefulWidget {
  const EditorPage({super.key});
  @override
  ConsumerState<EditorPage> createState() => _EditorPageState();
}

class _EditorPageState extends ConsumerState<EditorPage> {
  bool _leftOpen = false, _rightOpen = true;

  @override
  Widget build(BuildContext ctx) {
    return Scaffold(
      backgroundColor: const Color(0xFF101014),
      body: Stack(children: [
        const SignCanvas(),
        Positioned(top: 0, left: 0, right: 0, child: _topBar()),
        if (_leftOpen) Positioned(top: 36, left: 0, bottom: 0, child: _leftPanel()),
        if (_rightOpen) Positioned(top: 36, right: 0, bottom: 0, child: _rightPanel()),
      ]),
    );
  }

  Widget _topBar() {
    final b = ref.watch(editorStateProvider);
    final cm = ref.watch(canvasModeProvider);
    final sg = ref.watch(showGridProvider);
    final n = ref.read(editorStateProvider.notifier);
    final mc = cm == CanvasMode.minecraft;
    return Container(height: 32, padding: const EdgeInsets.symmetric(horizontal: 6), color: const Color(0xE816161A), child: Row(children: [
      _tb(Icons.menu, _leftOpen, () => setState(() => _leftOpen = !_leftOpen)),
      const SizedBox(width: 2),
      _tb(Icons.layers, _rightOpen, () => setState(() => _rightOpen = !_rightOpen)),
      const SizedBox(width: 10),
      _seg(cm == CanvasMode.normal ? 0 : 1, ['像素','方块'], (i) { final v = i==0?CanvasMode.normal:CanvasMode.minecraft; ref.read(canvasModeProvider.notifier).state=v; n.setCanvasMode(v); }),
      const SizedBox(width: 6),
      _tb(Icons.grid_on, sg, () => ref.read(showGridProvider.notifier).state=!sg),
      if (mc) ...[const SizedBox(width: 6),
        _tb(Icons.remove, false, () => n.shrinkBlockRight()),
        Text('${b.blocksWidth}×${b.blocksHeight}', style: const TextStyle(fontSize: 9, color: Color(0xFF8A8AA0))),
        _tb(Icons.add, false, () => n.expandBlockRight()),
        const SizedBox(width: 4),
        _tb(Icons.remove, false, () => n.shrinkBlockDown()),
        _tb(Icons.add, false, () => n.expandBlockDown()),
      ],
      const SizedBox(width: 8),
      _tb(Icons.undo, false, () => n.undo()),
      _tb(Icons.redo, false, () => n.redo()),
      const Spacer(),
      Text('${b.pixelWidth}×${b.pixelHeight} | ${b.lines.length}行', style: const TextStyle(fontSize: 9, color: Color(0xFF6A6A7A))),
    ]));
  }

  Widget _tb(IconData i, bool on, VoidCallback cb) {
    return GestureDetector(
      onTap: cb,
      child: Container(
        width: 26, height: 26,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(4),
          color: on ? const Color(0xFFB3C5FF).withAlpha(20) : null,
        ),
        child: Icon(i, size: 14, color: on ? const Color(0xFFB3C5FF) : const Color(0xFF8A8AA0)),
      ),
    );
  }

  Widget _seg(int sel, List<String> ls, ValueChanged<int> cb) {
    return Container(
      height: 24,
      decoration: BoxDecoration(borderRadius: BorderRadius.circular(4), color: const Color(0xFF2A2A34)),
      child: Row(children: List.generate(ls.length, (i) => GestureDetector(
        onTap: () => cb(i),
        child: Container(
          height: 24, padding: const EdgeInsets.symmetric(horizontal: 10),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(4), color: i == sel ? const Color(0xFF3E3E54) : null),
          child: Center(child: Text(ls[i], style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: i == sel ? const Color(0xFFB3C5FF) : const Color(0xFF6A6A7A)))),
        ),
      ))),
    );
  }

  Widget _leftPanel() {
    final b = ref.watch(editorStateProvider);
    final si = ref.watch(selectedLineIndicesProvider);
    final n = ref.read(editorStateProvider.notifier);
    return Container(width: 260, decoration: BoxDecoration(color: const Color(0xEE16161A), border: const Border(right: BorderSide(color: Color(0xFF2A2A34)))), child: Column(children: [
      _ph('文本行', Row(mainAxisSize: MainAxisSize.min, children: [
        _hBtn(Icons.add, () => n.addLine()),
        const SizedBox(width: 4),
        _hBtn(Icons.reorder, () { if (b.lines.isEmpty) return; final g = b.pixelHeight.toDouble()/(b.lines.length+1); for (int i=0; i<b.lines.length; i++) { if (!b.lines[i].absoluteMode) n.updateLine(i, b.lines[i].copyWith(offsetY: (i+1)*g/b.pixelHeight-0.5)); } }),
      ])),
      Expanded(child: b.lines.isEmpty ? Center(child: Text('点击 + 添加行', style: TextStyle(fontSize: 11, color: Colors.grey.shade700))) : ListView.builder(padding: const EdgeInsets.all(4), itemCount: b.lines.length, itemBuilder: (_, i) {
        final l = b.lines[i]; final sel = si.contains(i);
        return CardLine(i: i, line: l, sel: sel, sc: si.length,
          onTap: () { final s = si.toSet(); s.contains(i) ? s.remove(i) : s.add(i); ref.read(selectedLineIndicesProvider.notifier).state = s.toList(); },
          onCh: (v) => n.updateLine(i, v),
          onDel: () { n.removeLine(i); final ns = [...si]; ns.remove(i); ref.read(selectedLineIndicesProvider.notifier).state = ns; },
          onDup: () => n.duplicateLine(i),
          onUp: () { if (i>0) n.moveLine(i, i-1); },
          onDn: () { if (i<b.lines.length-1) n.moveLine(i, i+1); },
          onAll: (fn) { for (final j in si) n.updateLine(j, fn(b.lines[j])); },
        );
      })),
    ]));
  }

  Widget _hBtn(IconData i, VoidCallback cb) => GestureDetector(onTap: cb, child: Container(width: 24, height: 24, decoration: BoxDecoration(color: const Color(0xFF2A2A34), borderRadius: BorderRadius.circular(4)), child: Icon(i, size: 13, color: const Color(0xFF8A8AA0))));

  Widget _ph(String t, Widget extra) => Container(height: 32, padding: const EdgeInsets.symmetric(horizontal: 10), color: const Color(0xFF1C1C22), child: Row(children: [Text(t, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Color(0xFFB0B0BA))), const Spacer(), extra]));

  Widget _rightPanel() {
    final b = ref.watch(editorStateProvider);
    final n = ref.read(editorStateProvider.notifier);
    final cm = ref.watch(canvasModeProvider);
    return Container(width: 200, decoration: BoxDecoration(color: const Color(0xEE16161A), border: const Border(left: BorderSide(color: Color(0xFF2A2A34)))), child: Column(children: [
      _ph('属性', const SizedBox.shrink()),
      Expanded(child: ListView(padding: const EdgeInsets.all(6), children: [
        _sec('背景'), _bgChips(b, n), const SizedBox(height: 10),
        _sec('画布'),
        if (cm == CanvasMode.minecraft) ...[
          _rw('块宽', b.blocksWidth, () => n.expandBlockRight(), () => n.shrinkBlockRight()),
          _rw('块高', b.blocksHeight, () => n.expandBlockDown(), () => n.shrinkBlockDown()),
          _rw('px/块', b.pixelsPerBlock, () => n.setPixelsPerBlock(b.pixelsPerBlock*2), () => n.setPixelsPerBlock((b.pixelsPerBlock~/2).clamp(64,512))),
        ],
        _tf('W', b.pixelWidth, (v) => n.setPixelDimensions(v.clamp(64,4096), b.pixelHeight)),
        _tf('H', b.pixelHeight, (v) => n.setPixelDimensions(b.pixelWidth, v.clamp(64,4096))),
        const SizedBox(height: 10),
        _sec('主题'), _themeChips(), const SizedBox(height: 6),
        _sw('网格', ref.watch(showGridProvider), () => ref.read(showGridProvider.notifier).state = !ref.read(showGridProvider)),
      ])),
    ]));
  }

  Widget _sec(String t) => Padding(padding: const EdgeInsets.only(bottom: 4), child: Text(t, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: Color(0xFF8A8AA0))));
  Widget _bgChips(SignBoard b, dynamic n) => Wrap(spacing: 4, runSpacing: 4, children: [
    (BackgroundType.transparent, '透明'), (BackgroundType.woodPlanks, '木纹'), (BackgroundType.stoneBricks, '石砖'), (BackgroundType.concrete, '混凝土'), (BackgroundType.metalPanel, '钢板')
  ].map((t) {
    final sel = b.backgroundType == t.$1;
    return GestureDetector(
      onTap: () => n.setBackgroundType(t.$1),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(4),
          color: sel ? const Color(0xFFB3C5FF).withAlpha(20) : const Color(0xFF2A2A34),
          border: Border.all(color: sel ? const Color(0xFFB3C5FF) : const Color(0xFF2A2A34)),
        ),
        child: Text(t.$2, style: TextStyle(fontSize: 10, color: sel ? const Color(0xFFB3C5FF) : const Color(0xFF8A8AA0))),
      ),
    );
  }).toList());

  Widget _rw(String l, int v, VoidCallback inc, VoidCallback dec) => Padding(padding: const EdgeInsets.only(bottom: 4), child: Row(children: [
    Text(l, style: const TextStyle(fontSize: 10, color: Color(0xFF8A8AA0))), const Spacer(),
    RoundBtn(Icons.remove, dec), const SizedBox(width: 4), SizedBox(width: 32, child: Text('$v', textAlign: TextAlign.center, style: const TextStyle(fontSize: 11, color: Color(0xFFC0BEB8)))), const SizedBox(width: 4), RoundBtn(Icons.add, inc),
  ]));

  Widget _tf(String l, int v, ValueChanged<int> cb) => Padding(padding: const EdgeInsets.only(bottom: 4), child: Row(children: [
    Text(l, style: const TextStyle(fontSize: 10, color: Color(0xFF8A8AA0))), const Spacer(),
    SizedBox(width: 72, height: 26, child: NField(init: v.toString(), cb: (s) { final n = int.tryParse(s); if (n != null) cb(n); })),
  ]));

  Widget _themeChips() {
    final tm = ref.watch(themeModeProvider);
    return Row(children: ['minecraft', 'modern'].map((v) {
      final sel = tm == v;
      return GestureDetector(
        onTap: () => ref.read(themeModeProvider.notifier).state = v,
        child: Container(
          margin: const EdgeInsets.only(right: 4),
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(4),
            color: sel ? const Color(0xFFB3C5FF).withAlpha(20) : const Color(0xFF2A2A34),
          ),
          child: Text(v, style: TextStyle(fontSize: 10, color: sel ? const Color(0xFFB3C5FF) : const Color(0xFF8A8AA0))),
        ),
      );
    }).toList());
  }

  Widget _sw(String l, bool v, VoidCallback cb) { return Row(children: [Text(l, style: const TextStyle(fontSize: 10, color: Color(0xFF8A8AA0))), const Spacer(), _swToggle(v, cb)]); }

  Widget _swToggle(bool v, VoidCallback cb) {
    return GestureDetector(
      onTap: cb,
      child: Container(
        width: 36, height: 20, padding: const EdgeInsets.all(2),
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(10), color: v ? const Color(0xFFB3C5FF) : const Color(0xFF2A2A34)),
        child: Align(alignment: v ? Alignment.centerRight : Alignment.centerLeft, child: Container(width: 16, height: 16, decoration: const BoxDecoration(shape: BoxShape.circle, color: Color(0xFFE4E2E0)))),
      ),
    );
  }
}

class RoundBtn extends StatelessWidget {
  final IconData icon; final VoidCallback cb;
  const RoundBtn(this.icon, this.cb, {super.key});
  @override
  Widget build(BuildContext _) => GestureDetector(onTap: cb, child: Container(width: 22, height: 22, decoration: BoxDecoration(borderRadius: BorderRadius.circular(4), color: const Color(0xFF2A2A34)), child: Icon(icon, size: 12, color: const Color(0xFF8A8AA0))));
}

class NField extends StatefulWidget {
  final String init; final ValueChanged<String> cb;
  const NField({required this.init, required this.cb, super.key});
  @override
  State<NField> createState() => _NFieldState();
}

class _NFieldState extends State<NField> {
  late final TextEditingController c = TextEditingController(text: widget.init);
  @override
  void dispose() { c.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext _) => TextField(controller: c, style: const TextStyle(fontSize: 11, color: Color(0xFFC0BEB8)), textAlign: TextAlign.center, decoration: const InputDecoration(border: OutlineInputBorder(), contentPadding: EdgeInsets.symmetric(horizontal: 4, vertical: 2), isDense: true), onSubmitted: widget.cb);
}

// ═══════════════════ LINE CARD ═══════════════════
class CardLine extends StatefulWidget {
  final int i, sc;
  final TextLineData line;
  final bool sel;
  final VoidCallback onTap, onDel, onDup, onUp, onDn;
  final ValueChanged<TextLineData> onCh;
  final void Function(TextLineData Function(TextLineData)) onAll;
  const CardLine({super.key, required this.i, required this.line, required this.sel, required this.sc, required this.onTap, required this.onCh, required this.onDel, required this.onDup, required this.onUp, required this.onDn, required this.onAll});
  @override
  State<CardLine> createState() => _CardLineState();
}

class _CardLineState extends State<CardLine> {
  late TextEditingController _c = TextEditingController(text: widget.line.content);
  bool _open = true, _committed = true;

  @override
  void didUpdateWidget(CardLine old) { super.didUpdateWidget(old); if (old.line.content != widget.line.content && _committed) { final s = _c.selection; _c.text = widget.line.content; _c.selection = s; } }
  @override
  void dispose() { _c.dispose(); super.dispose(); }

  void _a(TextLineData u) { if (widget.sc > 1 && widget.sel) widget.onAll((l) => l.copyWith(bold: u.bold, italic: u.italic, underline: u.underline, strikethrough: u.strikethrough, obfuscated: u.obfuscated, shadow: u.shadow, absoluteMode: u.absoluteMode, color: u.color, outlineColor: u.outlineColor, alignH: u.alignH, alignV: u.alignV)); else widget.onCh(u); }
  void _an(TextLineData l, TextLineData Function(TextLineData) fn) { if (widget.sc > 1 && widget.sel) widget.onAll(fn); else widget.onCh(fn(l)); }

  @override
  Widget build(BuildContext _) {
    final l = widget.line;
    final bc = widget.sel ? const Color(0xFFB3C5FF) : const Color(0xFF2A2A34);
    return Container(
      margin: const EdgeInsets.only(bottom: 3),
      decoration: BoxDecoration(border: Border.all(color: bc, width: widget.sel ? 1.5 : 1), borderRadius: BorderRadius.circular(4), color: widget.sel ? const Color(0xFF1E2030) : const Color(0xFF1C1C22)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        GestureDetector(onTap: widget.onTap, child: Container(height: 24, padding: const EdgeInsets.symmetric(horizontal: 6), child: Row(children: [
          GestureDetector(onTap: () => setState(() => _open = !_open), child: Icon(_open ? Icons.keyboard_arrow_up : Icons.keyboard_arrow_down, size: 14, color: const Color(0xFF8A8AA0))),
          const SizedBox(width: 4),
          Text('行${widget.i+1}', style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w600, color: Color(0xFF8A8AA0))),
          const SizedBox(width: 4),
          Container(padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 1), decoration: BoxDecoration(color: const Color(0xFF2A2A34), borderRadius: BorderRadius.circular(3)), child: Text(_t(l.type), style: const TextStyle(fontSize: 7, color: Color(0xFF8A8AA0)))),
          const Spacer(),
          GestureDetector(onTap: () => widget.onCh(l.copyWith(visible: !l.visible)), child: Icon(l.visible ? Icons.visibility : Icons.visibility_off, size: 11, color: l.visible ? const Color(0xFF6A6A7A) : const Color(0xFF8B4B4B))),
          const SizedBox(width: 2),
          GestureDetector(onTap: widget.onUp, child: const Icon(Icons.keyboard_arrow_up, size: 12, color: Color(0xFF6A6A7A))),
          GestureDetector(onTap: widget.onDn, child: const Icon(Icons.keyboard_arrow_down, size: 12, color: Color(0xFF6A6A7A))),
          const SizedBox(width: 2),
          GestureDetector(onTap: widget.onDel, child: const Icon(Icons.close, size: 11, color: Color(0xFF8B4B4B))),
        ]))),
        if (_open) Padding(padding: const EdgeInsets.fromLTRB(6, 0, 6, 6), child: Column(children: [
          const SizedBox(height: 4),
          TextField(controller: _c, style: const TextStyle(fontSize: 11, color: Color(0xFFE0DED8)), maxLines: 2, decoration: const InputDecoration(hintText: '内容', hintStyle: TextStyle(fontSize: 9, color: Color(0xFF4A4A5A)), contentPadding: EdgeInsets.symmetric(horizontal: 6, vertical: 4), filled: true, fillColor: Color(0xFF12121A), border: OutlineInputBorder(borderRadius: BorderRadius.all(Radius.circular(4)), borderSide: BorderSide(color: Color(0xFF2A2A34))), isDense: true), onChanged: (v) { _committed = false; widget.onCh(l.copyWith(content: v)); }, onSubmitted: (_) => _committed = true, onTapOutside: (_) => _committed = true),
          const SizedBox(height: 4),
          Row(children: [
            _f('B', l.bold, () => _a(l.copyWith(bold: !l.bold))), _f('I', l.italic, () => _a(l.copyWith(italic: !l.italic))), _f('U', l.underline, () => _a(l.copyWith(underline: !l.underline))), _f('S', l.strikethrough, () => _a(l.copyWith(strikethrough: !l.strikethrough))), _f('O', l.obfuscated, () => _a(l.copyWith(obfuscated: !l.obfuscated))),
          ]),
          const SizedBox(height: 4),
          Row(children: [
            Expanded(child: Spin(label: '大小', val: l.size, min: 0.1, max: 512, step: 0.5, cb: (v) => _an(l, (nl) => nl.copyWith(size: v)))),
            const SizedBox(width: 2), Expanded(child: Spin(label: 'X', val: l.offsetX, min: -4096, max: 4096, step: 0.01, cb: (v) => _an(l, (nl) => nl.copyWith(offsetX: v)))),
            const SizedBox(width: 2), Expanded(child: Spin(label: 'Y', val: l.offsetY, min: -4096, max: 4096, step: 0.01, cb: (v) => _an(l, (nl) => nl.copyWith(offsetY: v)))),
          ]),
          const SizedBox(height: 4),
          Row(children: [
            Expanded(child: Spin(label: 'SX', val: l.scaleX, min: 0, max: 10, step: 0.1, cb: (v) => _an(l, (nl) => nl.copyWith(scaleX: v)))),
            const SizedBox(width: 2), Expanded(child: Spin(label: 'SY', val: l.scaleY, min: 0, max: 10, step: 0.1, cb: (v) => _an(l, (nl) => nl.copyWith(scaleY: v)))),
            const SizedBox(width: 2), Expanded(child: Spin(label: 'R', val: l.rotationZ, min: -180, max: 180, step: 5, cb: (v) => _an(l, (nl) => nl.copyWith(rotationZ: v)))),
          ]),
          const SizedBox(height: 4),
          Row(children: [
            _clr(l.color, (c) => _a(l.copyWith(color: c))),
            const SizedBox(width: 4),
            _out(l.outlineColor, (c) => _a(l.copyWith(outlineColor: c))),
            const Spacer(),
            _sm('L', l.alignH == AlignH.left, () => _a(l.copyWith(alignH: AlignH.left))),
            _sm('C', l.alignH == AlignH.center, () => _a(l.copyWith(alignH: AlignH.center))),
            _sm('R', l.alignH == AlignH.right, () => _a(l.copyWith(alignH: AlignH.right))),
            const SizedBox(width: 4),
            _sm('T', l.alignV == AlignV.top, () => _a(l.copyWith(alignV: AlignV.top))),
            _sm('M', l.alignV == AlignV.center, () => _a(l.copyWith(alignV: AlignV.center))),
            _sm('B', l.alignV == AlignV.bottom, () => _a(l.copyWith(alignV: AlignV.bottom))),
          ]),
          Row(children: [
            _chk('阴影', l.shadow, (v) => _a(l.copyWith(shadow: v))),
            const SizedBox(width: 6), _chk('绝对', l.absoluteMode, (v) => _a(l.copyWith(absoluteMode: v))),
            const Spacer(), GestureDetector(onTap: widget.onDup, child: const Text('复制', style: TextStyle(fontSize: 9, color: Color(0xFF6A6A7A)))),
          ]),
          if (widget.sc > 1 && widget.sel) Padding(padding: const EdgeInsets.only(top: 3), child: Text('${widget.sc} 行选中', style: const TextStyle(fontSize: 8, color: Color(0xFFB3C5FF), fontStyle: FontStyle.italic))),
        ])),
      ]),
    );
  }

  Widget _f(String t, bool a, VoidCallback cb) => GestureDetector(onTap: cb, child: Container(width: 22, height: 22, decoration: BoxDecoration(borderRadius: BorderRadius.circular(3), border: Border.all(color: a ? const Color(0xFFB3C5FF) : const Color(0xFF2A2A34)), color: a ? const Color(0xFFB3C5FF).withAlpha(16) : null), alignment: Alignment.center, child: Text(t, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: a ? const Color(0xFFB3C5FF) : const Color(0xFF6A6A7A)))));
  Widget _sm(String t, bool a, VoidCallback cb) => GestureDetector(onTap: cb, child: Container(width: 20, height: 18, decoration: BoxDecoration(borderRadius: BorderRadius.circular(3), border: Border.all(color: a ? const Color(0xFFB3C5FF) : const Color(0xFF2A2A34)), color: a ? const Color(0xFFB3C5FF).withAlpha(16) : null), alignment: Alignment.center, child: Text(t, style: TextStyle(fontSize: 8, fontWeight: FontWeight.w700, color: a ? const Color(0xFFB3C5FF) : const Color(0xFF6A6A7A)))));
  Widget _chk(String t, bool v, ValueChanged<bool> cb) => GestureDetector(onTap: () => cb(!v), child: Row(mainAxisSize: MainAxisSize.min, children: [Container(width: 12, height: 12, decoration: BoxDecoration(borderRadius: BorderRadius.circular(3), border: Border.all(color: v ? const Color(0xFFB3C5FF) : const Color(0xFF2A2A34)), color: v ? const Color(0xFFB3C5FF).withAlpha(30) : null), child: v ? const Icon(Icons.check, size: 8, color: Color(0xFFB3C5FF)) : null), const SizedBox(width: 3), Text(t, style: const TextStyle(fontSize: 9, color: Color(0xFF9A9A9A)))]));

  Widget _clr(int c, ValueChanged<int> cb) => GestureDetector(onTap: () { final p = [0xFF000000,0xFF0000AA,0xFF00AA00,0xFF00AAAA,0xFFAA0000,0xFFAA00AA,0xFFFFAA00,0xFFAAAAAA,0xFF555555,0xFF5555FF,0xFF55FF55,0xFF55FFFF,0xFFFF5555,0xFFFF55FF,0xFFFFFF55,0xFFFFFFFF]; showDialog(context: context, builder: (_) => AlertDialog(backgroundColor: const Color(0xFF1C1C22), title: const Text('选择颜色', style: TextStyle(fontSize: 13, color: Color(0xFFE4E2E0))), content: Wrap(spacing: 4, runSpacing: 4, children: p.map((x) => GestureDetector(onTap: () { cb(x); Navigator.pop(context); }, child: Container(width: 30, height: 30, decoration: BoxDecoration(borderRadius: BorderRadius.circular(4), color: Color(x), border: Border.all(color: x==c ? const Color(0xFFB3C5FF) : const Color(0xFF2A2A34), width: x==c ? 2 : 1))))).toList()))); }, child: Container(height: 22, padding: const EdgeInsets.symmetric(horizontal: 4), decoration: BoxDecoration(borderRadius: BorderRadius.circular(4), border: Border.all(color: const Color(0xFF2A2A34)), color: const Color(0xFF1C1C22)), child: Row(mainAxisSize: MainAxisSize.min, children: [Container(width: 10, height: 10, decoration: BoxDecoration(borderRadius: BorderRadius.circular(2), color: Color(c))), const SizedBox(width: 4), Text('颜色', style: const TextStyle(fontSize: 8, color: Color(0xFF8A8AA0)))])));
  Widget _out(String cur, ValueChanged<String> cb) => PopupMenuButton<String>(offset: const Offset(0, 22), onSelected: cb, child: Container(height: 22, padding: const EdgeInsets.symmetric(horizontal: 4), decoration: BoxDecoration(borderRadius: BorderRadius.circular(4), border: Border.all(color: const Color(0xFF2A2A34)), color: const Color(0xFF1C1C22)), child: Row(mainAxisSize: MainAxisSize.min, children: [Text(cur, style: const TextStyle(fontSize: 8, color: Color(0xFFC0BEB8))), const Icon(Icons.arrow_drop_down, size: 10, color: Color(0xFF6A6A7A))])), itemBuilder: (_) => ['none','auto','#000000','#FFFFFF'].map((v) => PopupMenuItem(value: v, child: Text(v, style: const TextStyle(fontSize: 11, color: Color(0xFFC0BEB8))))).toList());
  String _t(LineType t) { switch (t) { case LineType.text: return 'text'; case LineType.json: return 'json'; case LineType.pattern: return 'pattern'; case LineType.nbt: return 'nbt'; case LineType.rect: return 'rect'; case LineType.texture: return 'texture'; } }
}

// ═══════════════════ SPIN (StatefulWidget) ═══════════════════
class Spin extends StatefulWidget {
  final String label; final double val, min, max, step; final ValueChanged<double> cb;
  const Spin({super.key, required this.label, required this.val, required this.min, required this.max, required this.step, required this.cb});
  @override State<Spin> createState() => _SpinState();
}

class _SpinState extends State<Spin> {
  late TextEditingController _c = TextEditingController(text: _f(widget.val));
  @override void didUpdateWidget(Spin o) { super.didUpdateWidget(o); if (o.val != widget.val && widget.val != double.tryParse(_c.text)) _c.text = _f(widget.val); }
  @override void dispose() { _c.dispose(); super.dispose(); }
  String _f(double v) { if (v == v.roundToDouble() && v.abs() < 1000) return v.toStringAsFixed(0); if (v.abs() < 10) return v.toStringAsFixed(2); return v.toStringAsFixed(1); }
  @override Widget build(BuildContext _) => SizedBox(height: 24, child: TextField(controller: _c, style: const TextStyle(fontSize: 10, color: Color(0xFFE0DED8)), textAlign: TextAlign.center, decoration: InputDecoration(labelText: widget.label, labelStyle: const TextStyle(fontSize: 7, color: Color(0xFF5A5A6A)), border: const OutlineInputBorder(borderSide: BorderSide(color: Color(0xFF2A2A34))), contentPadding: const EdgeInsets.symmetric(horizontal: 2, vertical: 0), isDense: true, filled: true, fillColor: const Color(0xFF12121A)), keyboardType: const TextInputType.numberWithOptions(decimal: true), onSubmitted: (v) { final n = double.tryParse(v); if (n != null) widget.cb(n.clamp(widget.min, widget.max)); }));
}
