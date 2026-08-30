/**
 * 应用类型枚举，对应 Python models.py 的 AppType(str, Enum)。
 * 值与原项目保持一致，便于前端直接消费。
 */
export enum AppType {
  UNKNOWN = 'UNKNOWN',
  HTTP = 'HTTP',
  HTTPS = 'HTTPS',
  DNS = 'DNS',
  YOUTUBE = 'YOUTUBE',
  GOOGLE = 'GOOGLE',
  FACEBOOK = 'FACEBOOK',
  INSTAGRAM = 'INSTAGRAM',
  TWITTER = 'TWITTER',
  TIKTOK = 'TIKTOK',
  NETFLIX = 'NETFLIX',
  AMAZON = 'AMAZON',
  GITHUB = 'GITHUB',
  TWITCH = 'TWITCH',
  WHATSAPP = 'WHATSAPP',
  TELEGRAM = 'TELEGRAM',
  REDDIT = 'REDDIT',
  LINKEDIN = 'LINKEDIN',
  ZOOM = 'ZOOM',
  DISCORD = 'DISCORD',
}

/**
 * 应用 -> 域名关键字映射，对应 analyzer.py 的 APP_KEYWORDS。
 * 命中任一关键字即归类为该应用。
 */
export const APP_KEYWORDS: Record<Exclude<AppType, AppType.UNKNOWN | AppType.HTTP | AppType.HTTPS | AppType.DNS>, readonly string[]> = {
  [AppType.YOUTUBE]: ['youtube', 'ytimg'],
  [AppType.GOOGLE]: ['google', 'gstatic'],
  [AppType.FACEBOOK]: ['facebook', 'fbcdn'],
  [AppType.INSTAGRAM]: ['instagram'],
  [AppType.TWITTER]: ['twitter', 'x.com'],
  [AppType.TIKTOK]: ['tiktok'],
  [AppType.NETFLIX]: ['netflix'],
  [AppType.AMAZON]: ['amazon'],
  [AppType.GITHUB]: ['github'],
  [AppType.TWITCH]: ['twitch'],
  [AppType.WHATSAPP]: ['whatsapp'],
  [AppType.TELEGRAM]: ['telegram'],
  [AppType.REDDIT]: ['reddit'],
  [AppType.LINKEDIN]: ['linkedin'],
  [AppType.ZOOM]: ['zoom'],
  [AppType.DISCORD]: ['discord'],
};

export const ALL_APP_TYPES: AppType[] = Object.values(AppType);

/**
 * 将字符串解析为 AppType，非法值抛错。对应 Python rules.add_app 的 AppType(v.upper())。
 */
export function parseAppType(value: string): AppType {
  const upper = value.toUpperCase();
  if ((Object.values(AppType) as string[]).includes(upper)) {
    return upper as AppType;
  }
  throw new Error(`Unknown app type: ${value}`);
}
