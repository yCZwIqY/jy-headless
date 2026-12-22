// Storybook 전체 스토리 스모크. 업그레이드 전후 동등성 비교용.
// mcp__playwright__browser_run_code_unsafe 의 filename 으로 넘긴다.
// 포트는 .verify/storybook.port 가 아니라 호출부에서 고정(6007)한다.
async (page) => {
  const PORT = 6007;
  const base = `http://localhost:${PORT}`;

  const res = await page.request.get(`${base}/index.json`);
  const index = await res.json();
  const ids = Object.keys(index.entries);

  const out = [];
  for (const id of ids) {
    // docs 엔트리는 #storybook-docs 에, story 엔트리는 #storybook-root 에 렌더된다.
    const isDocs = index.entries[id].type === 'docs';
    const rootSel = isDocs ? '#storybook-docs' : '#storybook-root';
    const viewMode = isDocs ? 'docs' : 'story';
    const errors = [];
    const onConsole = (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300));
    };
    const onPageError = (e) => errors.push('PAGEERROR: ' + String(e).slice(0, 300));
    page.on('console', onConsole);
    page.on('pageerror', onPageError);

    let rootLen = -1;
    let errDisplay = null;
    try {
      await page.goto(`${base}/iframe.html?id=${id}&viewMode=${viewMode}`, {
        waitUntil: 'load',
      });
      await page
        .waitForFunction(
          (sel) => {
            const r = document.querySelector(sel);
            if (r && r.children.length > 0) return true;
            const ed = document.querySelector('.sb-errordisplay');
            return !!(ed && getComputedStyle(ed).display !== 'none');
          },
          rootSel,
          { timeout: 15000 },
        )
        .catch(() => errors.push('TIMEOUT: story did not render in 15s'));
      const probe = await page.evaluate((sel) => {
        const r = document.querySelector(sel);
        const ed = document.querySelector('.sb-errordisplay');
        const visible = ed && getComputedStyle(ed).display !== 'none' && !ed.hasAttribute('hidden');
        return {
          rootLen: r ? r.innerHTML.length : -1,
          errDisplay: visible ? (ed.textContent || '').trim().slice(0, 200) : null,
        };
      }, rootSel);
      rootLen = probe.rootLen;
      errDisplay = probe.errDisplay;
    } catch (e) {
      errors.push('NAV: ' + String(e).slice(0, 200));
    } finally {
      page.off('console', onConsole);
      page.off('pageerror', onPageError);
    }

    out.push({ id, rootLen, errDisplay, errors });
  }

  const broken = out.filter((s) => s.rootLen <= 0 || s.errDisplay || s.errors.length);
  return {
    storyCount: ids.length,
    titles: [...new Set(Object.values(index.entries).map((e) => e.title))].sort(),
    rendered: out.filter((s) => s.rootLen > 0).length,
    broken,
  };
}
