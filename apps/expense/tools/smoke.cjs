// Clicks through the built app in Chromium and fails on any page error or missing result.
// Usage: node tools/smoke.cjs [dist folder]   (default ./dist; build first with node build.mjs)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const DIR = path.resolve(process.argv[2] || 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let f = path.join(DIR, decodeURIComponent(req.url.split('?')[0]));
  if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); return } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(b) });
});

let failed = 0;
const ok = (cond, what) => { if (cond) console.log('  ok  ' + what); else { failed++; console.log('  FAIL ' + what) } };

(async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) });
  await p.clock.install({ time: new Date('2026-12-31T23:50:00') });

  const prev = { format: 'expense-backup', items: [
    { id: 'h1', amount: 14500, cat: 'sub', memo: '유튜브', date: '2026-10-05', ts: 1 },
    { id: 'h2', amount: 14500, cat: 'sub', memo: '유튜브 ', date: '2026-11-05', ts: 2 },
    { id: 'h3', amount: 8000, cat: 'food', memo: '점심', date: '2026-11-20', ts: 3 }] };
  await p.addInitScript(d => { if (!localStorage.getItem('expense.v1')) localStorage.setItem('expense.v1', JSON.stringify(d)) }, { items: prev.items, v: 3 });
  await p.goto(url);
  const text = s => p.locator(s).innerText();
  /* the toast's text after the last action (waits for it to change) */
  let lastToast = '';
  const toast = async () => {
    await p.waitForFunction(t => document.querySelector('#toast').classList.contains('show') && document.querySelector('#toastText').textContent !== t, lastToast, { timeout: 3000 }).catch(() => {});
    return (lastToast = (await text('#toastText')).trim());
  };
  const tap = s => p.locator(s).first().click();
  const keys = async n => { for (const k of String(n)) await tap(`#pad [data-k="${k}"]`) };

  console.log('expense');
  await tap('#addBtn');
  const box = async s => (await p.locator(s).boundingBox()).height;
  const blankH = await box('#amount');
  ok(blankH < 70 && await box('#memo') >= 40, `entry sheet layout (amount ${blankH}px, memo ${await box('#memo')}px)`);
  await keys(12000);
  ok(await box('#amount') === blankH, 'amount row keeps its height once typed');
  ok((await text('#saveBtn')) === '카테고리를 고르세요', 'save asks for a category');
  await p.fill('#memo', '점');
  ok(await p.locator('#memoSugs .sug').count() === 1, 'suggestion for 점');
  await tap('#memoSugs .sug');
  ok((await p.inputValue('#memo')) === '점심' && await p.locator('.cat.on[data-cat="food"]').count() === 1, 'suggestion fills name and category');
  await tap('#saveBtn');
  ok((await toast()) === '기록했어요', 'saved toast');
  ok((await text('#list')).includes('점심') && (await text('#heroTotal')).startsWith('12,000'), 'row and total');
  await tap('#list .row');
  await tap('#delBtn'); await tap('#delBtn');
  ok((await toast()) === '삭제했어요', 'deleted');
  await tap('#undoBtn');
  ok((await text('#list')).includes('점심'), 'undo brings it back');

  console.log('고정비');
  await tap('#tileSub');
  await tap('#gAdd');
  await p.fill('#fxName', '유튜');
  ok((await text('#fxSugs')).includes('유튜브'), 'past 고정비 suggested');
  await tap('#fxSugs .sug');
  ok((await p.inputValue('#fxAmt')) === '14,500' && (await p.inputValue('#fxDay')) === '5', 'suggestion fills amount and day');
  await tap('#fxSave');
  ok((await toast()).startsWith('등록했어요'), 'registered: ' + lastToast);
  ok(await p.locator('#group.open #gList [data-fx]').count() === 1, 'group shows the rule');
  await tap('#gList [data-fx]');
  ok((await text('#sheetTitle')) === '12월 유튜브', 'month sheet');
  await tap('#fxExtra [data-x="skip"]');
  ok((await toast()) === '12월 유튜브 뺐어요', 'skipped');
  ok(await p.locator('#gList .row.off').count() === 1, 'row shows skipped');
  await tap('#undoBtn');
  ok(await p.locator('#gList .row.off').count() === 0, 'undo skip');
  await tap('#gList [data-fx]');
  await tap('#pad [data-k="del"]'); await tap('#pad [data-k="00"]');
  await tap('#saveBtn');
  ok((await toast()) === '12월 유튜브만 145,000원으로 바꿨어요', 'month amount: ' + lastToast);
  await tap('#gList [data-fx]');
  await tap('#fxExtra [data-x="stop"]');
  ok((await text('#fxExtra')).includes('한 번 더'), 'stop arms');
  await tap('#fxExtra [data-x="stop"]');
  ok((await toast()) === '유튜브 이번 달까지만 넣어요', 'stopped');
  ok((await text('#gList')).includes('이번 달까지'), 'shows 이번 달까지');
  await tap('#gList [data-fx]');
  await tap('#fxExtra [data-x="stop"]');
  ok((await toast()) === '유튜브 계속 넣을게요', 'resumed');
  await p.keyboard.press('Escape');

  console.log('교통');
  await tap('#tileTransit [data-cm="in"]');
  ok((await toast()) === '오늘 출근 1,650원 기록했어요', 'commute');
  await tap('#tileTransit');
  ok((await text('#gSummary')).includes('1,650'), 'transit sheet');
  await tap('#gRefund'); await keys(5000); await tap('#saveBtn');
  ok((await toast()) === 'K-패스 환급을 반영했어요' && await p.locator('#group.open').count() === 1, 'refund, back to transit');
  await p.keyboard.press('Escape');

  console.log('통계 and settings');
  await tap('.tab[data-tab="stats"]');
  ok((await text('#stats')).includes('카테고리'), 'stats');
  await tap('#stats [data-ym="2026-9"]');
  ok((await text('#monthLabel')) === '10월', 'month bar jumps to October');
  await tap('#stats [data-act="settings"]');
  ok((await text('#fxListVal')).includes('1건'), 'settings 고정비 summary: ' + await text('#fxListVal'));
  await tap('#fxListBtn');
  ok((await text('#fxlList')).includes('유튜브'), 'fixed list');
  await p.keyboard.press('Escape');
  await tap('.tab[data-tab="stats"]');
  await tap('#stats [data-act="settings"]');
  await tap('#catEditBtn');
  await tap('#catNew');
  await p.fill('#ceName', '<b>새</b>');
  await tap('#ceSave');
  ok((await toast()).includes('카테고리를 만들었어요') && await p.locator('#catList b', { hasText: '<b>새</b>' }).count() === 1, 'new category, escaped');
  await p.locator('#catList [data-ce]').last().click();
  await tap('#ceTabs [data-t="look"]');
  await tap('#ceDel'); await tap('#ceDel');
  ok((await toast()).includes('지웠어요'), 'category deleted');
  await p.keyboard.press('Escape');

  await tap('.tab[data-tab="stats"]');
  await tap('#stats [data-act="settings"]');
  const [dl] = await Promise.all([p.waitForEvent('download'), tap('#exportBtn')]);
  const backup = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  ok(backup.format === 'expense-backup' && backup.fixed.length === 1, 'export');
  await tap('#clearAll');
  ok((await text('#clearAllSub')).includes('한 번 더'), 'clear arms');
  await tap('#clearAll');
  ok((await text('#heroTotal')).startsWith('0'), 'cleared');
  await tap('#undoBtn');
  ok(!(await text('#heroTotal')).startsWith('0'), 'clear undone');
  await tap('.tab[data-tab="stats"]');
  await tap('#stats [data-act="settings"]');
  const file = path.join(require('os').tmpdir(), 'expense-smoke.json');
  fs.writeFileSync(file, JSON.stringify({ ...prev, items: [...prev.items, { id: 'n1', amount: 3000, cat: 'food', memo: '<i>x</i>', date: '2026-12-02', ts: 9 }] }));
  await p.setInputFiles('#importFile', file);
  ok((await toast()) === '1건 가져옴, 중복 3건 제외', 'import: ' + lastToast);

  console.log('next day');
  await tap('#nextM'); await tap('#nextM');
  ok((await text('#monthLabel')) === '12월', 'back on December');
  await p.clock.fastForward('20:00');
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  ok((await text('#monthLabel')) === '1월', 'moves to January: ' + await text('#monthLabel'));
  ok((await text('#tileSub')).includes('14,500'), 'January 고정비 added');
  await p.reload();
  ok((await text('#tileSub')).includes('14,500'), 'still there after reload');

  ok(errors.length === 0, 'no page errors ' + (errors.length ? JSON.stringify(errors) : ''));
  await browser.close(); server.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
