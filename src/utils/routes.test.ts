import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildRouteUrl, normalizeBasePath, parseRouteFromLocation } from './routes';

describe('Darticle History API Module Routing', () => {
  it('normalizes base paths accurately for root and GitHub Pages subpaths', () => {
    assert.equal(normalizeBasePath('/'), '');
    assert.equal(normalizeBasePath('/Darticle_site/'), '/Darticle_site');
    assert.equal(normalizeBasePath('Darticle_site'), '/Darticle_site');
  });

  it('parses module URLs, entity routes, topics, @username, and admin routes', () => {
    assert.equal(parseRouteFromLocation('/explore', '', '', '/').tab, 'explore');
    assert.equal(parseRouteFromLocation('/network', '', '', '/').tab, 'network');
    assert.equal(parseRouteFromLocation('/my-world', '', '', '/').tab, 'my_world');
    assert.equal(parseRouteFromLocation('/profile', '', '', '/').tab, 'profile');

    const entityRoute = parseRouteFromLocation('/Darticle_site/entity/charlie-munger', '', '', '/Darticle_site/');
    assert.equal(entityRoute.entityId, 'charlie-munger');

    const topicRoute = parseRouteFromLocation('/topics/value-investing', '', '', '/');
    assert.equal(topicRoute.tab, 'topics');
    assert.equal(topicRoute.topicId, 'value-investing');

    const userRoute = parseRouteFromLocation('/@mahdi', '', '', '/');
    assert.equal(userRoute.publicUsername, 'mahdi');

    const adminQuery = parseRouteFromLocation('/', '?view=admin', '', '/');
    assert.equal(adminQuery.isAdmin, true);

    const adminHash = parseRouteFromLocation('/home', '', '#admin', '/');
    assert.equal(adminHash.isAdmin, true);

    const spaFallback = parseRouteFromLocation('/', '', '', '/Darticle_site/', '/Darticle_site/entity/howard-marks');
    assert.equal(spaFallback.entityId, 'howard-marks');

    const autostart = parseRouteFromLocation('/', '?autostart=1', '', '/');
    assert.equal(autostart.tab, 'explore');
    assert.equal(autostart.autostart, true);
  });

  it('builds clean module URLs respecting Vite BASE_URL', () => {
    assert.equal(buildRouteUrl({ tab: 'home' }, '/'), '/home');
    assert.equal(buildRouteUrl({ tab: 'explore' }, '/'), '/explore');
    assert.equal(buildRouteUrl({ tab: 'network' }, '/Darticle_site/'), '/Darticle_site/network');
    assert.equal(buildRouteUrl({ entityId: 'warren-buffett' }, '/'), '/entity/warren-buffett');
    assert.equal(buildRouteUrl({ tab: 'topics', topicId: 'ai-agents' }, '/'), '/topics/ai-agents');
    assert.equal(buildRouteUrl({ publicUsername: 'sara' }, '/Darticle_site/'), '/Darticle_site/@sara');
  });
});
