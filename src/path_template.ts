export const DEFAULT_PATH_TEMPLATE = 'ytdlp/{artist}/{title}';

const ALLOWED_PLACEHOLDERS = new Set(['title', 'artist', 'album', 'year', 'genre', 'playlist']);
const AUDIO_EXT_RE = /\.(mp3|m4a|aac|flac|wav|ogg|opus|webm|mp4|mkv|mov|m4v|3gp)$/i;

/**
 * 校验并规范化导入时填写的相对路径。
 * 支持固定路径（如 ytdlp/周深/江南），也支持路径模板占位符
 * {title}、{artist}、{album}、{year}、{genre}、{playlist}；不要求必须包含 {title}。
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

  template = template.replace(/\/+$/, '');
  if (!template) throw new Error('相对路径不能为空');
  return template;
}

/** 与插件下载队列原有逻辑一致：宿主不感知歌单名，需要预替换 {playlist}。 */
export function renderPlaylistPlaceholder(template: string, playlistName?: string): string {
  const name = String(playlistName || '').trim();
  if (name) return template.replace(/\{playlist\}/g, name);
  return template.replace(/\{playlist\}\/?/g, '');
}

/** 去掉用户可能输入的音视频扩展名，最终扩展名以实际下载文件为准。 */
export function stripAudioExtension(path: string): string {
  return String(path || '').replace(AUDIO_EXT_RE, '');
}

export interface RelativePathSongMeta {
  title?: string;
  artist?: string;
  album?: string;
  year?: number | string;
  genre?: string;
}

/** 将相对路径（固定路径或占位符模板）展开成可交给 songs.organize 的相对目标路径。 */
export function renderRelativePathTemplate(
  template: string,
  song: RelativePathSongMeta,
  playlistName?: string,
): string {
  let rendered = template;
  const playlist = String(playlistName || '').trim();
  if (playlist) rendered = rendered.replace(/\{playlist\}/g, playlist.replace(/\//g, '_'));
  else rendered = rendered.replace(/\{playlist\}\/?/g, '');

  const values: Record<string, string> = {
    title: String(song.title || 'Unknown'),
    artist: String(song.artist || 'Unknown Artist'),
    album: String(song.album || 'Unknown Album'),
    year: song.year ? String(song.year) : '',
    genre: String(song.genre || ''),
  };
  rendered = rendered.replace(/\{(title|artist|album|year|genre)\}/g, (_, key) =>
    String(values[key] || '').replace(/\//g, '_'));

  const parts = rendered.split('/').map(part => part.trim()).filter(part => part && part !== '.' && part !== '..');
  return parts.join('/') || 'Unknown';
}
