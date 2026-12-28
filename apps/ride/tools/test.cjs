// Draws a 송영표 with made-up names, reads it with the built app in Chromium and clicks through every screen.
// Usage: node build.mjs && node tools/test.cjs      Never put real names in this file: the repository is public.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const DIR = path.resolve(process.argv[2] || 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((q, r) => { let f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(b) }) });
let failed = 0;
const ok = (c, w) => { if (!c) failed++; console.log((c ? '  ok   ' : '  FAIL ') + w) };

/* cell: [span, text, color] */
const P = '#e49edd', B = '#95dcf8', G = '#8ed973', Y = '#ffff00', _ = [1, ''];
const person = (n, name, time) => [[1, n], [1, name], [1, time]], none = [_, _, _];
const table = moved => [
  [[12, '가나다 복지센터 송영시간표', '#f6c6ac']],
  [[1, '', Y], [2, '시간(순서)변경'], [1, '', B], [5, '차량(시간)변경'], [1, '적용일자'], [2, moved ? '2026-12-16' : '2026-12-09', Y]],
  [[1, '', B], [1, '', B], [7, '평일(등원)', B], [3, '이동지원 : 홍길동', B]],
  [[3, '스타1(김기사)', P], [3, '카니발(이기사)', P], [3, '스타5(박기사)', P], [3, '코나(최기사)', P]],
  [...person(1, '홍길동', '7:35'), ...person(1, '임꺽정', '7:50'), ...person(1, '성춘향', '7:45'), ...person(1, '심학규', '8:00')],
  [...person(2, '장길산', '7:45'), ...person('월수금', '이몽룡', '7:55'), ...person(2, '변학도', '7:55'), ...person(2, '황진이', '8:05')],
  [...person(3, '전우치', '8:15'), ...(moved ? person(3, '배비장', '8:20') : none), ...(moved ? none : person(3, '배비장', '8:10')), ...person('화목', '신윤복', '8:20')],
  [[3, '보호자 송영', P], ...none, ...none, [3, '단기보호(장기입소자)', G]],
  [...person(1, '정도전', '7:00'), ...none, ...none, ...none],
  [[12, '평일(하원)', B]],
  [[3, '스타9(하원차)', P], [3, '스타8(하원차)', P], [3, '스타7(하원차)', P], [3, '스타6(하원차)', P]],
  [...person(1, '홍길동', '17:00'), ...person(1, '임꺽정', '17:10'), ...person(1, '성춘향', '17:20'), ...person(1, '심학규', '17:30')],
  [[12, '송영 특이사항 어르신', G]],
  [[1, '장길산'], [5, '항상 집에서 집까지 (휠체어 지하보관)'], [1, '심학규'], [5, '하원시 집안까지']],
  [[1, '출석', '#6fa8dc'], [1, '명', '#6fa8dc'], [6, '12월5일(토) 등원 송영시간표', '#6fa8dc'], [1, '이송도움', '#84e291'], [3, '', '#84e291']],
  [[3, '스타2 (담당자)', P], [3, '모닝/아반떼-1차 (담당자)', P], [3, '승용차 (담당자)', P], [3, '카니발(이기사)', P]],
  [...person(1, '홍길동', '7:50'), ...person(1, '성춘향', '8:00'), ...person(1, '배비장', '8:10'), ...person(1, '황진이', '8:20')],
  [[12, '(토) 하원 송영시간표', '#6fa8dc']],
  [[3, '스타3(담당자)', P], [3, '스타4(담당자)', P], [3, '스타7(담당자)', P], [3, '스타8(담당자)', P]],
  [...person(1, '홍길동', '15:50'), ...none, ...none, ...none],
  [[3, '단기보호', G], [3, '보호자송영', P], [3, '일요일 등하원', '#f6c6ac'], [3, '모닝(담당자)', P]],
  [...none, ...person(1, '정도전', '19:00'), ...person('등원', '성춘향', '7:45'), ...person(1, '변학도', '17:10')]
];
const html = rows => `<style>body{margin:0}table{border-collapse:collapse;table-layout:fixed;width:1933px;font:28px "Noto Sans CJK KR","Noto Sans KR",sans-serif}td{border:1px solid #000;height:43px;padding:0 6px;text-align:center;white-space:nowrap;overflow:hidden}</style><table>`
  + `<colgroup>${'<col>'.repeat(12)}</colgroup>` + rows.map(r => `<tr>${r.map(([s, t, c]) => `<td colspan="${s}"${c ? ` style="background:${c}"` : ''}>${t}</td>`).join('')}</tr>`).join('') + '</table>';

