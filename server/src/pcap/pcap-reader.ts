/**
 * 手写 PCAP / PCAP-NG 文件读取与以太网协议栈解析。
 *
 * 对应原 Python 项目的 parser.py，但不依赖任何第三方抓包库（如 dpkt / pcap / tshark），
 * 全部使用 Node.js Buffer 按字节解析，体现对二进制协议栈的底层理解。
 *
 * 支持范围：
 *  - 经典 PCAP（libpcap magic 0xa1b2c3d4 / 0xa1b23c4d 纳秒）小端与大端
 *  - PCAP-NG（Section Header Block 0x0a0d0d0a）：解析 IDB / EPB / SPB
 *  - Ethernet II（含 802.1Q VLAN tag 跳过）
 *  - IPv4 / IPv6 -> TCP / UDP -> 载荷
 */

export interface ParsedPacket {
  srcIp: string;
  dstIp: string;
  protocol: 'TCP' | 'UDP';
  srcPort: number;
  dstPort: number;
  payload: Buffer;
  readonly isTcp: boolean;
  readonly isUdp: boolean;
}

// ---- PCAP 经典格式常量 ----
const PCAP_MAGIC_US = 0xa1b2c3d4; // 微秒精度
const PCAP_MAGIC_NS = 0xa1b23c4d; // 纳秒精度
const PCAP_GLOBAL_HEADER_LEN = 24;
const PCAP_RECORD_HEADER_LEN = 16;
const PCAPNG_SHB_TYPE = 0x0a0d0d0a; // Section Header Block

// ---- 链路层 ----
const LINKTYPE_ETHERNET = 1;
const ETHERTYPE_IPV4 = 0x0800;
const ETHERTYPE_IPV6 = 0x86dd;
const ETHERTYPE_VLAN = 0x8100;

// ---- IP 协议号 ----
const IPPROTO_TCP = 6;
const IPPROTO_UDP = 17;

function ipv4Text(buf: Buffer, offset = 0): string {
  return `${buf[offset]}.${buf[offset + 1]}.${buf[offset + 2]}.${buf[offset + 3]}`;
}

/**
 * 将 16 字节 IPv6 地址格式化为可读文本，并对最长的一段连续 0 做压缩 (::)。
 */
function ipv6Text(buf: Buffer, offset = 0): string {
  const groups: number[] = [];
  for (let i = 0; i < 8; i++) {
    groups.push(buf.readUInt16BE(offset + i * 2));
  }
  // 寻找最长连续 0 段以做 :: 压缩
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let curLen = 0;
  for (let i = 0; i < 8; i++) {
    if (groups[i] === 0) {
      if (curStart === -1) curStart = i;
      curLen++;
      if (curLen > bestLen) {
        bestLen = curLen;
        bestStart = curStart;
      }
    } else {
      curStart = -1;
      curLen = 0;
    }
  }
  const parts: string[] = [];
  for (let i = 0; i < 8; ) {
    if (i === bestStart && bestLen >= 2) {
      parts.push('');
      i += bestLen;
      if (i >= 8) {
        parts.push('');
      }
    } else {
      parts.push(groups[i].toString(16));
      i++;
    }
  }
  let text = parts.join(':');
  if (bestLen >= 2 && bestStart === 0) text = ':' + text;
  return text;
}

function makeParsedPacket(
  srcIp: string,
  dstIp: string,
  protocol: 'TCP' | 'UDP',
  srcPort: number,
  dstPort: number,
  payload: Buffer,
): ParsedPacket {
  return {
    srcIp,
    dstIp,
    protocol,
    srcPort,
    dstPort,
    payload,
    get isTcp() {
      return this.protocol === 'TCP';
    },
    get isUdp() {
      return this.protocol === 'UDP';
    },
  };
}

/**
 * 从单个以太网帧中解析出传输层五元组与载荷。
 * 对应 Python 的 parse_ethernet。
 */
