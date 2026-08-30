import { api } from './client';
import * as demo from './demo-data';
import type {
  AnalyzeParams,
  ReportDetail,
  ReportListItem,
  RuleItem,
} from '../types';

/** 演示模式开关：VITE_DEMO=true 时走内置样本数据，不请求后端。 */
const isDemo = import.meta.env.VITE_DEMO === 'true';

/** 健康检查 */
export async function health(): Promise<{ status: string; service: string }> {
  if (isDemo) return demo.demoHealth();
  const { data } = await api.get('/api/health');
  return data;
}

/** 上传 PCAP 并分析，可选一次性拦截规则 */
export async function analyzePcap(file: File, params: AnalyzeParams = {}): Promise<ReportDetail> {
  if (isDemo) return demo.demoAnalyze(file, params);
  const form = new FormData();
  form.append('file', file);
  const query = new URLSearchParams();
  params.apps?.forEach((a) => query.append('blockApps', a));
  params.ips?.forEach((i) => query.append('blockIps', i));
  params.domains?.forEach((d) => query.append('blockDomains', d));
  const qs = query.toString();
  const { data } = await api.post<ReportDetail>(`/api/dpi/analyze${qs ? `?${qs}` : ''}`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

/** 历史报告列表 */
export async function listReports(limit = 20, offset = 0): Promise<{ total: number; items: ReportListItem[] }> {
  if (isDemo) return demo.demoListReports(limit, offset);
  const { data } = await api.get('/api/dpi/reports', { params: { limit, offset } });
  return data;
}

/** 报告详情 */
export async function getReport(id: number): Promise<ReportDetail> {
  if (isDemo) return demo.demoGetReport(id);
  const { data } = await api.get(`/api/dpi/reports/${id}`);
  return data;
}

/** 删除报告 */
export async function deleteReport(id: number): Promise<void> {
  if (isDemo) return demo.demoDeleteReport(id);
  await api.delete(`/api/dpi/reports/${id}`);
}

/** 获取全部规则（带 id） */
export async function getRules(): Promise<RuleItem[]> {
  if (isDemo) return demo.demoGetRules();
  const { data } = await api.get('/api/dpi/rules');
  return data;
}

/** 添加规则 */
export async function addRule(type: RuleItem['ruleType'], value: string) {
  if (isDemo) return demo.demoAddRule(type, value);
  const path = type.toLowerCase(); // ip / app / domain
  const { data } = await api.post(`/api/dpi/rules/${path}`, { value });
  return data;
}

/** 删除单条规则 */
export async function deleteRule(id: number): Promise<void> {
  if (isDemo) return demo.demoDeleteRule(id);
  await api.delete(`/api/dpi/rules/${id}`);
}

/** 清空全部规则 */
export async function clearRules(): Promise<void> {
  if (isDemo) return demo.demoClearRules();
  await api.delete('/api/dpi/rules');
}