(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch(), draw = await b.newPage({ viewport: { width: 1933, height: 1000 } });
  const shot = async m => { await draw.setContent(html(table(m))); return draw.locator('table').screenshot() };
  const one = { name: 'a.png', mimeType: 'image/png', buffer: await shot(false) }, two = { name: 'b.png', mimeType: 'image/png', buffer: await shot(true) };
  const ctx = await b.newContext({ viewport: { width: 393, height: 760 }, acceptDownloads: true }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-09T08:00:00')); // Wednesday
  const url = `http://localhost:${server.address().port}/`; await p.goto(url);
  const text = s => p.locator(s).innerText(), saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('ride.v1')));
  const read = async (btn, f) => { await p.click(btn); await p.setInputFiles('#imFile', f); await p.waitForSelector('#im-review:not([hidden]),#im-fail:not([hidden])', { timeout: 60000 }) };
  const people = ts => ts.map(t => `${t.car}/${t.driver}:` + t.people.map(x => x.name + x.time + x.days).join()).join(' ');

  console.log('read');
  await read('#startBtn', one);
  /* 꺽 is a letter the reader does not know: it has to ask */
  const odd = await p.evaluate(() => [...document.querySelectorAll('#imDoubts input[data-i]')].findIndex(i => /정$/.test(i.value) || !i.value));
  ok(odd >= 0, 'unreadable name is asked about'); await p.locator('#imDoubts input[data-i]').nth(odd).fill('임꺽정'); await p.click('#imApply');
  let d = await saved();
  ok(people(d.sheet.weekday) === '스타1/김기사:홍길동7:35,장길산7:45,전우치8:15 카니발/이기사:임꺽정7:50,이몽룡7:55월수금 스타5/박기사:성춘향7:45,변학도7:55,배비장8:10 코나/최기사:심학규8:00,황진이8:05,신윤복8:20화목', 'weekday table: ' + people(d.sheet.weekday));
  ok(people(d.sheet.sat) === '스타2/:홍길동7:50 모닝/아반떼-1차/:성춘향8:00 승용차/:배비장8:10 카니발/이기사:황진이8:20', 'saturday table: ' + people(d.sheet.sat));
  ok(people(d.sheet.weekdayOut) === '스타9/하원차:홍길동17:00 스타8/하원차:임꺽정17:10 스타7/하원차:성춘향17:20 스타6/하원차:심학규17:30' && people(d.sheet.satOut) === '스타3/:홍길동15:50 모닝/:변학도17:10', '하원 tables: ' + people(d.sheet.weekdayOut) + ' | ' + people(d.sheet.satOut));
  ok(d.sheet.date === '2026-12-09', 'date'); ok(d.people['장길산'].chair === true && !d.people['심학규'], '휠체어 taken from 특이사항');
  console.log('use');
  await p.click('#chairsList [data-name="황진이"]'); await p.click('#chairsBack');
  ok((await text('#sum')).replace(/\s+/g, '') === '남은휠체어2남은차4남은어르신10', 'summary: ' + (await text('#sum')).replace(/\s+/g, ' '));
  await p.click('.car:has-text("코나")');
  ok((await text('#carBig')).replace(/\s+/g, '') === '휠체어1어르신2' && (await p.locator('#carList .pr').first().innerText()).startsWith('황진이'), 'car: wheelchair first');
  ok((await text('.off')).includes('신윤복 (화목)'), 'not their weekday');
  await p.click('#carList [data-out="황진이"]');
  ok((await text('#carBig')).replace(/\s+/g, '') === '휠체어0어르신1', '결석 in the car lowers the count');
  await p.click('#carBack'); await p.click('#absentBtn');
  ok(await p.locator('#absentList button').count() === 10 && (await text('#absentN')) === '오늘 결석 1명', '결석 page: ' + await text('#absentN'));
  await p.click('#absentList [data-name="성춘향"]'); await p.click('#absentList [data-name="황진이"]'); await p.click('#absentList [data-name="황진이"]'); await p.click('#absentOk');
  ok((await text('#absentBtn')).includes('2명') && (await text('.car:has-text("스타5")')).includes('결석 1'), '결석 on home');
  await p.click('[data-dow="5"]'); await p.click('#absentBtn'); await p.click('#absentList [data-name="홍길동"]'); await p.click('#absentOk'); await p.click('[data-dow="3"]');
  const ab = (await saved()).absent; ok(ab['2026-12-09'].length === 2 && ab['2026-12-11'].join() === '홍길동', 'another day has its own 결석');
  await p.click('.car:has-text("코나")');
  await p.click('#carDone');
  ok((await p.locator('.car').last().innerText()).includes('코나') && await p.locator('#carPage').isHidden(), 'arrived car goes last');
  await p.click('[data-leg="out"]');
  ok(await p.locator('.car').count() === 4 && await p.locator('#absentBtn').isHidden() && (await text('.car:has-text("스타7")')).includes('결석 1'), '하원 cars, 결석 carried over');
  await p.click('.car:has-text("스타9")'); ok((await text('#carList')).includes('홍길동') && await p.locator('#carList button').count() === 0 && await p.locator('#carDone').isHidden(), '하원 car is a plain list');
  await p.click('#carBack'); await p.click('[data-leg="in"]');
  await p.click('[data-dow="6"]'); ok(await p.locator('.car').count() === 4, 'saturday cars'); await p.click('[data-dow="3"]');
  await p.click('.car:has-text("스타5")'); await p.click('#carList [data-name="변학도"]'); await p.click('#pMore summary');
  await p.selectOption('#pTrip', { label: '카니발 (이기사)' }); await p.fill('#pMemo', '보행기'); await p.click('#pSave');
  await p.click('#strip button:has-text("카니발")'); ok((await text('#carList')).includes('변학도\n보행기'), 'moved by hand, memo shown'); await p.click('#carBack');
  console.log('new table');
  await read('#updateBtn', two);
  const diff = (await text('#imDiff')).replace(/\s+/g, ' ');
  ok(diff.includes('배비장 스타5 → 카니발') && diff.includes('토요일 등원 그대로예요') && diff.includes('평일 하원 그대로예요') && await p.locator('#imDoubtBox').isHidden(), 'changes: ' + diff);
  await p.click('#imApply'); d = await saved();
  ok(d.sheet.date === '2026-12-16' && d.people['황진이'].chair && d.people['변학도'].memo === '보행기', 'wheelchair and memo kept');
  await p.click('#undoBtn'); ok((await saved()).sheet.date === '2026-12-09', 'undo');
  await read('#updateBtn', { name: 'x.png', mimeType: 'image/png', buffer: await draw.screenshot({ clip: { x: 0, y: 0, width: 300, height: 30 } }) });
  ok((await text('#imWhy')).includes('찾지 못했어요'), 'a picture without a table is refused'); await p.click('#imBack');
  console.log('backup, offline, next day');
  await p.click('#menuBtn'); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#mExport')]); const file = await dl.path();
  await p.click('#mWipe'); await p.click('#mWipe'); ok(await p.locator('#welcome').isVisible(), 'cleared');
  await p.click('#menuBtn'); await p.setInputFiles('#mFile', { name: 'b.json', mimeType: 'application/json', buffer: fs.readFileSync(file) }); await p.waitForSelector('#main:not([hidden])'); ok((await saved()).people['황진이'].chair, 'backup restored');
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(500);
  await ctx.setOffline(true); server.closeAllConnections(); await p.reload(); ok(await p.locator('.car').count() === 4, 'opens offline');
  await ctx.setOffline(false);
  await p.clock.setFixedTime(new Date('2026-12-12T08:00:00')); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  ok((await text('#days [aria-pressed=true]')).startsWith('토') && !(await saved()).day.done.length && !Object.keys((await saved()).absent).length, 'next day resets');
  ok(!errors.length, 'no page errors ' + errors.join());
  await b.close(); server.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