export function parseEthernet(frame: Buffer, linkType = LINKTYPE_ETHERNET): ParsedPacket | null {
  try {
    // 非 Ethernet 链路层类型暂不处理
    if (linkType !== LINKTYPE_ETHERNET) return null;
    if (frame.length < 14) return null;

    let offset = 12; // 跳过 dstMAC(6) + srcMAC(6)
    let ethertype = frame.readUInt16BE(offset);
    offset += 2;
    // 跳过 802.1Q VLAN tag（可能多层嵌套）
    while (ethertype === ETHERTYPE_VLAN && offset + 4 <= frame.length) {
      ethertype = frame.readUInt16BE(offset + 2);
      offset += 4;
    }

    if (ethertype === ETHERTYPE_IPV4) {
      return parseIPv4(frame, offset);
    }
    if (ethertype === ETHERTYPE_IPV6) {
      return parseIPv6(frame, offset);
    }
    return null;
  } catch {
    // 任何越界/格式异常都视为不可解析，跳过该包
    return null;
  }
}

function parseIPv4(frame: Buffer, offset: number): ParsedPacket | null {
  if (frame.length < offset + 20) return null;
  const versionIhl = frame[offset];
  const ihl = (versionIhl & 0x0f) * 4; // IP 头长度
  if (ihl < 20 || frame.length < offset + ihl) return null;
  const protocol = frame[offset + 9];
  const srcIp = ipv4Text(frame, offset + 12);
  const dstIp = ipv4Text(frame, offset + 16);
  const totalLength = frame.readUInt16BE(offset + 2);
  let payloadEnd = offset + totalLength;
  if (totalLength === 0 || payloadEnd > frame.length) payloadEnd = frame.length;
  const transportStart = offset + ihl;
  return parseTransport(frame, transportStart, payloadEnd, protocol, srcIp, dstIp);
}

function parseIPv6(frame: Buffer, offset: number): ParsedPacket | null {
  if (frame.length < offset + 40) return null;
  const nextHeader = frame[offset + 6];
  const srcIp = ipv6Text(frame, offset + 8);
  const dstIp = ipv6Text(frame, offset + 24);
  // 简化：不展开扩展头链，直接按 nextHeader 解析传输层
  const transportStart = offset + 40;
  return parseTransport(frame, transportStart, frame.length, nextHeader, srcIp, dstIp);
}

function parseTransport(
  frame: Buffer,
  start: number,
  end: number,
  protocol: number,
  srcIp: string,
  dstIp: string,
): ParsedPacket | null {
  if (protocol === IPPROTO_TCP) {
    if (frame.length < start + 20) return null;
    const srcPort = frame.readUInt16BE(start);
    const dstPort = frame.readUInt16BE(start + 2);
    const dataOffset = (frame[start + 12] >> 4) * 4; // TCP 头长
    const payloadStart = start + dataOffset;
    const payload = frame.subarray(payloadStart, end);
    return makeParsedPacket(srcIp, dstIp, 'TCP', srcPort, dstPort, payload);
  }
  if (protocol === IPPROTO_UDP) {
    if (frame.length < start + 8) return null;
    const srcPort = frame.readUInt16BE(start);
    const dstPort = frame.readUInt16BE(start + 2);
    const length = frame.readUInt16BE(start + 4);
    let payloadEnd = start + length;
    if (length < 8 || payloadEnd > end) payloadEnd = end;
    const payload = frame.subarray(start + 8, payloadEnd);
    return makeParsedPacket(srcIp, dstIp, 'UDP', srcPort, dstPort, payload);
  }
  return null;
}

/**
 * 读取整个 PCAP / PCAP-NG 文件，返回所有以太网帧的原始字节数组。
 * 对应 Python 的 read_packets。
 */
export function readPackets(data: Buffer): Buffer[] {
  if (data.length < 4) return [];
  const magic = data.readUInt32BE(0);
  if (magic === PCAPNG_SHB_TYPE) {
    return readPcapNg(data);
  }
  return readClassicPcap(data, magic);
}

