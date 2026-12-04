import { ViewUpcastWriter } from 'ckeditor5';

/**
 * 把一段模版文本（Liquid 文本里的换行存成 `<br>` 字面量）交还 upcast 管线转换，
 * 变量、行内条件、行内循环都由各自插件的 text 转换器识别，从而支持行内互相嵌套。
 * 自建的 view 片段不在本次转换的 consumable 里，需先登记，否则各转换器会直接跳过。
 */
export const convertTemplateText = (editor, conversionApi, cursor, value) => {
  if (!value) {
    return { modelCursor: cursor, modelRange: null };
  }
  const writer = new ViewUpcastWriter(editor.data.viewDocument);
  const children = [];
  value.split(/<br\s*\/?>/i).forEach((part, index) => {
    if (index > 0) {
      children.push(writer.createElement('br'));
    }
    if (part) {
      children.push(writer.createText(part));
    }
  });
  const fragment = writer.createDocumentFragment(children);
  conversionApi.consumable.constructor.createFrom(fragment, conversionApi.consumable);
  return conversionApi.convertChildren(fragment, cursor);
};

/**
 * 同一段文本里条件与循环互相嵌套时，只处理不在另一类块内部的匹配；
 * 被包住的那层留给外层块的分支转换时再识别，否则外层会被切断。
 */
export const filterTopLevelMatches = (matches, otherMatches) =>
  matches.filter(match => !otherMatches.some(other => other.start <= match.start && match.end <= other.end));

export default convertTemplateText;
