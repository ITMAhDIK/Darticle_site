export type PrimaryTab = 'home' | 'explore' | 'my_world' | 'network' | 'topics' | 'profile';

export interface RouteState {
  tab: PrimaryTab;
  entityId: string | null;
  topicId: string | null;
  publicUsername: string | null;
  isAdmin: boolean;
  autostart: boolean;
}

const TAB_PATH_MAP: Record<PrimaryTab, string> = {
  home: '/home',
  explore: '/explore',
  my_world: '/my-world',
  network: '/network',
  topics: '/topics',
  profile: '/profile',
};

export function normalizeBasePath(baseUrl = '/'): string {
  const clean = baseUrl.trim().replace(/\/+$/, '');
  if (!clean || clean === '/') return '';
  return clean.startsWith('/') ? clean : `/${clean}`;
}

function stripBasePath(pathname: string, baseUrl = '/'): string {
  const base = normalizeBasePath(baseUrl);
  let p = pathname || '/';
  if (base && (p === base || p.startsWith(`${base}/`))) {
    p = p.slice(base.length) || '/';
  }
  if (!p.startsWith('/')) p = `/${p}`;
  return p.length > 1 ? p.replace(/\/+$/, '') : p;
}

export function parseRouteFromLocation(
  pathname: string,
  search = '',
  hash = '',
  baseUrl = '/',
  spaPath = ''
): RouteState {
  const baseState: RouteState = {
    tab: 'home',
    entityId: null,
    topicId: null,
    publicUsername: null,
    isAdmin: false,
    autostart: false,
  };

  let rawPath = pathname || '/';
  let rawSearch = search || '';
  let rawHash = hash || '';

  if (spaPath) {
    const qIdx = spaPath.indexOf('?');
    const hIdx = spaPath.indexOf('#');
    if (qIdx >= 0) {
      rawPath = spaPath.slice(0, qIdx);
      const rest = spaPath.slice(qIdx);
      const hashInRest = rest.indexOf('#');
      if (hashInRest >= 0) {
        rawSearch = rest.slice(0, hashInRest);
        rawHash = rest.slice(hashInRest);
      } else {
        rawSearch = rest;
      }
    } else if (hIdx >= 0) {
      rawPath = spaPath.slice(0, hIdx);
      rawHash = spaPath.slice(hIdx);
    } else {
      rawPath = spaPath;
    }
  }

  const params = new URLSearchParams(rawSearch.startsWith('?') ? rawSearch.slice(1) : rawSearch);
  if (params.get('view') === 'admin' || rawHash === '#admin') {
    return { ...baseState, isAdmin: true };
  }

  const autostart = params.get('autostart') === '1';
  const relPath = stripBasePath(rawPath, baseUrl);

  const atMatch = relPath.match(/^\/@([A-Za-z0-9_.-]{3,30})$/);
  if (atMatch?.[1]) {
    return { ...baseState, publicUsername: decodeURIComponent(atMatch[1]), autostart };
  }
  const qUser = params.get('u');
  if (qUser) {
    return { ...baseState, publicUsername: qUser, autostart };
  }

  const entityMatch = relPath.match(/^\/entity\/([^/]+)$/);
  if (entityMatch?.[1]) {
    return { ...baseState, entityId: decodeURIComponent(entityMatch[1]), autostart };
  }
  const qEntity = params.get('entity');
  if (qEntity) {
    return { ...baseState, entityId: qEntity, autostart };
  }

  const topicMatch = relPath.match(/^\/topics\/([^/]+)$/);
  if (topicMatch?.[1]) {
    return { ...baseState, tab: 'topics', topicId: decodeURIComponent(topicMatch[1]), autostart };
  }
  const qTopic = params.get('topic');
  if (qTopic) {
    return { ...baseState, tab: 'topics', topicId: qTopic, autostart };
  }

  if (relPath === '/explore') return { ...baseState, tab: 'explore', autostart };
  if (relPath === '/my-world') return { ...baseState, tab: 'my_world', autostart };
  if (relPath === '/network') return { ...baseState, tab: 'network', autostart };
  if (relPath === '/topics') return { ...baseState, tab: 'topics', autostart };
  if (relPath === '/profile') return { ...baseState, tab: 'profile', autostart };
  if (relPath === '/home' || relPath === '/') {
    const qTab = params.get('tab') as PrimaryTab | null;
    if (qTab && qTab in TAB_PATH_MAP) {
      return { ...baseState, tab: qTab, autostart };
    }
    return { ...baseState, tab: autostart ? 'explore' : 'home', autostart };
  }

  const qTab = params.get('tab') as PrimaryTab | null;
  if (qTab && qTab in TAB_PATH_MAP) {
    return { ...baseState, tab: qTab, autostart };
  }

  return { ...baseState, tab: autostart ? 'explore' : 'home', autostart };
}

export function buildRouteUrl(state: Partial<RouteState>, baseUrl = '/'): string {
  const base = normalizeBasePath(baseUrl);
  if (state.isAdmin) {
    return `${base}/?view=admin`;
  }
  if (state.publicUsername) {
    return `${base}/@${encodeURIComponent(state.publicUsername)}`;
  }
  if (state.entityId) {
    return `${base}/entity/${encodeURIComponent(state.entityId)}`;
  }
  const tab = state.tab ?? 'home';
  if (tab === 'topics' && state.topicId) {
    return `${base}/topics/${encodeURIComponent(state.topicId)}`;
  }
  const tabPath = TAB_PATH_MAP[tab] ?? '/home';
  return `${base}${tabPath}`;
}
