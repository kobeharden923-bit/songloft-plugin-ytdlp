export const DEFAULT_PATH_TEMPLATE = 'ytdlp/{artist}/{title}';

const ALLOWED_PLACEHOLDERS = new Set(['title', 'artist', 'album', 'year', 'genre', 'playlist']);

/**
 * 规范化导入时填写的相对路径覆盖模板。
 * 支持与全局路径模板相同的占位符（额外支持插件预替换的 {playlist}）。
 * 如果只填了目录相对路径、未包含 {title}，自动补 /{title}，避免宿主因缺少占位符拒绝保存。
 */
export function normalizeRelativePathTemplate(value: string): string {
  let template = String(value || '').trim().replace(/\\/g, '/');
  if (!template) return '';
  if (template.startsWith('/')) throw new Error('相对路径不能以 / 开头');
  if (template.includes('..')) throw new Error("相对路径不允许包含 '..'");
  if (template.includes('//')) throw new Error("相对路径不允许包含连续 '/'");

  const withoutPlaceholders = template.replace(/\{[^{}]*\}/g, '');
  if (/[{}]/.test(withoutPlaceholders)) throw new Error('相对路径中的占位符花括号不匹配');

  for (const match of template.matchAll(/\{([^{}]*)\}/g)) {
    if (!ALLOWED_PLACEHOLDERS.has(match[1])) {
      throw new Error(`未知占位符 {${match[1]}}，支持: title, artist, album, year, genre, playlist`);
    }
  }

  if (!template.includes('{title}')) {
    template = `${template.replace(/\/+$/, '')}/{title}`;
  }
  return template;
}

/** 与插件下载队列原有逻辑一致：宿主不感知歌单名，需要预替换 {playlist}。 */
export function renderPlaylistPlaceholder(template: string, playlistName?: string): string {
  const name = String(playlistName || '').trim();
  if (name) return template.replace(/\{playlist\}/g, name);
  return template.replace(/\{playlist\}\/?/g, '');
}
