let memoryUserToken: string | null = null;
let memoryAdminToken: string | null = null;

export function setMemoryUserToken(token: string | null) {
  memoryUserToken = token;
}

export function setMemoryAdminToken(token: string | null) {
  memoryAdminToken = token;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'DarticleApp',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (memoryUserToken && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${memoryUserToken}`;
  }
  if (memoryAdminToken && !headers['x-admin-token']) {
    headers['x-admin-token'] = memoryAdminToken;
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `خطای ارتباط با سرور (${res.status})`);
  }
  return data as T;
}
