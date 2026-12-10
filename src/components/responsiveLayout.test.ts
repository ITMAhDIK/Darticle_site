import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function readAllFiles(dir: string, exts = ['.tsx', '.ts', '.css', '.html']): Array<{ file: string; content: string }> {
  const results: Array<{ file: string; content: string }> = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', 'dist', '.git', '.playwright-cli'].includes(entry.name)) continue;
      results.push(...readAllFiles(full, exts));
    } else if (!entry.name.includes('.test.') && exts.some((ext) => entry.name.endsWith(ext))) {
      results.push({ file: path.relative(ROOT, full), content: fs.readFileSync(full, 'utf8') });
    }
  }
  return results;
}

describe('Darticle Responsive Layout & Overlay Safety Contracts', () => {
  const srcFiles = readAllFiles(path.join(ROOT, 'src'));
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const indexCss = fs.readFileSync(path.join(ROOT, 'src', 'index.css'), 'utf8');

  it('contains zero third-party browser extension selectors or overrides in Darticle source', () => {
    const forbiddenExtensionTokens = [
      'chat-gpt-quick-query',
      'chatgpt-quick-query',
      'chat-gpt-query-model',
      'sider-popup-container',
      'disable-translator-fab',
      'ant-app',
      'z-max',
    ];
    for (const { file, content } of [...srcFiles, { file: 'index.html', content: indexHtml }]) {
      for (const token of forbiddenExtensionTokens) {
        assert.equal(
          content.includes(token),
          false,
          `Unexpected third-party extension token "${token}" found in ${file}`
        );
      }
    }
  });

  it('preserves RTL viewport meta and avoids global overflow-x: hidden hacks', () => {
    assert.match(indexHtml, /<html[^>]*dir="rtl"/);
    assert.match(indexHtml, /<meta[^>]*name="viewport"[^>]*width=device-width/);
    assert.equal(indexCss.includes('overflow-x: hidden'), false);
    assert.equal(indexCss.includes('overflow: hidden'), false);
  });

  it('avoids 100vw / w-screen / wide min-width classes that overflow 320px viewports', () => {
    for (const { file, content } of srcFiles) {
      assert.equal(content.includes('w-screen'), false, `Avoid w-screen in ${file}`);
      assert.equal(content.includes('100vw'), false, `Avoid 100vw in ${file}`);
      assert.equal(content.includes('min-w-[440px]'), false, `Avoid wide fixed min-width in ${file}`);
    }
  });

  it('bounds floating dialogs inside the viewport with mobile sheet adaptation and Escape dismissal', () => {
    const authModal = fs.readFileSync(path.join(ROOT, 'src/components/AuthOnboardingModal.tsx'), 'utf8');
    const searchModal = fs.readFileSync(path.join(ROOT, 'src/components/SearchModal.tsx'), 'utf8');

    for (const [name, content] of [
      ['AuthOnboardingModal.tsx', authModal],
      ['SearchModal.tsx', searchModal],
    ] as const) {
      assert.match(content, /max-h-\[\d+dvh\]/, `${name} must declare viewport-bounded max-height`);
      assert.match(content, /overflow-y-auto/, `${name} must scroll internally when content exceeds viewport height`);
      assert.match(content, /items-end sm:/, `${name} must adapt to a bottom sheet on small mobile screens`);
      assert.match(content, /e\.key === 'Escape'/, `${name} must support Escape key dismissal`);
    }
  });

  it('enforces min-w-0 on multi-column grid sections and max-w-full overflow-x-auto on w-fit tab bars', () => {
    const colComponents = [
      'ExploreView.tsx',
      'NetworkView.tsx',
      'MyUniverseView.tsx',
      'TopicsView.tsx',
      'BriefingsAlertsView.tsx',
    ];
    for (const name of colComponents) {
      const content = fs.readFileSync(path.join(ROOT, 'src/components', name), 'utf8');
      assert.match(content, /lg:col-span-8 min-w-0/, `${name} lg:col-span-8 must include min-w-0`);
      assert.match(content, /lg:col-span-4 min-w-0/, `${name} lg:col-span-4 must include min-w-0`);
    }

    const tabStripComponents = [
      'ExploreView.tsx',
      'PersonProfileView.tsx',
      'RankingsCompareView.tsx',
      'BriefingsAlertsView.tsx',
      'MyActivityView.tsx',
      'AdminPanelView.tsx',
      'AuthOnboardingModal.tsx',
    ];
    for (const name of tabStripComponents) {
      const content = fs.readFileSync(path.join(ROOT, 'src/components', name), 'utf8');
      assert.match(
        content,
        /w-fit max-w-full overflow-x-auto/,
        `${name} w-fit tab strip must allow safe horizontal overflow within max-w-full`
      );
    }
  });

  it('gives SVG graph canvas a responsive height scale across phone, tablet, and desktop breakpoints', () => {
    const networkView = fs.readFileSync(path.join(ROOT, 'src/components/NetworkView.tsx'), 'utf8');
    assert.match(networkView, /h-\[280px\] sm:h-\[380px\] md:h-\[480px\] lg:h-\[540px\]/);
  });
});
