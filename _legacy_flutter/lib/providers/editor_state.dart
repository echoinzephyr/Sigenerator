import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/sign_board.dart';
import '../models/text_line_data.dart';

class SignBoardNotifier extends StateNotifier<SignBoard> {
  SignBoardNotifier() : super(const SignBoard(canvasMode: CanvasMode.minecraft, blocksWidth: 2, blocksHeight: 1, backgroundType: BackgroundType.woodPlanks, backgroundColor: 0xFFBC8F5F));

  final List<SignBoard> _past = [];
  final List<SignBoard> _future = [];
  static const _max = 50;

  void _push() { _past.add(state.clone()); if (_past.length > _max) _past.removeAt(0); _future.clear(); }
  bool get canUndo => _past.isNotEmpty;
  bool get canRedo => _future.isNotEmpty;
  void undo() { if (!canUndo) return; _future.add(state.clone()); state = _past.removeLast(); }
  void redo() { if (!canRedo) return; _past.add(state.clone()); state = _future.removeLast(); }

  void setName(String v) { _push(); state = state.copyWith(name: v); }
  void setTheme(String v) { _push(); state = state.copyWith(theme: v); }
  void setBackgroundType(BackgroundType v) { _push(); state = state.copyWith(backgroundType: v); }
  void setBackgroundColor(int v) { _push(); state = state.copyWith(backgroundColor: v); }
  void setPixelsPerBlock(int v) { _push(); final b = state; state = b.copyWith(pixelsPerBlock: v, width: b.blocksWidth * v, height: b.blocksHeight * v); }

  void setCanvasMode(CanvasMode v) {
    _push();
    if (v == CanvasMode.minecraft) { state = state.copyWith(canvasMode: v, width: state.blocksWidth * state.pixelsPerBlock, height: state.blocksHeight * state.pixelsPerBlock); }
    else { state = state.copyWith(canvasMode: v); }
  }

  // Expand/collapse blocks in any direction — like adding/removing Minecraft blocks
  void expandBlockLeft()  { _push(); _resizeBlocks(state.blocksWidth + 1, state.blocksHeight); }
  void expandBlockRight() { _push(); _resizeBlocks(state.blocksWidth + 1, state.blocksHeight); }
  void expandBlockUp()    { _push(); _resizeBlocks(state.blocksWidth, state.blocksHeight + 1); }
  void expandBlockDown()  { _push(); _resizeBlocks(state.blocksWidth, state.blocksHeight + 1); }
  void shrinkBlockLeft()  { if (state.blocksWidth > 1) { _push(); _resizeBlocks(state.blocksWidth - 1, state.blocksHeight); } }
  void shrinkBlockRight() { if (state.blocksWidth > 1) { _push(); _resizeBlocks(state.blocksWidth - 1, state.blocksHeight); } }
  void shrinkBlockUp()    { if (state.blocksHeight > 1) { _push(); _resizeBlocks(state.blocksWidth, state.blocksHeight - 1); } }
  void shrinkBlockDown()  { if (state.blocksHeight > 1) { _push(); _resizeBlocks(state.blocksWidth, state.blocksHeight - 1); } }

  void _resizeBlocks(int bw, int bh) { final ppb = state.pixelsPerBlock; state = state.copyWith(blocksWidth: bw.clamp(1, 16), blocksHeight: bh.clamp(1, 16), width: bw.clamp(1, 16) * ppb, height: bh.clamp(1, 16) * ppb); }

  void setPixelDimensions(int w, int h) { _push(); state = state.copyWith(width: w.clamp(64, 4096), height: h.clamp(64, 4096)); }
  void loadBoard(SignBoard b) { _push(); state = b; _past.clear(); _future.clear(); }

  static int _contrastColorFor(int bg) {
    final r = (bg >> 16) & 0xFF;
    final g = (bg >> 8) & 0xFF;
    final b = bg & 0xFF;
    final lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0;
    return lum > 0.55 ? 0xFF000000 : 0xFFFFFFFF;
  }

  void addLine([TextLineData? l]) { _push(); final line = l ?? TextLineData(color: _contrastColorFor(state.backgroundColor)); state = state.copyWith(lines: [...state.lines, line]); }
  void removeLine(int i) { if (i < 0 || i >= state.lines.length) return; _push(); final ll = [...state.lines]; ll.removeAt(i); state = state.copyWith(lines: ll); }
  void updateLine(int i, TextLineData l) { if (i < 0 || i >= state.lines.length) return; _push(); final ll = [...state.lines]; ll[i] = l; state = state.copyWith(lines: ll); }
  void pushHistoryForLineEdit(int i) { _push(); }
  void updateLineSilent(int i, TextLineData l) { if (i < 0 || i >= state.lines.length) return; final ll = [...state.lines]; ll[i] = l; state = state.copyWith(lines: ll); }
  void commitHistory() { _past.add(state.clone()); if (_past.length > _max) _past.removeAt(0); _future.clear(); }
  void moveLine(int o, int n) { if (o < 0 || o >= state.lines.length || n < 0 || n >= state.lines.length) return; _push(); final ll = [...state.lines]; final l = ll.removeAt(o); ll.insert(n, l); state = state.copyWith(lines: ll); }
  void duplicateLine(int i) { if (i < 0 || i >= state.lines.length) return; _push(); final ll = [...state.lines]; ll.insert(i + 1, ll[i]); state = state.copyWith(lines: ll); }
}

final editorStateProvider = StateNotifierProvider<SignBoardNotifier, SignBoard>((ref) => SignBoardNotifier());
final selectedLineIndexProvider = StateProvider<int?>((ref) => null);
final selectedLineIndicesProvider = StateProvider<List<int>>((ref) => []);
final selectedLineProvider = Provider<TextLineData?>((ref) {
  final b = ref.watch(editorStateProvider); final i = ref.watch(selectedLineIndexProvider);
  if (i == null || i >= b.lines.length) return null; return b.lines[i];
});
final canvasModeProvider = StateProvider<CanvasMode>((ref) => CanvasMode.minecraft);
final themeModeProvider = StateProvider<String>((ref) => 'minecraft');
final showGridProvider = StateProvider<bool>((ref) => true);
