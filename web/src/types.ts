/** 前端类型定义，与后端 DTO 对齐。 */

export type AppType =
  | 'UNKNOWN' | 'HTTP' | 'HTTPS' | 'DNS'
  | 'YOUTUBE' | 'GOOGLE' | 'FACEBOOK' | 'INSTAGRAM' | 'TWITTER'
  | 'TIKTOK' | 'NETFLIX' | 'AMAZON' | 'GITHUB' | 'TWITCH'
  | 'WHATSAPP' | 'TELEGRAM' | 'REDDIT' | 'LINKEDIN' | 'ZOOM' | 'DISCORD';

export const APP_TYPE_OPTIONS: AppType[] = [
  'YOUTUBE', 'GOOGLE', 'FACEBOOK', 'INSTAGRAM', 'TWITTER', 'TIKTOK',
  'NETFLIX', 'AMAZON', 'GITHUB', 'TWITCH', 'WHATSAPP', 'TELEGRAM',
  'REDDIT', 'LINKEDIN', 'ZOOM', 'DISCORD', 'HTTP', 'HTTPS', 'DNS',
];

export interface BlockedFlowInfo {
  flow: string;
  reason: string;
  packets: number;
}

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

export type RuleType = 'IP' | 'APP' | 'DOMAIN';

export interface RuleItem {
  id: number;
  ruleType: RuleType;
  value: string;
  createdAt: string;
}

export interface RulesView {
  blockedIps: string[];
  blockedApps: AppType[];
  blockedDomains: string[];
}

export interface ReportListItem {
  id: number;
  filename: string;
  totalPackets: number;
  dropped: number;
  forwarded: number;
  totalBytes: number;
  createdAt: string;
}

export interface ReportDetail {
  id: number;
  filename: string;
  createdAt: string;
  report: DpiReport;
}

export interface AnalyzeParams {
  apps?: AppType[];
  ips?: string[];
  domains?: string[];
}
