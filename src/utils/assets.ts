export function resolveAssetUrl(assetPath: string): string {
  if (!assetPath) return '';
  if (/^(https?:|data:|blob:)/i.test(assetPath)) {
    return assetPath;
  }
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const cleanPath = assetPath.replace(/^\/+/, '');
  return base ? `${base}/${cleanPath}` : `/${cleanPath}`;
}
