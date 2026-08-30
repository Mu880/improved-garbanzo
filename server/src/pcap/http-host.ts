/**
 * 从 HTTP 请求载荷中提取 Host 头。
 *
 * 对应 Python parser.py 的 extract_http_host：用 latin1 解码后逐行匹配
 * 以 "host:" 开头的行，避免依赖 HTTP 解析库。
 */
export function extractHttpHost(payload: Buffer): string {
  try {
    const text = payload.toString('latin1');
    for (const line of text.split('\r\n')) {
      const lower = line.toLowerCase();
      if (lower.startsWith('host:')) {
        return line.split(':', 2)[1].trim();
      }
    }
  } catch {
    // ignore
  }
  return '';
}
