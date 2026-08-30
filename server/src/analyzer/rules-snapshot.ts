import { AppType } from '../common/app-type';

/**
 * 规则快照：分析阶段只需要一个只读视图判断是否命中拦截，
 * 真正的持久化在 RulesService（MySQL）。对应 Python rules.RuleManager.is_blocked。
 */
export interface RuleSnapshot {
  blockedIps: Set<string>;
  blockedApps: Set<AppType>;
  blockedDomains: Set<string>;

  isBlocked(srcIp: string, app: AppType, hostname: string): boolean;
}

export function buildRuleSnapshot(
  blockedIps: string[],
  blockedApps: AppType[],
  blockedDomains: string[],
): RuleSnapshot {
  const ips = new Set(blockedIps.map((v) => v.trim()).filter(Boolean));
  const apps = new Set(blockedApps);
  const domains = new Set(blockedDomains.map((v) => v.toLowerCase().trim()).filter(Boolean));

  return {
    blockedIps: ips,
    blockedApps: apps,
    blockedDomains: domains,
    isBlocked(srcIp: string, app: AppType, hostname: string): boolean {
      const host = (hostname || '').toLowerCase();
      if (ips.has(srcIp)) return true;
      if (apps.has(app)) return true;
      for (const keyword of domains) {
        if (keyword && host.includes(keyword)) return true;
      }
      return false;
    },
  };
}
