// Unit tests for the data code (src/js/00–07, no DOM): node tools/test-domain.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const DIR = path.join(__dirname, '../src/js');
const files = fs.readdirSync(DIR).filter(f => /^0[0-7]-.*\.js$/.test(f)).sort();

/* functions and lets are reached through the context; lets/consts need the T getters */
function app(now, stored) {
  const store = new Map(stored ? [['expense.v1', JSON.stringify(stored)]] : []);
  let writes = 0;
  const RealDate = Date;
  class FakeDate extends RealDate { constructor(...a) { super(...(a.length ? a : [now])) } static now() { return new RealDate(now).getTime() } }
  const ctx = { Date: FakeDate, window: {}, console,
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => { writes++; store.set(k, String(v)) }, removeItem: k => store.delete(k) } };
  vm.createContext(ctx);
  const src = files.map(f => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n');
  vm.runInContext(`${src}\ninitData();\nthis.$$=n=>eval(n);`, ctx);
  const A = new Proxy({}, { get: (t, n) => n in t ? t[n] : ctx.$$(n) });
  A.saved = () => JSON.parse(store.get('expense.v1') || 'null');
  A.store = store;
  A.writes = () => writes;
  return A;
}

let n = 0;
/* values from the app's realm compared as plain JSON */
const same = (a, b, m) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, m);
const test = (name, f) => { try { f(); n++; console.log('  ok  ' + name) } catch (e) { console.log('  FAIL ' + name + '\n' + e.stack); process.exitCode = 1 } };

