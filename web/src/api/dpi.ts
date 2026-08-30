import { api } from './client';
import type {
  AnalyzeParams,
  ReportDetail,
  ReportListItem,
  RuleItem,
} from '../types';

/** 健康检查 */
export async function health(): Promise<{ status: string; service: string }> {
  const { data } = await api.get('/api/health');
  return data;
}

/** 上传 PCAP 并分析，可选一次性拦截规则 */
export async function analyzePcap(file: File, params: AnalyzeParams = {}): Promise<ReportDetail> {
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
  const { data } = await api.get('/api/dpi/reports', { params: { limit, offset } });
  return data;
}

/** 报告详情 */
export async function getReport(id: number): Promise<ReportDetail> {
  const { data } = await api.get(`/api/dpi/reports/${id}`);
  return data;
}

/** 删除报告 */
export async function deleteReport(id: number): Promise<void> {
  await api.delete(`/api/dpi/reports/${id}`);
}

/** 获取全部规则（带 id） */
export async function getRules(): Promise<RuleItem[]> {
  const { data } = await api.get('/api/dpi/rules');
  return data;
}

/** 添加规则 */
export async function addRule(type: RuleItem['ruleType'], value: string) {
  const path = type.toLowerCase(); // ip / app / domain
  const { data } = await api.post(`/api/dpi/rules/${path}`, { value });
  return data;
}

/** 删除单条规则 */
export async function deleteRule(id: number): Promise<void> {
  await api.delete(`/api/dpi/rules/${id}`);
}

/** 清空全部规则 */
export async function clearRules(): Promise<void> {
  await api.delete('/api/dpi/rules');
}