function readClassicPcap(data: Buffer, magic: number): Buffer[] {
  const packets: Buffer[] = [];
  if (data.length < PCAP_GLOBAL_HEADER_LEN) return packets;
  // magic 以大端读取后比较，判断是否需要字节序翻转
  const swap = magic === 0xd4c3b2a1 || magic === 0x4d3cb2a1;
  const readU32 = swap ? (b: Buffer, o: number) => b.readUInt32LE(o) : (b: Buffer, o: number) => b.readUInt32BE(o);
  const readU16 = swap ? (b: Buffer, o: number) => b.readUInt16LE(o) : (b: Buffer, o: number) => b.readUInt16BE(o);

  // linktype 在全局头偏移 20 处
  const linkType = readU32(data, 20);
  // 仅支持 Ethernet linktype
  if (linkType !== LINKTYPE_ETHERNET) return packets;

  let offset = PCAP_GLOBAL_HEADER_LEN;
  while (offset + PCAP_RECORD_HEADER_LEN <= data.length) {
    // ts_sec(4) ts_usec(4) incl_len(4) orig_len(4)
    const inclLen = readU32(data, offset + 8);
    offset += PCAP_RECORD_HEADER_LEN;
    if (inclLen === 0 || offset + inclLen > data.length) break;
    packets.push(data.subarray(offset, offset + inclLen));
    offset += inclLen;
  }
  return packets;
}

/**
 * 解析 PCAP-NG：解析 Section Header Block / Interface Description Block /
 * Enhanced Packet Block / Simple Packet Block，提取每个接口对应的 linktype
 * 与每个包的原始帧数据。
 */
function readPcapNg(data: Buffer): Buffer[] {
  const packets: Buffer[] = [];
  const interfaceLinkTypes: number[] = []; // 每个接口的 linktype
  let offset = 0;
  // PCAP-NG 块字节序由 Section Header Block 的 Byte-Order Magic 判定
  let swap = false;
  const readU32LE = (b: Buffer, o: number) => b.readUInt32LE(o);

  while (offset + 8 <= data.length) {
    const blockType = swap ? readU32LE(data, offset) : data.readUInt32BE(offset);
    const blockTotalLength = swap ? readU32LE(data, offset + 4) : data.readUInt32BE(offset + 4);
    if (blockTotalLength < 12 || offset + blockTotalLength > data.length) break;

    if (blockType === PCAPNG_SHB_TYPE) {
      // Section Header Block：偏移 8 处是 Byte-Order Magic 0x1a2b3c4d
      const bom = data.readUInt32BE(offset + 8);
      swap = bom === 0x4d3c2b1a; // 若读到翻转值说明文件是大端、本机小端需 swap
    } else if (blockType === 0x00000001) {
      // Interface Description Block：linktype 在 body 偏移 0
      const linkType = swap ? readU32LE(data, offset + 8) : data.readUInt32BE(offset + 8);
      interfaceLinkTypes.push(linkType === LINKTYPE_ETHERNET ? LINKTYPE_ETHERNET : -1);
    } else if (blockType === 0x00000006) {
      // Enhanced Packet Block：interface_id(4) ts_high(4) ts_low(4) captured(4) original(4) data...
      const interfaceId = swap ? readU32LE(data, offset + 8) : data.readUInt32BE(offset + 8);
      const capturedLen = swap ? readU32LE(data, offset + 20) : data.readUInt32BE(offset + 20);
      const dataStart = offset + 28;
      if (capturedLen > 0 && dataStart + capturedLen <= data.length) {
        // 仅收集 Ethernet 接口的包；其它链路层在 parseEthernet 中会被过滤
        const linkType = interfaceLinkTypes[interfaceId] ?? LINKTYPE_ETHERNET;
        if (linkType === LINKTYPE_ETHERNET) {
          packets.push(data.subarray(dataStart, dataStart + capturedLen));
        }
      }
    } else if (blockType === 0x00000003) {
      // Simple Packet Block：original_len(4) 后直接是数据
      const dataStart = offset + 12;
      const dataEnd = offset + blockTotalLength - 4; // 末尾 4 字节是重复的 block_total_length
      if (dataEnd > dataStart) {
        packets.push(data.subarray(dataStart, dataEnd));
      }
    }

    // 块对齐到 4 字节
    const next = offset + blockTotalLength;
    offset = next % 4 === 0 ? next : next + (4 - (next % 4));
  }
  return packets;
}
