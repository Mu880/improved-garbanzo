import { Injectable } from '@nestjs/common';

import { AppType, APP_KEYWORDS } from '../common/app-type';
import { BlockedFlowInfo, DpiReport, Flow, FiveTuple } from '../common/models';
import { extractHttpHost } from '../pcap/http-host';
import { parseEthernet, readPackets } from '../pcap/pcap-reader';
import { extractTlsSni } from '../pcap/tls-sni';
import { RuleSnapshot } from './rules-snapshot';

/**
 * DPI 分析引擎，对应 Python analyzer.py。
 *
 * 职责：
 *  1. 读取 PCAP 帧列表（由 pcap 模块完成）
 *  2. 按五元组聚合流，统计包数与字节数
 *  3. 提取 TLS SNI / HTTP Host，做应用分类
 *  4. 用规则快照判定是否拦截，产出报告
 */
@Injectable()
export class AnalyzerService {
  /**
   * 按主机名 + 目的端口分类应用，对应 analyzer.py 的 classify。
   */
  classify(hostname: string, dstPort: number): AppType {
    const host = (hostname || '').toLowerCase();
    const entries = Object.entries(APP_KEYWORDS) as [string, readonly string[]][];
    for (const [app, keywords] of entries) {
      if (keywords.some((k) => host.includes(k))) {
        return app as AppType;
      }
    }
    if (dstPort === 443) return AppType.HTTPS;
    if (dstPort === 80) return AppType.HTTP;
    if (dstPort === 53) return AppType.DNS;
    return AppType.UNKNOWN;
  }

  /**
   * 分析一段 PCAP 字节，对应 analyzer.py 的 analyze_pcap。
   * @param data      PCAP/PCAP-NG 原始字节
   * @param rules     规则快照（只读）
   * @param filename  原始文件名（用于报告归档展示）
   */
  analyzePcap(data: Buffer, rules: RuleSnapshot): DpiReport {
    const frames = readPackets(data);
    const flows = new Map<string, Flow>();
    const report: DpiReport = {
      totalPackets: frames.length,
      tcpPackets: 0,
      udpPackets: 0,
      totalBytes: 0,
      forwarded: 0,
      dropped: 0,
      appBreakdown: {},
      detectedSnis: [],
      blockedFlows: [],
      warnings: [],
    };

    for (const frame of frames) {
      const pkt = parseEthernet(frame);
      if (!pkt) continue;
      report.totalBytes += frame.length;
      if (pkt.isTcp) report.tcpPackets++;
      if (pkt.isUdp) report.udpPackets++;

      const tuple = new FiveTuple(pkt.srcIp, pkt.srcPort, pkt.dstIp, pkt.dstPort, pkt.protocol);
      let flow = flows.get(tuple.key);
      if (!flow) {
        flow = new Flow(tuple);
        flows.set(tuple.key, flow);
      }
      flow.addPacket(frame.length);

      // 仅在尚未提取到时尝试提取一次，避免重复解析
      if (!flow.sni && pkt.dstPort === 443) {
        flow.sni = extractTlsSni(pkt.payload);
      }
      if (!flow.httpHost && pkt.dstPort === 80) {
        flow.httpHost = extractHttpHost(pkt.payload);
      }

      const hostname = flow.sni || flow.httpHost;
      if (flow.appType === AppType.UNKNOWN) {
        flow.appType = this.classify(hostname, pkt.dstPort);
      }
      flow.blocked = flow.blocked || rules.isBlocked(pkt.srcIp, flow.appType, hostname);
      if (flow.blocked) report.dropped++;
      else report.forwarded++;
    }

    // 应用分布按包数展开计数，对应 Python Counter(...).most_common()
    const breakdown: Record<string, number> = {};
    for (const flow of flows.values()) {
      breakdown[flow.appType] = (breakdown[flow.appType] || 0) + flow.packetCount;
    }
    report.appBreakdown = breakdown;

    report.detectedSnis = Array.from(new Set([...flows.values()].map((f) => f.sni).filter(Boolean))).sort();

    for (const flow of flows.values()) {
      if (!flow.blocked) continue;
      const hostname = flow.sni || flow.httpHost;
      let reason: string;
      if (rules.blockedIps.has(flow.tuple.srcIp)) {
        reason = 'IP_BLOCKED';
      } else if (rules.blockedApps.has(flow.appType)) {
        reason = `APP_BLOCKED(${flow.appType})`;
      } else {
        reason = `DOMAIN_BLOCKED(${hostname})`;
      }
      const info: BlockedFlowInfo = {
        flow: flow.tuple.toString(),
        reason,
        packets: flow.packetCount,
      };
      report.blockedFlows.push(info);
    }

    if (frames.length === 0) {
      report.warnings.push('No packets found in PCAP file.');
    }
    return report;
  }
}
