let memoryUserToken: string | null = null;
let memoryAdminToken: string | null = null;

export class StaticBackendUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StaticBackendUnavailableError';
  }
}

export function setMemoryUserToken(token: string | null) {
  memoryUserToken = token;
}

export function setMemoryAdminToken(token: string | null) {
  memoryAdminToken = token;
}

export function getApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';
  return configured.trim().replace(/\/+$/, '');
}

export function buildApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const base = getApiBaseUrl();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${cleanPath}` : cleanPath;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'DarticleApp',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (memoryUserToken && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${memoryUserToken}`;
  }
  if (memoryAdminToken && !headers['x-admin-token']) {
    headers['x-admin-token'] = memoryAdminToken;
  }

  const targetUrl = buildApiUrl(path);
  let res: Response;
  try {
    res = await fetch(targetUrl, {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new StaticBackendUnavailableError(
      'ارتباط با سرور پشتیبان دارتیکل برقرار نشد. لطفاً اتصال شبکه یا نشانی VITE_API_BASE_URL را بررسی کنید.'
    );
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/html') && targetUrl.includes('/api/')) {
    throw new StaticBackendUnavailableError(
      'این نسخه به‌صورت استاتیک (مانند GitHub Pages) میزبانی شده و به سرور API متصل نیست؛ برای بارگذاری داده‌ها نشانی سرور پشتیبان را در VITE_API_BASE_URL تنظیم کنید.'
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `خطای ارتباط با سرور (${res.status})`);
  }
  return data as T;
}
