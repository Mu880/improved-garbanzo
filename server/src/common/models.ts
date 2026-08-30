import { AppType } from './app-type';

/**
 * 五元组，对应 Python models.py 的 FiveTuple。
 * 用 class 是为了实现 toString（用于报告展示）与稳定的 Map key。
 */
export class FiveTuple {
  constructor(
    public readonly srcIp: string,
    public readonly srcPort: number,
    public readonly dstIp: string,
    public readonly dstPort: number,
    public readonly protocol: string,
  ) {}

  /** 用于流聚合的稳定 key（替代 Python dataclass 的 __hash__）。 */
  get key(): string {
    return `${this.srcIp}:${this.srcPort}->${this.dstIp}:${this.dstPort}[${this.protocol}]`;
  }

  toString(): string {
    return `${this.srcIp}:${this.srcPort} -> ${this.dstIp}:${this.dstPort} [${this.protocol}]`;
  }
}

/**
 * 流对象，对应 Python models.py 的 Flow（可变 dataclass）。
 */
export class Flow {
  packetCount = 0;
  byteCount = 0;
  sni = '';
  httpHost = '';
  appType: AppType = AppType.UNKNOWN;
  blocked = false;

  constructor(public readonly tuple: FiveTuple) {}

  addPacket(size: number): void {
    this.packetCount++;
    this.byteCount += size;
  }
}

/** 被拦截流信息，对应 Python models.py 的 BlockedFlowInfo。 */
export interface BlockedFlowInfo {
  flow: string;
  reason: string;
  packets: number;
}

/** DPI 分析报告，对应 Python models.py 的 DpiReport。 */
export interface DpiReport {
  totalPackets: number;
  tcpPackets: number;
  udpPackets: number;
  totalBytes: number;
  forwarded: number;
  dropped: number;
  appBreakdown: Record<string, number>;
  detectedSnis: string[];
  blockedFlows: BlockedFlowInfo[];
  warnings: string[];
}
