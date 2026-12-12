import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const readSrc = (relPath: string) => fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');

describe('Darticle 2.0 Responsive Layout, Isolation & Architecture Regression Checks', () => {
  it('never introduces CSS overrides targeting external browser extensions', () => {
    const css = readSrc('src/index.css');
    const html = readSrc('index.html');
    const app = readSrc('src/App.tsx');
    assert.ok(!css.includes('chat-gpt-quick-query'));
    assert.ok(!html.includes('chat-gpt-quick-query'));
    assert.ok(!app.includes('chat-gpt-quick-query'));
  });

  it('enforces the strict 6-route navigation and isolates Super Admin completely from normal nav', () => {
    const app = readSrc('src/App.tsx');
    const navMatch = app.match(/const PRIMARY_NAV[\s\S]*?\];/);
    assert.ok(navMatch, 'PRIMARY_NAV constant must exist');
    const navBlock = navMatch[0];

    for (const label of ['خانه', 'کاوش', 'جهان من', 'شبکه دانش', 'موضوعات', 'پروفایل کاربری']) {
      assert.ok(navBlock.includes(label), `Missing primary nav route: ${label}`);
    }

    // Ordinary nav must NOT contain admin or removed legacy pages
    for (const forbidden of ['ادمین', 'سوپرادمین', 'مجموعه‌ها', 'گزارش‌نامه', 'هشدارها', 'رتبه‌بندی']) {
      assert.ok(!navBlock.includes(forbidden), `Forbidden legacy nav item found: ${forbidden}`);
    }
  });

  it('uses mobile-safe overflow & responsive SVG patterns across views and modals', () => {
    const networkView = readSrc('src/components/NetworkView.tsx');
    assert.ok(networkView.includes('h-[280px] sm:h-[380px] md:h-[480px] lg:h-[540px]'));

    const entityView = readSrc('src/components/EntityProfileView.tsx');
    assert.ok(entityView.includes('h-[260px] sm:h-[320px]'));
    assert.ok(entityView.includes('max-h-[92dvh]'));
    assert.ok(entityView.includes("e.key === 'Escape'"));

    const searchModal = readSrc('src/components/SearchModal.tsx');
    assert.ok(searchModal.includes('max-h-[92dvh]'));
    assert.ok(searchModal.includes("e.key === 'Escape'"));

    const authModal = readSrc('src/components/AuthOnboardingModal.tsx');
    assert.ok(authModal.includes('max-h-[92dvh]'));
    assert.ok(authModal.includes("e.key === 'Escape'"));
  });

  it('enforces horizontal overflow-safe tab strips across primary views', () => {
    for (const file of [
      'src/components/HomeView.tsx',
      'src/components/ExploreView.tsx',
      'src/components/EntityProfileView.tsx',
      'src/components/UserProfileView.tsx',
      'src/components/AdminPanelView.tsx',
    ]) {
      const code = readSrc(file);
      assert.ok(code.includes('w-fit max-w-full overflow-x-auto'), `${file} should use overflow-x-auto tab strips`);
    }
  });
});
