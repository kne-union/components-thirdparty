import { Plugin } from 'ckeditor5';
import { bindStickyContainingBlock } from './stickyContainingBlock';

/**
 * 吸顶工具栏的 fixed top 按视口计算。祖先若成为 fixed 包含块，需要把坐标换算回去。
 */
export default class StickyContainingBlockPlugin extends Plugin {
  static get pluginName() {
    return 'StickyContainingBlock';
  }

  init() {
    const editor = this.editor;

    editor.ui.once('ready', () => {
      bindStickyContainingBlock(editor.ui.view.stickyPanel, editor);
    });
  }
}