test('up-to-date data is not written again on start', () => {
  const A = app('2026-12-09T10:00');
  assert.strictEqual(A.TODAY, '2026-12-09');
  assert.strictEqual(app('2026-12-09T10:00', A.saved()).writes(), 0);
});
test('old data is upgraded once (v3 moves 고정비 records to the 1st)', () => {
  const A = app('2026-12-09T10:00', { items: [{ id: 'a', amount: 100, cat: 'sub', memo: 'x', date: '2026-12-05', ts: 1, fx: 'r', fxm: '2026-12' }],
    fixed: [{ id: 'r', name: 'x', amount: 100, day: 5, from: '2026-12', skip: [] }] });
  assert.strictEqual(A.data.items[0].date, '2026-12-01');
  assert.strictEqual(A.saved().v, 3);
  assert.strictEqual(A.data.items.length, 1);
});
test('materialize adds every month from the start, once', () => {
  const A = app('2026-12-09T10:00', { v: 3, items: [], fixed: [{ id: 'r', name: '넷플', amount: 17000, day: 15, from: '2026-10', skip: ['2026-11'] }] });
  same(A.data.items.map(i => i.fxm).sort(), ['2026-10', '2026-12']);
  assert.ok(A.data.items.every(i => i.date.endsWith('-01') && i.cat === 'sub'));
  assert.strictEqual(A.materializeFixed(), 0);
});
test('skip, unskip with undo, set month', () => {
  const A = app('2026-12-09T10:00', { v: 3, items: [], fixed: [{ id: 'r', name: 'a', amount: 1000, day: 1, from: '2026-12', skip: [] }] });
  const r = A.fxRule('r');
  const it = A.fxSkip(r, '2026-12');
  assert.strictEqual(A.data.items.length, 0); same(r.skip, ['2026-12']);
  assert.strictEqual(A.materializeFixed(), 0);
  A.fxUnskip(r, '2026-12', it);
  assert.strictEqual(A.data.items[0], it); same(r.skip, []);
  A.fxSetMonth(r, '2026-12', 2000);
  assert.strictEqual(it.amount, 2000);
  A.fxSkip(r, '2026-12'); A.fxSetMonth(r, '2026-12', 3000);
  assert.strictEqual(A.fxItem(r, '2026-12').amount, 3000); same(r.skip, []);
});
test('create adopts this month\'s hand-written record; update follows unless changed on its own', () => {
  const A = app('2026-12-09T10:00', { v: 3, items: [{ id: 'h', amount: 9000, cat: 'sub', memo: '유튜브 ', date: '2026-12-03', ts: 1 }] });
  const { rule, adopted } = A.fxCreate({ name: '유튜브', amount: 9000, day: 3 });
  assert.ok(adopted); assert.strictEqual(A.data.items.length, 1); assert.strictEqual(A.data.items[0].fx, rule.id);
  A.fxUpdate(rule, { name: '유튜브 프리미엄', amount: 14900, day: 3 });
  assert.strictEqual(A.data.items[0].amount, 14900); assert.strictEqual(A.data.items[0].memo, '유튜브 프리미엄');
  A.fxSetMonth(rule, '2026-12', 1); A.fxUpdate(rule, { name: 'y', amount: 5, day: 3 });
  assert.strictEqual(A.data.items[0].amount, 1);
  assert.ok(A.fxNameTaken(' Y', 'other')); assert.ok(!A.fxNameTaken('y', rule.id));
});
test('stop and resume', () => {
  const A = app('2026-12-09T10:00', { v: 3, items: [], fixed: [{ id: 'r', name: 'a', amount: 1, day: 1, from: '2026-12', skip: [] }] });
  const r = A.fxRule('r'); A.fxStop(r);
  assert.strictEqual(A.fxNextMonth().length, 0); assert.strictEqual(A.fxRunning().length, 1);
  A.fxResume(r); assert.strictEqual(A.fxNextMonth().length, 1);
});
test('new day catches up the next month', () => {
  const A = app('2026-12-31T23:00', { v: 3, items: [], fixed: [{ id: 'r', name: 'a', amount: 1, day: 1, from: '2026-12', skip: [] }] });
  assert.strictEqual(A.data.items.length, 1);
  assert.strictEqual(A.setToday(), false);
});
test('candidates from hand-written 고정비', () => {
  const A = app('2026-12-09T10:00', { v: 3, items: [
    { id: '1', amount: 5, cat: 'sub', memo: '멜론', date: '2026-10-07', ts: 1 },
    { id: '2', amount: 6, cat: 'sub', memo: '멜론 ', date: '2026-11-07', ts: 2 },
    { id: '3', amount: 7, cat: 'food', memo: '밥', date: '2026-11-07', ts: 3 }] });
  const c = A.fxCandidates();
  assert.strictEqual(c.length, 1); assert.strictEqual(c[0].amount, 6); assert.strictEqual(c[0].months, 2); assert.strictEqual(c[0].day, 7);
});
test('names: one entry per spelling-insensitive name, suggestions', () => {
  const A = app('2026-12-09T10:00', { v: 3, items: [
    { id: '1', amount: 5, cat: 'food', memo: '점심', date: '2026-12-01', ts: 1 },
    { id: '2', amount: 5, cat: 'food', memo: '점심', date: '2026-12-02', ts: 2 },
    { id: '3', amount: 5, cat: 'etc', memo: '점 심', date: '2026-12-03', ts: 3 },
    { id: '4', amount: 5, cat: 'food', memo: '저녁', date: '2026-12-03', ts: 4 }] });
  const idx = A.nameIndex();
  const lunch = idx.find(e => e.k === '점심');
  assert.strictEqual(lunch.name, '점심'); assert.strictEqual(lunch.cat, 'food'); assert.strictEqual(lunch.n, 3);
  same(A.suggest(idx, '점', 8).map(e => e.name), ['점심']);
  assert.strictEqual(A.sameName(idx, ' 점심 ').name, '점심');
  assert.strictEqual(A.sameName(idx, ''), null);
});
test('backups: parse, merge, restore, clear', () => {
  const A = app('2026-12-09T10:00', { v: 3, items: [{ id: 'a', amount: 1, cat: 'food', memo: '', date: '2026-12-01', ts: 1 }], kpass: 'youth', budget: 500 });
  assert.strictEqual(A.parseBackup({ format: 'nope' }), null);
  const b = A.parseBackup({ format: 'expense-backup', items: [{ id: 'a', amount: 1, cat: 'food', date: '2026-12-01' }, { id: 'b', amount: '2', cat: 'Transport', date: '2026-12-02' }, { id: 'c', amount: 0, date: '2026-12-02' }],
    fixed: [{ id: 'r', name: 'n', amount: 3, day: 2, from: '2026-11' }, { id: 'bad' }], refunds: { '2026-12': 4, x: 1 } });
  assert.strictEqual(b.items.length, 2); assert.strictEqual(b.items[1].cat, 'transit'); assert.strictEqual(b.fixed.length, 1);
  same({ ...b.refunds }, { '2026-12': 4 });
  same({ ...A.mergeBackup(b) }, { added: 1, skipped: 1 });
  assert.strictEqual(A.data.items.filter(i => i.fx === 'r').length, 2, 'merged rule is materialized');
  const payload = A.backupPayload();
  assert.strictEqual(payload.items.length, 4);
  const prev = A.clearRecords();
  assert.strictEqual(A.data.items.length, 0); assert.strictEqual(A.data.kpass, 'youth'); assert.strictEqual(A.data.budget, 500);
  A.useData(prev); assert.strictEqual(A.data.items.length, 4);
  A.restoreBackup(A.parseBackup(JSON.parse(JSON.stringify(payload))));
  assert.strictEqual(A.data.items.length, 4); assert.strictEqual(A.data.kpass, 'youth');
});
test('K-패스 estimate', () => {
  const A = app('2026-12-09T10:00');
  const rides = k => Array.from({ length: k }, () => ({ amount: 1650 }));
  assert.strictEqual(A.kpEstimate(rides(14), 2026, 11).amt, 0);
  const e = A.kpEstimate(rides(40), 2026, 11); /* 66,000원: 20% = 13,200; above 62,000 = 4,000 */
  assert.strictEqual(e.amt, 13200);
  const half = A.kpEstimate(rides(40), 2026, 5); /* June: base 30,000 → 36,000 back */
  assert.strictEqual(half.amt, 36000);
});
console.log(process.exitCode ? 'failed' : `all ${n} passed`);
