/**
 * 从 TLS ClientHello 载荷中裸解析 Server Name Indication (SNI)。
 *
 * 对应 Python parser.py 的 extract_tls_sni：不依赖任何 SSL 库，
 * 直接按 TLS 握手字节布局定位 ServerName 扩展并取出域名。
 *
 * TLS Record:  type(1)=22  version(2)  length(2) | handshake...
 * Handshake:   type(1)=1(ClientHello) length(3) version(2) random(32)
 *              session_id_len(1) session_id(...)
 *              cipher_suites_len(2) cipher_suites(...)
 *              compression_len(1) compression(...)
 *              extensions_len(2) extensions(...)
 * Extension:   type(2) length(2) value...   type=0x0000 即 ServerName
 * ServerName:  list_len(2) name_type(1)=0 host_name_len(2) host_name...
 */
export function extractTlsSni(payload: Buffer): string {
  try {
    // 5 字节 record header：type(1)=22 version(2) length(2)
    if (payload.length < 43 || payload[0] !== 22) return '';
    const recordLen = payload.readUInt16BE(3);
    const body = payload.subarray(5, 5 + recordLen);
    if (body.length < 42 || body[0] !== 1) return ''; // 必须是 ClientHello

    // 跳过 handshake type(1)+length(3)+version(2)+random(32)
    let pos = 4 + 2 + 32;
    // session id
    const sessionLen = body[pos];
    pos += 1 + sessionLen;
    // cipher suites
    const cipherLen = body.readUInt16BE(pos);
    pos += 2 + cipherLen;
    // compression methods
    const compLen = body[pos];
    pos += 1 + compLen;
    // extensions
    const extLen = body.readUInt16BE(pos);
    pos += 2;
    const end = Math.min(pos + extLen, body.length);

    while (pos + 4 <= end) {
      const extType = body.readUInt16BE(pos);
      const length = body.readUInt16BE(pos + 2);
      pos += 4;
      const ext = body.subarray(pos, pos + length);
      pos += length;
      // ServerName 扩展 type=0x0000
      if (extType !== 0 || ext.length < 5) continue;
      const nameLen = ext.readUInt16BE(3);
      return ext.subarray(5, 5 + nameLen).toString('utf8');
    }
  } catch {
    // 越界或格式异常，视为无 SNI
  }
  return '';
}
