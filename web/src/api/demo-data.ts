/**
 * 演示模式内置样本数据。
 * 当后端不可连接（VITE_DEMO=true）时，api/dpi.ts 的各函数返回这里的样本，
 * 让前端可独立部署展示完整界面与图表，无需后端与数据库。
 *
 * 规则增删在浏览器模块内存中临时生效（刷新后回到初始样本）。
 */
import type {
  AnalyzeParams,
  DpiReport,
  ReportDetail,
  ReportListItem,
  RuleItem,
  RuleType,
} from '../types';

/** 演示样本报告的 DPI 分析结果（结构对齐后端 ReportDetail.report）。 */
const sampleReport: DpiReport = {
  totalPackets: 1842,
  tcpPackets: 1604,
  udpPackets: 238,
  totalBytes: 2_468_930,
  forwarded: 1683,
  dropped: 159,
  appBreakdown: {
    YOUTUBE: 512,
    HTTPS: 412,
    DNS: 238,
    UNKNOWN: 180,
    GOOGLE: 184,
    TIKTOK: 142,
    GITHUB: 96,
    DISCORD: 78,
  },
  detectedSnis: [
    'www.youtube.com',
    'www.google.com',
    'api.tiktokv.com',
    'github.com',
    'discord.com',
    'dns.google',
  ],
  blockedFlows: [
    { flow: '142.250.80.46:443 -> 192.168.1.24:51324 (TCP)', reason: 'YOUTUBE', packets: 512 },
    { flow: '162.241.216.55:443 -> 192.168.1.24:51892 (TCP)', reason: 'DOMAIN:facebook', packets: 24 },
    { flow: '10.0.0.5:443 -> 192.168.1.24:52001 (TCP)', reason: 'IP:10.0.0.5', packets: 3 },
    { flow: '151.101.1.69:443 -> 192.168.1.24:52110 (TCP)', reason: 'TIKTOK', packets: 142 },
  ],
  warnings: [],
};

const SAMPLE_FILENAME = 'demo-capture.pcapng';
const SAMPLE_CREATED_AT = '2026-08-28 14:32:05';

/** 演示样本报告详情。 */
const sampleDetail: ReportDetail = {
  id: 1001,
  filename: SAMPLE_FILENAME,
  createdAt: SAMPLE_CREATED_AT,
  report: sampleReport,
};

/** 历史报告列表样本。 */
const sampleList: ReportListItem[] = [
  {
    id: 1001,
    filename: SAMPLE_FILENAME,
    totalPackets: sampleReport.totalPackets,
    dropped: sampleReport.dropped,
    forwarded: sampleReport.forwarded,
    totalBytes: sampleReport.totalBytes,
    createdAt: SAMPLE_CREATED_AT,
  },
];

/** 规则模块内存态（演示模式增删在此生效）。 */
let demoRules: RuleItem[] = [
  { id: 1, ruleType: 'APP', value: 'TIKTOK', createdAt: '2026-08-28 10:00:00' },
  { id: 2, ruleType: 'DOMAIN', value: 'facebook', createdAt: '2026-08-28 10:01:00' },
  { id: 3, ruleType: 'IP', value: '10.0.0.5', createdAt: '2026-08-28 10:02:00' },
];
let demoRuleSeq = 4;

const delay = <T>(v: T, ms = 250): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(v), ms));

/** 演示模式健康检查。 */
export function demoHealth(): Promise<{ status: string; service: string }> {
  return delay({ status: 'ok', service: 'demo' });
}

/** 演示模式上传分析：返回样本报告（忽略真实文件）。 */
export function demoAnalyze(_file: File, params: AnalyzeParams = {}): Promise<ReportDetail> {
  // 若一次性拦截了某些应用，把 dropped 相应调高，让交互更贴近真实。
  const apps = params.apps ?? [];
  const detail: ReportDetail = {
    ...sampleDetail,
    report: {
      ...sampleReport,
      dropped: sampleReport.dropped + apps.length * 40,
    },
  };
  return delay(detail);
}

/** 演示模式历史报告列表（带分页）。 */
export function demoListReports(
  limit = 20,
  offset = 0,
): Promise<{ total: number; items: ReportListItem[] }> {
  const items = sampleList.slice(offset, offset + limit);
  return delay({ total: sampleList.length, items });
}

/** 演示模式报告详情。 */
export function demoGetReport(id: number): Promise<ReportDetail> {
  const found = id === sampleDetail.id ? sampleDetail : undefined;
  if (!found) {
    return Promise.reject(new Error(`演示模式：报告 ${id} 不存在`));
  }
  return delay(found);
}

/** 演示模式删除报告（仅清除样本列表，刷新后恢复）。 */
export function demoDeleteReport(_id: number): Promise<void> {
  return delay(undefined);
}

/** 演示模式查询全部规则。 */
export function demoGetRules(): Promise<RuleItem[]> {
  return delay([...demoRules]);
}

/** 演示模式添加规则。 */
export function demoAddRule(type: RuleType, value: string): Promise<RuleItem> {
  const item: RuleItem = {
    id: demoRuleSeq++,
    ruleType: type,
    value,
    createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
  };
  demoRules = [...demoRules, item];
  return delay(item);
}

/** 演示模式删除单条规则。 */
export function demoDeleteRule(id: number): Promise<void> {
  demoRules = demoRules.filter((r) => r.id !== id);
  return delay(undefined);
}

/** 演示模式清空全部规则。 */
export function demoClearRules(): Promise<void> {
  demoRules = [];
  return delay(undefined);
}
