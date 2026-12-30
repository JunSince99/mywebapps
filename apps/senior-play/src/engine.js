// 놀이 틀: 모든 활동이 "맞는 것을 만진다" 하나로 움직인다.
{
const OK = '#1b7a3d';                               // 정답 글자 색. 놀이 색이 붉으면 틀린 것처럼 보여서 늘 초록으로 한다
const $ = id => document.getElementById(id), KEY = 'senior-play.v1';
/* 화면: 기기 크기에 딱 맞추고 밀리지 않게 한다. 홈 화면에 추가한 아이폰·아이패드는 상태 표시줄만큼 짧게 재므로 실제 높이로 채운다 */
const root = document.documentElement;
function fitScreen() {
  const wide = innerWidth > innerHeight, a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height), W = wide ? b : a, full = wide ? a : b;
  const h = navigator.standalone && Math.abs(innerWidth - W) < 2 && full > innerHeight && full - innerHeight < 90 ? full : innerHeight;
  root.style.setProperty('--H', h + 'px'); root.style.setProperty('--vh', h / 100 + 'px');
}
fitScreen(); addEventListener('resize', fitScreen); addEventListener('orientationchange', () => setTimeout(fitScreen, 300));
document.addEventListener('touchmove', e => { if (!e.target.closest('#src')) e.preventDefault(); }, { passive: false });
// 안드로이드 태블릿은 처음 만질 때 주소창을 숨긴다. 아이패드는 전체 화면에서 아래로 끌면 풀려 버려서 홈 화면에 추가해 쓴다
if (document.fullscreenEnabled && /Android/i.test(navigator.userAgent) && !matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches)
  addEventListener('click', () => { if (!document.fullscreenElement) root.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); }, { once: true });

const act = id => ACTS.find(a => a.id === id);
const NOISY = ACTS.find(a => a.id === 'sound').items.map(q => q.ans).concat('radio', 'tv', 'sheep', 'owl', 'bee', 'monkey');   // 소리 문제에서는 소리 나는 것이 틀린 카드로 나오지 않게
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const josa = w => { const c = (w.charCodeAt(w.length - 1) - 0xac00) % 28; return w + (c ? '이에요' : '예요'); };
const eul = w => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '을' : '를'), iga = w => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이' : '가');
const eun = w => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '은' : '는'), wa = w => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '과' : '와');
const nm = id => NAMES[id], src = id => PIC[id] || SCENE(id);

// 틀린 카드 고르기: 앞의 둘은 정답과 다른 무리에서, 마지막은 (난이도가 오르면) 같은 무리에서. 닮아서 헷갈리는 것은 뺀다
const kin = id => Object.keys(GROUPS).find(g => id in GROUPS[g]), one = a => a[Math.random() * a.length | 0];
const DRAW = Object.keys(GROUPS).filter(g => g !== 'grocery' && g !== 'etc');
function foes(id, avoid = [], near, lv = 1) {
  const used = [id, ...avoid, near].filter(Boolean), bad = x => used.includes(x) || ALIKE.some(s => s.includes(x) && used.some(u => s.includes(u)));
  const room = g => Object.keys(GROUPS[g]).some(x => !bad(x));
  const from = gs => { const ok = gs.filter(room), g = one(ok.length ? ok : DRAW.filter(room)), x = one(Object.keys(GROUPS[g]).filter(x => !bad(x))); used.push(x); return [x, g]; };
  const g0 = kin(id), same = () => from(DRAW.includes(g0) && room(g0) ? [g0] : DRAW.filter(g => g !== g0))[0];
  if (lv > 3) return [near || same(), same(), same(), from(DRAW)[0], from(DRAW)[0], from(DRAW)[0]];   // 4~5단계: 같은 무리를 많이
  const [a, ga] = from(DRAW.filter(g => g !== g0)), [b] = from(DRAW.filter(g => g !== g0 && g !== ga));
  return [a, b, near || same()];
}
// 손으로 쓴 것처럼 글자마다 조금씩 기울이고 들쭉날쭉하게 놓는다
const pen = t => [...t].map((c, i) => c === ' ' ? ' ' : `<i style="transform:rotate(${((i * 37 + t.length * 13) % 9 - 4) * .8}deg) translateY(${((i * 53 + t.length * 7) % 7 - 3) * .012}em)">${c}</i>`).join('');
const BOWL = c => `<svg viewBox="0 0 600 400" aria-hidden="true"><ellipse cx="300" cy="374" rx="150" ry="18" fill="#0004"/><path d="M62 140h476c-4 120-84 206-160 222v14H222v-14C146 346 66 260 62 140z" fill="#c9a24a"/><path d="M62 140h476c-1 34-8 66-20 94-130 34-306 34-436 0-12-28-19-60-20-94z" fill="#e2c272"/><ellipse cx="300" cy="140" rx="238" ry="88" fill="#f0d894"/><ellipse cx="300" cy="142" rx="216" ry="74" fill="${c}"/></svg>`;

/* ── 저장: 설정과 '다음에 낼 문제 자리'만. 누가 얼마나 맞혔는지는 남기지 않는다 ── */
// 난이도: 자동이면 1단계에서 시작해 하시는 대로 오르내리고, 숫자를 고르면 그 단계에 머문다
const LEVELS = { auto: '잘하시면 저절로 올라가요', 1: '가장 쉬워요', 2: '쉬워요', 3: '보통이에요', 4: '어려워요', 5: '가장 어려워요' }, OLD = { easy: '1', mid: '3', hard: '5' };
const range = () => S.level === 'auto' ? [1, 5] : [+S.level, +S.level];
const VOICE_NAMES = { f5: 1, m5: 1, device: 1 };
let S = { slow: true, sound: true, voice: 'f5', level: 'auto', at: {} };
try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; S = { slow: o.slow !== false, sound: o.sound !== false, voice: VOICE_NAMES[o.voice] ? o.voice : 'f5', level: LEVELS[o.level] ? String(o.level) : OLD[o.level] || 'auto', at: o.at || {} }; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const played = {};                                 // 켜 둔 동안 덜 한 활동부터 권하려고 센다. 끄면 사라진다
save(); Sound.on = S.sound; Sound.voice = S.voice; Sound.ready('');

/* ── 화면 전환 ── */
function view(id) { document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === id)); if (id !== 'play') stopRound(); }
// 색과 모양 놀이의 그림표
const face = a => THUMB(a.id);
const patch = a => `<button class="patch" data-act="${a.id}" style="--c:${a.color}"><span>${face(a)}</span><b>${a.name}</b></button>`;
const setCard = g => `<button class="patch set${g.acts.length === 3 ? ' n3' : ''}" data-set="${g.id}" style="--c:${g.color}"><span>${g.acts.map(id => `<i>${face(act(id))}</i>`).join('')}</span><b>${g.name}</b></button>`;
let group = null;                                  // 지금 펼쳐 둔 묶음
function home(g) {
  group = g || null; carry = 0;
  $('title').textContent = group ? group.name : ''; $('title').hidden = !group;   // 처음 화면에는 제목을 두지 않는다
  $('home').classList.toggle('in', !!group); $('cloth').classList.toggle('n3', !!group && group.acts.length === 3);
  $('cloth').innerHTML = group ? group.acts.map(act).map(patch).join('') : SETS.map(setCard).join('');
  showSettings(); Sound.hush(); view('home'); Reward.garden($('band'), { size: .125 }); arm();
}
// 난이도와 설정에 지금 값을 표시한다
function showSettings() {
  document.querySelectorAll('.lvl button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lv === S.level)); document.querySelectorAll('.lvl em').forEach(x => { x.textContent = LEVELS[S.level]; });
  document.querySelectorAll('[data-set-slow]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.setSlow === '1') === S.slow)); document.querySelectorAll('[data-set-sound]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.setSound === '1') === S.sound));
  document.querySelectorAll('[data-set-voice]').forEach(b => b.setAttribute('aria-pressed', b.dataset.setVoice === S.voice)); $('voiceRow').classList.toggle('dim', !S.sound);
}
let sized; addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(() => { if ($('home').classList.contains('on')) Reward.garden($('band'), { size: .125 }); else if ($('end').classList.contains('on')) Reward.garden($('end')); }, 250); });

/* ── 한 판 ── */
let R = null, T = [], busy = true, token = 0;      // R: 진행 중인 판, T: 예약된 도움
const later = (f, ms) => { const k = token; const t = setTimeout(() => k === token && f(), ms); T.push(t); return t; };
const clearT = () => { T.forEach(clearTimeout); T = []; };
function stopRound() { token++; laid = null; Reward.clear(); clearT(); hushHear(); R = null; busy = true; $('hand').getAnimations().forEach(a => a.cancel()); }

const arm2 = () => setTimeout(() => arm(), 0);
let lastAct = '', carry = 0;                                     // 이어서 하실 때만 쓰는 시작 단계. 처음 화면으로 나오면 지워진다
const poolNo = (a, lv) => !a.hard || lv < 4 ? 0 : Math.min(lv - 3, a.hard.length);
const has = q => { const ids = [q.ans, q.b, q.a, q.c, q.d, q.pic, ...(q.seq || []), ...(q.put || []), ...(q.same || [])].filter(Boolean); return ids.every(x => PIC[x] || PLACES[x]); };
ACTS.forEach(a => { a.pools = [a.items, ...(a.hard || [])].map(p => p.filter(has)); });
const nextUp = (a, lv, use) => { const n = poolNo(a, lv), key = n ? a.id + n : a.id, p = a.pools[n], at = (S.at[key] || 0) % p.length; if (use) { S.at[key] = (at + 1) % p.length; save(); } return [p[at], at]; };

// lv를 주면 그 단계에서 시작하고, stay면 그 단계에 머문다(점검용)
function start(id, lv, stay) {
  stopRound(); const a = act(id), [lo, hi] = range();
  Sound.init(); Sound.ready(id); document.body.style.setProperty('--cloth', a.color);
  // 쉬운 쪽에서 시작해, 잘하시면 그 판 안에서 올라간다
  R = { a, lv: lv || Math.max(lo, Math.min(hi, carry)), lo: stay ? lv : lo, hi: stay ? lv : hi, clean: 0, stuck: 0, n: a.perRound, i: 0 };
  $('bed').innerHTML = '<i></i>'.repeat(R.n);         // 문제 수만큼 빈 화분, 하나 풀 때마다 꽃이 핀다
  $('play').dataset.act = id; view2play(); problem();
}
function view2play() { arm2();  document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === 'play')); }

const won = n => { const d = ['', '', '이', '삼', '사', '오', '육', '칠', '팔', '구'], m = n / 10000 | 0, c = n % 10000 / 1000 | 0; return ((m ? (m > 1 ? d[m] : '') + '만' : '') + (c ? (m && c > 0 ? ' ' : '') + (d[c] + '천') : '')) + ' 원'; };
const comma = n => n.toLocaleString('ko-KR');
const notes = n => { const out = []; for (const v of [50000, 10000, 5000, 1000]) while (n >= v) { out.push(v); n -= v; } return out; };
const HAN = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두'], SINO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
const sino = m => (m >= 10 ? (m >= 20 ? SINO[m / 10 | 0] : '') + '십' : '') + SINO[m % 10];
const timeSay = (h, m) => `${HAN[h]} 시${m ? ' ' + sino(m) + ' 분' : ''}`;
// 바늘 시계: 짧고 굵은 시침과 길고 붉은 분침
const dial = (h, m) => { const at = (a, r) => `${(100 + Math.sin(a * Math.PI / 180) * r).toFixed(1)} ${(100 - Math.cos(a * Math.PI / 180) * r).toFixed(1)}`, H = (h % 12 + m / 60) * 30, M = m * 6;
  return `<div class="dial"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="97" fill="#7a4a21"/><circle cx="100" cy="100" r="88" fill="#fffdf6"/>${Array.from({ length: 60 }, (_, i) => `<path d="M${at(i * 6, 86)}L${at(i * 6, i % 5 ? 82 : 78)}" stroke="#333" stroke-width="${i % 5 ? 1.2 : 3}"/>`).join('')}${Array.from({ length: 12 }, (_, i) => { const [x, y] = at((i + 1) * 30, 65).split(' '); return `<text x="${x}" y="${+y + 8}" text-anchor="middle" font-size="23" font-weight="800" fill="#1d1a1a">${i + 1}</text>`; }).join('')}<path d="M${at(H + 180, 10)}L${at(H, 44)}" stroke="#16211f" stroke-width="9" stroke-linecap="round"/><path d="M${at(M + 180, 14)}L${at(M, 74)}" stroke="#c4160d" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="100" r="7" fill="#16211f"/></svg></div>`; };
const word = (t, say) => ({ key: t, word: t, name: t, say: say || t, html: '' });   // 글자만 있는 카드
// 한 문제 안에서는 모든 카드의 지폐 크기를 같게 한다(크기로 헷갈리지 않게)
const bills = (n, m) => `<div class="bills" style="--m:${m}">${notes(n).map((v, i) => `<img class="bill" src="${PIC['w' + v]}" alt="" style="z-index:${9 - i}">`).join('')}</div>`;
const pick = id => ({ key: id, html: `<img src="${src(id)}" alt="">`, name: nm(id) });
// 사진을 가로 c칸, 세로 r칸으로 나눈 조각
const quad = (pic, q, c = 2, r = 2) => `background-image:url(${SCENE(pic)});background-size:${c * 100}% ${r * 100}%;background-position:${q % c * 100 / (c - 1)}% ${(q / c | 0) * 100 / (r - 1)}%`;
const piece = (pic, q, c = 2, r = 2) => ({ key: pic + q, html: `<div class="piece" style="--ar:${(4 / c) / (3 / r)};${quad(pic, q, c, r)}"></div>`, name: '', say: '이 조각이 아니에요' });
const POT = c => `<svg viewBox="0 0 600 400" aria-hidden="true"><ellipse cx="300" cy="372" rx="190" ry="22" fill="#0004"/><path d="M70 150h460c10 130-60 220-230 220S60 280 70 150z" fill="#3a2a24"/><path d="M70 150h460c4 60-8 110-40 148-120 30-300 26-392-12-22-38-31-82-28-136z" fill="#56403708"/><path d="M52 138c-34 0-38 54 6 54h22v-54zM548 138c34 0 38 54-6 54h-22v-54z" fill="#2c1f1a"/><ellipse cx="300" cy="146" rx="238" ry="92" fill="#4c3830"/><ellipse cx="300" cy="146" rx="212" ry="76" fill="${c}"/><ellipse cx="300" cy="134" rx="212" ry="64" fill="#fff" opacity=".12"/></svg>`;
const ARROW = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 24h26M24 11l13 13-13 13" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const HORN = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 18h9l13-11v34L13 30H4z" fill="#8a2f4a"/><path d="M32 16a11 11 0 0 1 0 16M38 9a21 21 0 0 1 0 30" fill="none" stroke="#8a2f4a" stroke-width="4" stroke-linecap="round"/></svg>';
const cover = () => `<div class="cover" style="background-image:url(${Reward.sheet})"></div>`;

const CHECK = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 25l10 10 19-22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PLUS = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 9v30M9 24h30" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg>';
const fig = (id, t) => `<figure><img src="${src(id)}" alt=""><figcaption>${t || nm(id)}</figcaption></figure>`;
const trayOf = ids => `<div class="tray n${ids.length}" id="tray">${ids.map(id => fig(id)).join('')}${cover()}</div>`;
const SPOIL = /다리 수|바퀴 수|낮은 곳|머리에서|발에서|^(봄|여름|겨울)부터/;   // 그림 아래 글이 곧 답이 되는 문제는 사물 이름만 적는다
// 그림자만 봐서는 알 수 없는, 네모나게 찍은 사진들
const BOXED = ['needle', 'sun', 'hoe', 'honey', 'bee', 'dragonfly', 'rain', 'sprout', 'house', 'wheat', 'corn', 'blossom', 'snowman', 'stew', 'drum', 'basket', 'seaweed', 'radio', 'kimchi', 'chamoe', 'chestnut', 'sweetpotato', 'ship', 'toothbrush', 'noodle'];

// 닮아서 함께 내면 헷갈리는 사이인가
const alike = (a, b) => ALIKE.some(s => s.includes(a) && s.includes(b));

// 뜻이 비슷해 함께 내면 헷갈리는 속담(앞부분)
const KINDRED = [['티끌', '천 리', '시작이'], ['고생 끝', '비 온 뒤'], ['가는 말', '말 한마디'], ['발 없는', '낮말은'], ['소 잃고', '자라 보고', '돌다리'], ['열 번', '공든', '티끌']];

/* 활동별 준비: 문제 하나를 "만질 것 고르기" 여러 걸음으로 바꾼다.
   steps: [{ask, ok(정답 카드), no[틀린 카드들], done(맞힌 뒤 말)}], draw(걸음) → 가운데 그림
   정답이 여럿이면 ok 대신 oks: [카드…]. order면 차례대로, 아니면 아무 순서로 만진다. asks: 하나 맞힐 때마다 할 다음 말
   all: 틀린 카드를 모두 낸다, big: 가운데 그림 없이 카드만, show: 먼저 보여 줄 것, read: 글자 카드를 차례로 읽어 준다 */
const PREP = {
  cook(q, lv) { const got = [], at = [[24, 17], [51, 21], [37, 5]], far = shuffle(NOTFOOD), near = shuffle((q.no || SWEETS).filter(x => !q.put.includes(x))), act = `${eul(q.dish)} ${q.act || '끓여요'}.`;
    const pot = () => `<div class="pot">${(q.bowl ? BOWL : POT)(q.broth)}${got.map((id, i) => `<img class="in" src="${src(id)}" alt="" style="left:${at[i][0]}%;top:${at[i][1]}%;animation-delay:${-i * .7}s">`).join('')}</div><span class="dish">${q.dish}</span>`;
    new Image().src = SCENE('f_' + q.plate);        // 완성 사진을 미리 불러 둔다
    const base = { served: { src: SCENE('f_' + q.plate), name: q.dish }, solve(c) { got.push(c.key); }, end: `${iga(q.dish)} 다 됐어요.`, draw: pot };
    if (lv > 3) {                                  // 재료 셋을 먼저 보고, 기억해서 고른다
      const food = shuffle(Object.keys({ ...GROUPS.veg, ...GROUPS.grocery })).filter(x => !q.put.includes(x) && !ALIKE.some(s => s.includes(x) && q.put.some(p => s.includes(p))));
      return { ...base, show: q.put, showSay: `${act} 들어갈 재료를 잘 봐 두세요.`, first: () => trayOf(q.put), all: true, steps: [{ ask: `${act} 재료 세 가지를 찾아 넣으세요.`, cheer: `${q.dish} 재료`, oks: q.put.map(pick), no: food.slice(0, lv > 4 ? 5 : 3).map(pick), done: q.put.map(nm).join(', ') + '.' }] };
    }
    return { ...base, steps: q.put.map((id, i) => ({ ask: i ? '또 무엇을 넣을까요?' : `${act} 무엇을 넣을까요?`, ok: pick(id), no: [far[i], near[i * 2], near[i * 2 + 1]].map(pick), done: nm(id) })) }; },
  shadow(q, lv) { let lit = false; const name = nm(q.ans);
    if (lv > 4) {                                  // 거꾸로: 사진을 보고 그림자를 고른다
      const no = shuffle(act('shadow').pools[0]).map(x => x.ans).filter(x => x !== q.ans && !BOXED.includes(x) && !ALIKE.some(s => s.includes(x) && s.includes(q.ans))).slice(0, 5), sil = id => ({ ...pick(id), html: `<img class="sil" src="${src(id)}" alt="">`, name: '', say: '이 그림자가 아니에요' });
      return { all: true, pale: true, steps: [{ ask: `${name}의 그림자는 어느 것일까요?`, ok: sil(q.ans), no: no.map(sil), done: `${name}의 그림자예요.` }], solve() {}, draw: () => `<img class="one" src="${src(q.ans)}" alt="">` };
    }
    return { pale: true, steps: [{ ask: '무엇의 그림자일까요?', ok: pick(q.ans), no: foes(q.ans, [], null, lv).map(pick), done: josa(name) }], solve() { lit = true; },
      draw: () => `<img class="one ${lit ? '' : 'dark'}" src="${src(q.ans)}" alt="">` }; },
  odd(q, lv) {
    if (lv > 3) return { big: true, all: true, steps: [{ ask: '하나만 달라요. 다른 것은 무엇일까요?', ok: pick(q.ans), no: q.same.map(pick), done: `나머지는 ${josa(q.group)}. ${q.after}` }], solve() {}, draw: () => '' };
    const id = lv > 2 ? q.near : q.far, rest = lv === 1 ? [q.same[0], q.same[0]] : q.same;
    return { big: true, all: true, steps: [{ ask: '하나만 달라요. 다른 것은 무엇일까요?', ok: pick(id), no: rest.map(pick), done: lv === 1 ? `${josa(nm(id))}.` : `나머지는 ${josa(q.group)}. 이것은 ${josa(nm(id))}.` }], solve() {}, draw: () => '' }; },
  sound(q, lv) { const horn = t => `<button class="horn" id="horn" aria-label="소리 다시 듣기">${HORN}<b>${t}</b></button>`;
    if (lv > 4) {                                  // 두 소리를 이어서 듣고 둘 다 찾는다
      const other = shuffle(act('sound').pools[0]).find(x => x.ans !== q.ans && !ALIKE.some(s => s.includes(x.ans) && s.includes(q.ans))), two = [q, other];
      return { all: true, snds: two, steps: [{ ask: '두 가지 소리가 나요. 둘 다 찾아보세요.', cheer: '둘 다 찾았어요', oks: two.map(x => pick(x.ans)), no: foes(q.ans, [other.ans, ...NOISY], null, 4).slice(0, 4).map(pick), done: `${q.after} ${other.after}` }], solve() {}, draw: () => horn(Sound.on ? '다시 듣기' : two.map(x => x.word).join(' ')) };
    }
    return { snds: [q], steps: [{ ask: '무슨 소리일까요?', ok: pick(q.ans), no: foes(q.ans, NOISY, q.near, lv).map(pick), done: q.after }], solve() {}, draw: () => horn(lv < 3 || !Sound.on ? q.word : '다시 듣기') }; },
  memory(q, lv) { let open = false;
    if (lv > 3) {                                  // 서너 가지를 보고 아무 순서로 모두 찾는다
      const f = foes(q.ans, [q.two]), g = foes(q.two, [q.ans, ...f]), ids = [q.ans, q.two, f[0], f[1]].slice(0, lv - 1), no = [...new Set([f[2], ...g, ...foes(q.ans, [q.two, ...f, ...g])])].filter(x => !ids.includes(x)).slice(0, lv > 4 ? 4 : 3);
      return { all: true, show: ids, steps: [{ ask: `아까 본 ${HAN[ids.length]} 가지를 모두 찾아보세요.`, oks: ids.map(pick), no: no.map(pick), done: ids.map(nm).join(', ') + '.' }], solve() {}, get open() { return true; }, draw: () => trayOf(ids) };
    }
    const ids = lv > 2 ? [q.ans, q.two] : [q.ans], no = foes(q.ans, [q.two]);
    return { show: ids, steps: ids.map((id, i) => ({ ask: i ? '하나 더 있었어요. 무엇일까요?' : '아까 본 것은 무엇일까요?', ok: pick(id), no: no.map(pick), done: josa(nm(id)) })), solve(_, i) { open = i + 1 === ids.length; },
      draw: () => trayOf(ids), get open() { return open; } }; },
  order(q, lv) {
    if (lv > 3) { const at = lv > 4 ? [0, 1, 2, 3] : q.three, plain = SPOIL.test(q.ask), card = i => { const c = pick(q.seq[i]); if (!plain) c.name = q.labels[i]; return c; };
      return { big: true, all: true, steps: [{ ask: q.ask, order: true, cheer: '차례대로 맞췄어요', oks: at.map(card), no: [], done: at.length === q.seq.length ? q.after : at.map(i => plain ? nm(q.seq[i]) : q.labels[i]).join(', ') + '.' }], solve() {}, draw: () => '' }; }
    let ok = false; const L = q.labels || [], seq = q.seq, last = L[seq.length] || nm(q.ans);
    return { steps: [{ ask: q.ask || '그다음은 무엇일까요?', ok: pick(q.ans), no: q.wrong.map(pick), done: q.after }], solve() { ok = true; },
      draw: () => `<div class="steps">${seq.map((id, i) => fig(id, L[i]) + ARROW).join('')}${ok ? fig(q.ans, last) : '<figure class="q">?</figure>'}</div>` }; },
  pair(q, lv) { let ok = false; const Q = '<figure class="q">?</figure>';
    if (lv > 3) return { all: true, steps: [{ ask: `${wa(nm(q.a))} ${nm(q.b)}처럼, ${wa(nm(q.c))} 어울리는 것은 무엇일까요?`, ok: pick(q.d), no: q.wrong.slice(lv > 4 ? 0 : 1, lv > 4 ? 5 : 4).map(pick), done: q.after }], solve() { ok = true; },
      draw: () => `<div class="steps four">${fig(q.a)}${ARROW}${fig(q.b)}<hr>${fig(q.c)}${ARROW}${ok ? fig(q.d) : Q}</div>` };
    const f = foes(q.b, [q.a, ...q.avoid, ...q.near]);
    return { steps: [{ ask: `${wa(nm(q.a))} 어울리는 짝은 무엇일까요?`, ok: pick(q.b), no: [f[0], lv > 2 ? q.near[0] : f[1], q.near[1]].map(pick), done: q.after }], solve() { ok = true; },
      draw: () => `<div class="steps">${fig(q.a)}${PLUS}${ok ? fig(q.b) : Q}</div>` }; },
  proverb(q, lv) { let ok = false;
    const say = t => `<div class="say"><p>${t}</p></div>`;
    if (lv > 4) { const no = shuffle(PROVERBS.filter(x => x !== q && !KINDRED.some(k => k.some(h => q.head.startsWith(h)) && k.some(h => x.head.startsWith(h))))).slice(0, 3), all = x => ({ ...word(x.head + ' ' + x.tail), word: `${x.head}<br>${x.tail}`, len: Math.max(x.head.length, x.tail.length) });
      return { all: true, read: true, steps: [{ ask: `${q.mean} 어떤 속담일까요?`, title: '이런 뜻을 가진 속담은 무엇일까요?', ok: all(q), no: no.map(all), done: `${q.head} ${q.tail}.` }], solve() {}, draw: () => say(q.mean) }; }
    return { read: lv < 4, steps: [{ ask: `${q.head}. 그다음은 무엇일까요?`, title: '속담을 이어 보세요. 그다음은 무엇일까요?', ok: word(q.tail), no: q.wrong.map(x => word(x)), done: `${q.head} ${q.tail}.` }], solve() { ok = true; },
      draw: () => say(ok ? `${q.head}<br><b>${q.tail}</b>` : `${q.head}<br><u>${'&emsp;'.repeat(5)}</u>`) }; },
  riddle(q, lv) { const say = q.say.replace(/\s*무엇일까요\?$/, '');
    if (lv > 3) return { steps: [{ ask: q.say, title: '무엇일까요?', ok: pick(q.ans), no: q.near.map(pick), done: q.after }], solve() {}, draw: () => `<div class="say"><p>${say.replace(/([.,]) /g, '$1<br>')}</p></div>` };
    const f = foes(q.ans, q.avoid); return { steps: [{ ask: q.say, title: '알맞은 것을 골라 보세요.', ok: pick(q.ans), no: f.map(pick), done: q.after }], solve() {}, draw: () => `<div class="say"><p>${q.say.replace(/([.]) /g, '$1<br>')}</p></div>` }; },
  all(q, lv, at) { const pic = id => ({ ...pick(id), name: '', say: nm(id), label: nm(id) });
    if (lv > 4) { const c = CATS[at % CATS.length], n = c.n || 5, ids = shuffle(c.ids).slice(0, n), gs = DRAW.filter(g => !c.avoid.includes(g)), bad = c.avoid.concat(c.ids), no = shuffle(gs.flatMap(g => shuffle(Object.keys(GROUPS[g])).slice(0, 3)).filter(x => !bad.includes(x))).slice(0, 12 - n);
      return { big: true, all: true, steps: [{ ask: c.say, oks: ids.map(pic), no: no.map(pic), done: `${ids.map(nm).join(', ')}. 모두 찾으셨어요.` }], solve() {}, draw: () => '' }; }
    const [cells, n, kinds] = [[4, 2, 1], [6, 3, 2], [8, 3, 3], [12, 4, 4]][lv - 1], f = foes(q.ans, [], null, lv), no = Array.from({ length: cells - n }, (_, i) => pic(f[i % kinds]));
    return { big: true, all: true, steps: [{ ask: `${eul(nm(q.ans))} 모두 찾아보세요.`, oks: Array.from({ length: n }, () => pic(q.ans)), no, done: `${eul(nm(q.ans))} 모두 찾으셨어요.` }], solve() {}, draw: () => '' }; },
  where(q, lv) { const [cells, n, asks] = [[2, 1, 1], [3, 2, 1], [4, 3, 1], [6, 4, 2], [6, 6, 3]][lv - 1], f = foes(q.ans), g = foes(f[0], [q.ans, ...f]), ids = [q.ans, ...f, ...g].slice(0, n);
    const box = id => ({ key: id || 'none', name: '', label: '덮은 자리', say: '여기가 아니에요', html: `<div class="box">${id ? `<img src="${src(id)}" alt="">` : ''}<div class="lid" style="background-image:url(${Reward.sheet})"></div></div>`, reveal: id ? nm(id) : '' });
    const cards = ids.map(box), want = shuffle(cards).slice(0, asks), rest = cards.filter(c => !want.includes(c)), q1 = c => `${eun(c.reveal)} 어디에 있었을까요?`;
    return { big: true, all: true, boxes: true, show: ids, showSay: '어디에 무엇이 있는지 잘 봐 두세요.', steps: [{ ask: q1(want[0]), order: true, oks: want, asks: want.slice(1).map(q1), no: [...rest, ...Array.from({ length: cells - n }, () => box())], done: '잘 찾으셨어요.' }], solve() {}, draw: () => '' }; },
  count(q, lv) { const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), n = [rnd(1, 3), rnd(2, 5), rnd(4, 8), rnd(4, 7), rnd(3, 5)][lv - 1], u = q.unit, name = nm(q.ans), num = k => ({ key: 'n' + k, word: String(k), num: true, name: `${HAN[k]} ${u}`, say: `${HAN[k]} ${u}`, html: '' });
    let ids = Array(n).fill(q.ans), ask = `${iga(name)} 몇 ${u}일까요?`, ok = n, done = '';
    const mates = act('count').pools[0].filter(x => x.unit === u && x.ans !== q.ans && !ALIKE.some(s => s.includes(x.ans) && s.includes(q.ans)));
    if (lv === 4) { const o = one(mates.length ? mates : act('count').pools[0].filter(x => x.ans !== q.ans)); ids = shuffle(ids.concat(Array(rnd(3, 5)).fill(o.ans))); ask = `섞여 있어요. ${eun(name)} 몇 ${u}일까요?`; }
    if (lv === 5) { const k = rnd(2, 4);
      if (mates.length && Math.random() < .5) { const o = one(mates); ids = ids.concat(Array(k).fill(o.ans)); ok = n + k; ask = `${wa(name)}\u2005${eun(nm(o.ans))} 모두 몇 ${u}일까요?`; done = `${HAN[n]} ${u}에\u2005${HAN[k]} ${u}를 더하면\u2005${HAN[ok]} ${josa(u)}.`; }
      else { const t = n + k; ids = Array(t).fill(q.ans); ok = n; ask = `여기서 ${HAN[k]} ${eul(u)} 빼면 몇 ${iga(u)} 남을까요?`; done = `${HAN[t]} ${u}에서\u2005${HAN[k]} ${eul(u)} 빼면\u2005${HAN[ok]} ${josa(u)}.`; } }
    done = done.replace(`${u}를 더하면`, `${eul(u)} 더하면`) || `${HAN[ok]} ${josa(u)}.`;
    const no = lv < 3 ? shuffle([1, 2, 3, 4, 5, 6].filter(k => Math.abs(k - ok) > (lv === 1 ? 1 : 0))).slice(0, 3) : shuffle([ok - 2, ok - 1, ok + 1, ok + 2].filter(k => k > 0)).slice(0, 3);
    const w = Math.ceil(Math.sqrt(ids.length * 2)), tilt = ids.map(() => rnd(-7, 7));
    return { sorted: true, all: lv > 3, pale: true, steps: [{ ask, ok: num(ok), no: no.map(num), done }], solve() {}, draw: () => `<div class="heap" style="--w:${w};--h:${Math.ceil(ids.length / w)}">${ids.map((id, i) => `<img src="${src(id)}" alt="" style="transform:rotate(${tilt[i]}deg)">`).join('')}</div>` }; },
  clock(q, lv) { const m = lv < 3 ? 0 : lv === 3 ? q.half : q.m, h = q.h, add = (x, k) => (x + k - 1 + 24) % 12 + 1, t = (h, m) => ({ key: h + ':' + m, word: `${h}시${m ? ` ${m}분` : ''}`, name: `${h}시${m ? ` ${m}분` : ''}`, say: timeSay(h, m), html: '' });
    if (lv === 4) {                                // 거꾸로: 말을 듣고 시계를 고른다
      const face = (h, m) => ({ key: h + ':' + m, html: dial(h, m), name: '', say: timeSay(h, m), label: timeSay(h, m) });
      return { all: true, steps: [{ ask: `${timeSay(h, m)}을 가리키는 시계는 어느 것일까요?`, ok: face(h, m), no: [face(add(h, 3), m), face(h, (m + 30) % 60), face(add(h, -2), (m + 15) % 60)], done: `${timeSay(h, m)}이에요.` }], solve() {}, draw: () => `<div class="say"><p><b>${h}시 ${m}분</b></p></div>` };
    }
    if (lv === 5) { const plus = [20, 30, 40, 50][(h + m / 5) % 4], T = h * 60 + m + plus, H = add(T / 60 | 0, 0), M = T % 60, seen = new Set([H + ':' + M]), no = [t(h, (m + plus) % 60 || 30), t(H, (M + 10) % 60), t(add(H, 1), M), t(add(H, -1), (M + 5) % 60), t(add(H, 2), M)].filter(c => !seen.has(c.key) && seen.add(c.key));
      return { all: true, steps: [{ ask: `지금은\u2005${timeSay(h, m)}이에요. ${sino(plus)} 분 뒤에는 몇 시 몇 분일까요?`, title: `${plus}분 뒤에는 몇 시 몇 분일까요?`, ok: t(H, M), no: no.slice(0, 3), done: `${sino(plus)} 분 뒤에는\u2005${timeSay(H, M)}${M ? '이에요' : '예요'}.` }], solve() {}, draw: () => dial(h, m) }; }
    const no = m ? [t(add(h, 3), 30), t(h, 0), t(add(h, 1), 30)] : lv === 3 ? [t(add(h, 4), 0), t(h, 30), t(add(h, -1), 0)] : [t(add(h, 4), 0), t(add(h, -3), 0)];
    return { steps: [{ ask: '지금 몇 시일까요?', ok: t(h, m), no, done: `${timeSay(h, m)}${m ? '이에요' : '예요'}.` }], solve() {}, draw: () => dial(h, m) }; },
  money(q, lv) {
    if (lv > 3) { const list = act('money').pools[0], price = x => { const v = x.lv.map(l => l[0]).filter(p => p <= 30000); return v.length ? v : [30000]; }, card = (n, m) => ({ key: 'w' + n, html: bills(n, m), name: '', tag: comma(n) + '원', say: won(n) }), few = n => n > 0 && notes(n).length <= 5;
      const tag = (x, p, i) => `<span class="tag t${i}"><small>${pen(nm(x.ans) + (UNITS[x.ans] ? ' ' + UNITS[x.ans] : ''))}</small><b>${pen(comma(p) + '원')}</b></span>`;
      const near = (a, more) => { const seen = [a]; return shuffle(more.filter(few)).concat([a + 1000, a - 1000, a + 2000, a - 2000, a + 5000, a + 10000].filter(few)).filter(n => !seen.includes(n) && seen.push(n)).slice(0, 3); };
      if (lv === 4) {                              // 두 가지 값 더하기
        const p = one(price(q).filter(p => notes(p).length < 5)), o = shuffle(list.filter(x => x.ans !== q.ans)).find(x => price(x).some(y => few(p + y))), y = one(price(o).filter(y => few(p + y))), t = p + y, no = near(t, [p, y]), M = Math.max(2, ...[t, ...no].map(n => notes(n).length));
        return { all: true, steps: [{ ask: `${eun(nm(q.ans))} ${won(p)}, ${eun(nm(o.ans))} ${won(y)}이에요. 모두 얼마를 낼까요?`, title: '둘 다 사면 모두 얼마일까요?', ok: card(t, M), no: no.map(n => card(n, M)), done: `모두 ${won(t)}, 잘 내셨어요.` }], solve() {}, draw: () => `<div class="stall two2">${[[q, p, 0], [o, y, 2]].map(([x, v, i]) => `<div><img src="${src(x.ans)}" alt="">${tag(x, v, i)}</div>`).join('')}</div>` };
      }
      const ps = price(q).filter(p => p % 10000 && p < 20000 && few((p < 10000 ? 10000 : 20000) - p)), p = ps.length ? one(ps) : 7000, paid = p < 10000 ? 10000 : 20000, t = paid - p, no = near(t, [p].filter(few)), M = Math.max(2, ...[t, ...no].map(n => notes(n).length));   // 거스름돈
      return { all: true, steps: [{ ask: `${eun(nm(q.ans))} ${won(p)}이에요. ${won(paid)}을 냈어요. 거스름돈은 얼마일까요?`, title: `${comma(paid)}원을 냈어요. 거스름돈은 얼마일까요?`, ok: card(t, M), no: no.map(n => card(n, M)), done: `거스름돈은 ${won(t)}이에요.` }], solve() {}, draw: () => `<div class="stall">${`<img src="${src(q.ans)}" alt="">`}${tag(q, p, R.i % 3)}</div>` };
    }
    const [p, w] = q.lv[lv - 1], m = Math.max(2, ...[p, ...w].map(n => notes(n).length)), card = n => ({ key: 'w' + n, html: bills(n, m), name: '', tag: comma(n) + '원', say: won(n) }), n = nm(q.ans);
    return { steps: [{ ask: `${n} 값은 ${won(p)}이에요. 어느 돈을 낼까요?`, ok: card(p), no: w.map(card), done: `${won(p)}, 잘 내셨어요.` }], solve() {},
      draw: () => `<div class="stall"><img src="${src(q.ans)}" alt=""><span class="tag t${R.i % 3}"><small>${pen(n + (UNITS[q.ans] ? ' ' + UNITS[q.ans] : ''))}</small><b>${pen(comma(p) + '원')}</b></span></div>` }; }
};

// 퍼즐 놀이(boards.js): 판을 문제 하나로 감싼다
const BOARD = Boards({ src, nm, shuffle, one, HAN, alike, josa, BOXED });
Object.assign(PREP, BOARD.plain);
for (const id of Object.keys(BOARD).filter(k => k !== 'plain')) PREP[id] = (q, lv, at) => { const g = BOARD[id](q, lv, at); return { big: true, board: g, steps: [{ ask: g.ask, title: g.title, done: g.done }], solve() {}, draw: () => '' }; };
let laid = null;                                   // 지금 펼쳐 둔 판
addEventListener('resize', () => setTimeout(() => { if (laid && laid.resize && $('play').classList.contains('on')) laid.resize(); }, 120));
// 지금 만지면 맞는 카드에 표시를 단다
function aim() { document.querySelectorAll('#choices .card').forEach(c => { c.removeAttribute('data-ok'); c.classList.remove('hint'); }); laid.want().forEach(c => c.setAttribute('data-ok', '')); }
function lay(g) {
  const box = $('choices'); laid = g; box.className = 'board ' + g.cls; box.style.cssText = ''; box.innerHTML = g.html(); R.cards = []; R.got = 0;
  if (!g.peek) return step();
  busy = true; box.classList.add('show'); ask('어디에 무엇이 있는지 잘 봐 두세요.', () => 0);
  later(() => box.classList.remove('show'), g.peek); later(step, g.peek + 900);
}
function tapBoard(c, r = laid.tap(c)) {
  const g = laid; if (r.k === 'none') return;
  $('hand').getAnimations().forEach(a => a.cancel()); hushHear(); Sound.hush(); R.got++;
  if (r.k === 'no') { Sound.play('tap'); c.style.animationDelay = ''; c.classList.remove('no'); void c.offsetWidth; c.classList.add('no'); setTimeout(() => c.classList.remove('no'), 600);
    if (!r.soft && !r.calm) R.miss++; else if (r.soft) R.soft = (R.soft || 0) + 1; Sound.say(r.say); aim(); idle(); if (r.soft ? R.soft > 3 && R.lv < 4 : R.miss > 1) glow(true); return; }
  R.soft = 0;
  if (r.k === 'pick') { Sound.play('tap'); if (r.say) Sound.say(r.say); aim(); idle(); return; }
  Sound.play('ok');
  if (!r.full) { if (r.say) Sound.say(r.say); aim(); idle(); return; }
  document.querySelectorAll('#choices .card').forEach(x => { x.removeAttribute('data-ok'); x.classList.remove('hint'); });
  // 판이 다 찼다: 마지막 짝이 이어진 모습을 잠깐 보여 드리고 축하한다
  busy = true; clearT(); const photo = '.im img', pic = g.wordy ? null : g.final ? g.final() : r.card.querySelector(photo) || c.querySelector(photo) || $('choices').querySelector('.got .im img:not(.sil), .got .dial, .got .bills'), s = R.P.steps[0], k = token; if (r.say) Sound.say(r.say);
  setTimeout(() => { if (k === token) win({ pic, from: (pic || c).getBoundingClientRect(), name: g.finalName || (r.name || ''), s, finale: true, medley: g.medley }); }, 1100);
}

// again: 잠깐 멈췄다가 같은 문제를 처음부터 다시 낸다
function problem(again) {
  R.lv = R.next || R.lv; R.next = 0; R.passed = false; const [q, at] = R.pick = again && R.pick || nextUp(R.a, R.lv, true);
  if (R.a.id === 'sound' && Sound.on && Sound.init()) Sound.load(nextUp(R.a, R.lv)[0].ans).catch(() => {});   // 다음 소리를 미리 준비
  R.P = PREP[R.a.id](q, R.lv, at); R.q = q; R.s = 0; R.miss = 0; R.helped = false; R.slip = false;
  const P = R.P; $('play').classList.toggle('big', !!P.big); $('scene').classList.toggle('pale', !!P.pale);
  $('scene').innerHTML = P.first ? P.first() : P.draw(); $('choices').innerHTML = '';
  laid = null;
  if (P.board) { $('play').classList.remove('wait', 'solved'); lay(P.board); return; }
  if (P.show) {                                   // 먼저 보여 주고 꽃 보자기로 덮는다
    const n = P.show.length, ms = P.boxes ? 3600 + n * 1200 : 4600 + (n - 1) * 1800 + (P.showSay ? 2600 : 0);
    busy = true; $('play').classList.add('wait');
    if (P.boxes) { deal(); $('choices').classList.add('open'); }
    ask(P.showSay || '잘 봐 두세요.', () => 0);
    if (!P.boxes) later(() => Sound.say(P.show.map(nm).join(', ')), P.showSay ? 4600 : 1500);
    later(() => P.boxes ? $('choices').classList.remove('open') : $('tray').classList.add('hid'), ms);
    later(() => { $('play').classList.remove('wait'); if (P.first) $('scene').innerHTML = P.draw(); step(); }, ms + 1100);
  } else { $('play').classList.remove('wait'); step(); }
}
const seen = t => t.replace(/\u2005/g, ' ');       // 말을 이어 붙이는 자리 표시(\u2005)는 화면에서 보통 빈칸으로 적는다
function ask(t, then, title) { $('ptext').textContent = seen(title || t); Sound.say(t, then); }

// 카드 배열: [가로 화면 칸 수, 세로 화면 칸 수]
function shape(n, P, lines) {
  if (lines) return n === 3 ? [1, 1] : [2, 1];
  if (P.wide) return [3, 3];
  if (P.big) return { 2: [2, 2], 3: [3, 1], 4: [2, 2], 6: [3, 2], 8: [4, 2], 12: [4, 3] }[n];
  return { 4: [4, 2], 5: [5, 3], 6: [6, 3], 8: [4, 4] }[n] || [n, n];
}
function deal() {
  const P = R.P, s = P.steps[R.s], oks = s.oks || [s.ok], no = P.all ? s.no : s.no.slice(0, R.lv > 3 ? 5 : R.lv);
  let cards = oks.map((c, i) => ({ ...c, ok: true, at: i })).concat(no); cards = shuffle(cards);
  if (P.sorted) cards.sort((a, b) => parseInt(a.word) - parseInt(b.word));
  if (s.order && !P.boxes) while (cards.every((c, i) => c.at === i)) cards = shuffle(cards);
  const box = $('choices'), lines = cards.some(c => c.word) && R.a.id === 'proverb', [nl, np] = shape(cards.length, P, lines), n = cards.length;
  box.className = [lines ? 'lines' : '', nl < n ? 'rowsL' : '', np < n ? 'rowsP' : '', P.boxes ? 'boxes' : '', n > 7 ? 'many' : ''].join(' ');
  box.style.cssText = `--nl:${nl};--np:${np};--rl:${Math.ceil(n / nl)};--rp:${Math.ceil(n / np)};--len:${Math.max(4, ...cards.map(c => c.len || (c.word || '').length))}`;
  // data-ok: 지금 만지면 맞는 카드, data-keep: 나중에 맞는 카드
  box.innerHTML = cards.map((c, i) => `<button class="card ${c.word ? 'txt' : ''} ${c.num ? 'num' : ''}" data-i="${i}" ${c.ok ? (s.order && c.at ? 'data-keep' : 'data-ok') : ''} style="animation-delay:${i * .05}s" aria-label="${c.label || c.name || c.say || '조각'}">${c.word ? `<em>${c.word}</em>${c.num ? `<b>${c.name}</b>` : ''}` : `<span class="im">${c.html}</span>${c.name ? `<b>${c.name}</b>` : ''}`}</button>`).join('');
  R.cards = cards; R.got = 0;
}
function step() {
  const P = R.P, s = P.steps[R.s]; clearT(); hushHear(); $('play').classList.remove('solved');
  if (P.board) { P.board.start($('choices')); aim(); } else if (!P.boxes) deal(); else $('choices').querySelectorAll('.card').forEach(c => { c.style.animationDelay = ''; });
  R.ask = s.ask; busy = false; const k = token, mine = turn, demo = R.i === 0 && R.s === 0;
  idle(demo);
  const go = () => { if (k !== token || busy || mine !== turn) return; if (P.snds) idle(demo, hear()); else if (P.read && R.s === 0) idle(demo, readOut()); };
  ask(s.ask, go, s.title);
}
const nowAsk = () => R.ask;

/* 듣는 놀이: 녹음한 소리 */
let H = [], turn = 0;                              // turn: 손을 대면 올라가서, 읽어 주던 말을 멈춘다
const hushHear = () => { turn++; H.forEach(clearTimeout); H = []; Sound.stop(); const h = $('horn'); if (h) h.classList.remove('on'); document.querySelectorAll('.card.read').forEach(c => c.classList.remove('read')); };
function hear() {
  const h = $('horn'), P = R.P; if (!h) return 0; hushHear(); h.classList.add('on'); const k = token, mine = turn, off = () => k === token && mine === turn && h.classList.remove('on');
  let at = 0;
  P.snds.forEach(x => { const go = () => Sound.real(x.ans, () => Sound.say(`${x.word}, ${x.word}!`)); if (at) H.push(setTimeout(go, at)); else go(); at += (Sound.on ? SND[x.ans][0] : 1200) + 700; });   // 녹음을 못 트는 기기에서만 흉내말을 읽어 준다
  H.push(setTimeout(off, at - 700)); return at - 700;
}
// 글자 카드를 하나씩 짚으며 읽어 드린다
function readOut() {
  if (!Sound.on) return 0; const k = token, mine = turn, cards = [...document.querySelectorAll('.card')]; let ms = 0;
  (function next(i) { if (k !== token || mine !== turn) return; cards.forEach((c, j) => c.classList.toggle('read', i === j)); if (cards[i]) Sound.say(R.cards[i].say, () => setTimeout(next, 250, i + 1)); })(0);
  R.cards.forEach(c => { ms += 1100 + c.say.length * 190; }); return ms;
}

/* 가만히 계시면 앱이 돕는다: 다시 말하기 → 정답 반짝임 → 손 시범 → 틀린 카드 치우기 */
let lastTouch = 0;
function idle(demo, wait = 0) {
  lastTouch = Date.now(); const m = S.slow ? 1.4 : 1, P = R.P, k = token, mark = R.s + ':' + R.i + ':' + R.got;
  const alive = f => () => { if (k === token && R && !busy && R.s + ':' + R.i + ':' + R.got === mark) f(); }, at = (f, ms) => T.push(setTimeout(alive(f), ms + wait));
  clearT();
  if (demo && R.lv < 4) at(() => glow(true), 3000);
  at(() => { if (P.snds) hear(); else Sound.say(nowAsk()); const t = P.boxes ? $('choices') : $('tray'); if (t) { t.classList.add('peek'); T.push(setTimeout(() => t.classList.remove('peek'), 1800)); } }, 9000 * m);
  at(() => glow(demo && R.lv < 4), 15000 * m);
  at(hand, 20000 * m);
  if (!P.board) at(() => document.querySelectorAll('.card:not([data-ok]):not([data-keep]):not(.got)').forEach(c => c.classList.add('gone')), 34000 * m);
  at(function again() { hand(); T.push(setTimeout(alive(again), 12000)); }, 40000 * m);
}
const okCard = () => document.querySelector('.card[data-ok]');
function glow(free) { const c = okCard(); if (c) { c.style.animationDelay = ''; c.classList.add('hint'); } if (!free) R.helped = true; }
function hand() {
  const c = okCard(), h = $('hand'); if (!c) return; glow(R.i === 0 && R.lv < 4);
  const b = c.getBoundingClientRect(), x = b.left + b.width * .5, y = b.top + b.height * .5, at = (dx, dy, s = 1) => `translate(${x + dx - h.offsetWidth * .4}px,${y + dy}px) scale(${s})`;
  h.animate([{ opacity: 0, transform: at(90, 120) }, { opacity: 1, transform: at(40, 60), offset: .2 }, { opacity: 1, transform: at(0, 0), offset: .42 }, { opacity: 1, transform: at(0, 0, .84), offset: .5 }, { opacity: 1, transform: at(0, 0), offset: .58 }, { opacity: 1, transform: at(0, 0, .84), offset: .68 }, { opacity: 1, transform: at(0, 0), offset: .78 }, { opacity: 0, transform: at(60, 90) }], { duration: 3600, easing: 'ease-in-out' });
}

function touch(card) {
  if (busy || !R || card.classList.contains('gone') || card.classList.contains('got')) return;
  if (R.P.board) return tapBoard(card);
  const c = R.cards[+card.dataset.i], P = R.P, s = P.steps[R.s];
  if (!card.hasAttribute('data-ok')) {            // 틀려도 벌은 없다: 이름만 말하고 흐려진다
    if (card.classList.contains('off') && Date.now() - lastTouch < 900) return;
    hushHear(); Sound.play('tap'); card.style.animationDelay = ''; card.classList.remove('no'); void card.offsetWidth; card.classList.add('no', 'off');
    if (card.hasAttribute('data-keep')) setTimeout(() => card.classList.remove('off'), 900);   // 나중에 맞는 카드는 다시 밝아진다
    Sound.say(s.order && !P.boxes ? `${c.name || c.say}, 아직이에요` : c.say || c.name); R.miss++; idle(); if (R.miss > 1) glow(); return;
  }
  clearT(); hushHear(); Sound.hush(); Sound.play('ok'); $('hand').getAnimations().forEach(a => a.cancel());
  card.classList.remove('hint', 'off', 'no'); card.style.animationDelay = ''; card.removeAttribute('data-ok');
  const total = s.oks ? s.oks.length : 1; R.got++;
  if (total > 1) { card.classList.add('got'); card.insertAdjacentHTML('beforeend', `<span class="badge">${s.order && !P.boxes ? R.got : CHECK}</span>`); }
  if (R.got < total) {                            // 아직 더 찾을 것이 있다: 표시만 해 두고 이어 간다
    P.solve(c, R.s); if (!P.big && !P.show || P.first) $('scene').innerHTML = P.draw();
    document.querySelectorAll('.card.hint').forEach(x => x.classList.remove('hint'));
    if (s.order) { const n = [...document.querySelectorAll('.card[data-keep]')].find(x => R.cards[+x.dataset.i].at === R.got); n.removeAttribute('data-keep'); n.setAttribute('data-ok', ''); }
    if (s.asks) { R.ask = s.asks[R.got - 1]; $('ptext').textContent = R.ask; }
    if (R.helped || R.miss > 1) R.slip = true;
    Sound.say([c.reveal || c.name || c.label || '', s.asks && R.ask].filter(Boolean).join('. ') || '좋아요.'); R.helped = false; if (R.miss) R.slip = R.slip || R.miss > 1; idle(); return;
  }
  const pic = card.querySelector('.im .bills, .im .piece, .im .dial, .im .tp, .im img');
  win({ card, c, s, total, pic, from: (pic || card).getBoundingClientRect(), name: c.reveal || c.name || c.tag || c.label || '' });
}

const advance = () => { if (R.i < R.n - 1) { R.i++; problem(); } else finish(); };
// 문제 하나를 다 맞혔을 때: 난이도를 정하고, 보상을 보여 드리고, 다음으로 넘어간다
// 음식이 다 되면 완성된 음식 사진을 크게 차려 낸다
function serve(done) {
  const { src, name } = R.P.served, k = token, d = document.createElement('img'); d.className = 'platter'; d.src = src; d.alt = '';
  const go = () => { if (k !== token) return; document.body.append(d); Reward.hit({ from: $('scene').getBoundingClientRect(), node: d, name, color: OK, span: .74 }).then(() => { d.remove(); if (k !== token) return; $('scene').innerHTML = `<img class="served" src="${src}" alt="${name}"><span class="dish">${name}</span>`; done(); }); };
  (d.decode ? d.decode() : Promise.resolve()).then(go, go);
}
function win({ card, c, s, total, pic, from, name, finale, medley }) {
  const P = R.P; let sheet = null;
  // 여러 개를 찾는 문제는 마지막 것만이 아니라 찾은 것을 모두 모아 보여 드린다
  if (total > 1) { medley = R.cards.filter(x => x.ok).sort((x, y) => x.at - y.at).map(x => x.key); name = s.cheer || '모두 찾았어요'; }
  if (medley) { const n = medley.length; sheet = document.createElement('div'); sheet.className = 'medley'; const w = n === 4 ? 2 : n > 6 ? 4 : Math.min(n, 3); sheet.style.setProperty('--w', w); sheet.style.height = Math.ceil(n / w) * 460 / w * .94 + 'px'; sheet.innerHTML = medley.map(id => `<img src="${src(id)}" alt="">`).join(''); document.body.append(sheet); const b = $('choices').getBoundingClientRect(); from = new DOMRect(b.left + b.width * .35, b.top + b.height * .35, b.width * .3, b.height * .3); }
  busy = true; const idx = R.s, lastStep = idx === P.steps.length - 1, k = token; if (lastStep) R.passed = true;
  if (R.miss) R.dirty = true; if (R.helped || R.miss > 1) R.slip = true;
  if (lastStep) {                                  // 문제 하나를 혼자 힘으로 푸셨으면 한 단계 위로, 막히셨으면 한 단계 아래로
    const clean = !R.dirty && !R.slip;
    if (clean) { R.clean++; R.stuck = 0; } else { R.clean = 0; if (R.slip) R.stuck++; }
    if (R.clean >= (R.lv < 3 ? 1 : 2) && R.lv < R.hi) { R.next = R.lv + 1; R.clean = 0; } else if (R.stuck && R.lv > R.lo) { R.next = R.lv - 1; R.stuck = 0; }
    R.dirty = false;
  }
  if (card) { $('play').classList.add('solved'); card.classList.add('pick'); }
  let spoken = false, shown = false;
  let plated = false;
  const next = () => { if (!spoken || !shown || k !== token) return;
    if (dish && !plated) { plated = true; spoken = shown = false; $('ptext').textContent = P.end; Sound.play('done'); setTimeout(() => k === token && Sound.say(P.end, () => { spoken = true; next(); }), 500); return serve(() => setTimeout(() => { shown = true; next(); }, 2200)); }
    if (!lastStep) { R.s++; R.miss = 0; R.helped = false; step(); } else advance(); };
  // 보상: 맞힌 것이 가운데로 떠올라 꽃잎이 피고, 그다음 장면이 완성된다
  const dish = lastStep && P.served;               // 재료를 다 넣었으면 말도 둘로 나눠, 완성 사진과 함께 '다 됐어요'를 읽는다
  setTimeout(() => k === token && Sound.say([s.done, lastStep && !dish && P.end].filter(Boolean).join(' ') || '좋아요.', () => { spoken = true; next(); }), 350);
  Reward.hit({ from, node: sheet || pic, name, color: OK, span: sheet ? medley.length === 4 ? .5 : .57 : .45 }).then(() => {
    if (sheet) sheet.remove();
    if (k !== token) return;
    if (lastStep) Reward.plant($('bed').children[R.i]); P.solve(c, idx); if (finale) { $('choices').classList.add('full'); Reward.fall(2200); }
    if (P.big) { if (pic) pic.style.visibility = ''; if (P.boxes) $('choices').classList.add('open'); }
    else if (P.show && !P.first) { if (P.open) $('tray').classList.remove('hid'); } else $('scene').innerHTML = P.draw();
    if (!dish && (lastStep && P.end || s.done.length > 8)) $('ptext').textContent = seen(lastStep && P.end ? P.end : s.done);
    setTimeout(() => { shown = true; next(); }, dish ? 900 : lastStep ? 1900 : 700);
  });
  if (finale) return;
  if (sheet) return;
  if (P.big) { if (pic) pic.style.visibility = 'hidden'; } else if (total === 1) card.classList.add('used');
}

/* ── 한 판 끝: 꽃밭이 가득 피고 다음 놀이 두 가지 중에 고르시게 한다 ── */
function finish() {
  const id = lastAct = R.a.id; played[id] = (played[id] || 0) + 1; const last = Math.max(R.lo, (R.next || R.lv) - 1), mine = SETS.find(g => g.acts.includes(id));
  Sound.play('done'); view('end'); carry = last; $('end').classList.remove('pick');
  // 다른 묶음에서 하나씩, 서로 다른 놀이 둘을 권한다
  $('two').innerHTML = shuffle(SETS.filter(g => g !== mine)).map(g => shuffle(g.acts).sort((x, y) => (played[x] || 0) - (played[y] || 0))[0]).slice(0, 2).map(act).map(patch).join('');
  const k = token; Reward.garden($('end'), { ms: 4200 }); Reward.fall(5000);
  Sound.say('참 잘하셨어요. 꽃밭이 활짝 피었네요.');
  setTimeout(() => { if (k !== token) return; $('end').classList.add('pick'); Sound.say('다음에는 무엇을 해 볼까요?'); }, 5600);
}
const less = (x, y) => (played[x.id] || 0) - (played[y.id] || 0);

/* ── 손길 받기 ── */
const box = $('choices');
// 살짝 빗나가거나, 오래 누르거나, 밀어도 가장 가까운 카드를 만진 것으로 본다
$('play').addEventListener('pointerdown', e => {
  if (e.target.closest('.back')) return; e.preventDefault(); Sound.init();
  if (e.target.closest('#horn')) { if (!busy) idle(false, hear()); return; }
  if (e.target.closest('#prompt')) { if (!busy && R) { hushHear(); Sound.say(nowAsk()); idle(); } return; }
  if (laid && laid.drive) {
    if (busy || !e.target.closest('#choices')) return; const g = laid; $('hand').getAnimations().forEach(a => a.cancel()); hushHear(); Sound.hush(); Sound.play('tap'); box.querySelectorAll('.hint').forEach(x => x.classList.remove('hint')); idle();
    g.drive(e, { moved: () => { if (g === laid && !busy) idle(); }, rest: () => { if (g === laid && !busy) { aim(); idle(); } }, arrive: c => { if (g === laid && !busy) tapBoard(c, { k: 'ok', say: '도착했어요', card: c, full: true }); } });
    return;
  }
  let c = e.target.closest('.card');
  if (!c) { let best = 46; box.querySelectorAll('.card').forEach(k => { const b = k.getBoundingClientRect(), d = Math.hypot(Math.max(b.left - e.clientX, 0, e.clientX - b.right), Math.max(b.top - e.clientY, 0, e.clientY - b.bottom)); if (d < best) { best = d; c = k; } }); }
  if (c && !busy && laid && laid.drag && c.classList.contains('tile')) hold(c, e); else if (c) touch(c);
  if (laid && laid.glides) glide(e);
});
// 손가락을 떼지 않고 죽 지나가도 차례로 만진 것으로 친다(숫자 잇기)
function glide(e) {
  const g = laid, id = e.pointerId, move = v => { if (v.pointerId !== id || laid !== g || busy) return; const x = document.elementsFromPoint(v.clientX, v.clientY).find(n => n.classList && n.classList.contains('card')); if (x && g.glides(x)) touch(x); };
  const end = v => { if (v.pointerId !== id) return; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
}
// 조각은 살짝 만져도 되고, 끌어다 놓아도 된다
function hold(c, e) {
  const g = laid, x0 = e.clientX, y0 = e.clientY, svg = c.querySelector('svg'), id = e.pointerId, stage = $('play'); if (!svg) return; let far = false;
  const move = v => { if (v.pointerId !== id) return; const dx = v.clientX - x0, dy = v.clientY - y0; if (!far && Math.hypot(dx, dy) < 16) return; far = true; c.classList.add('held'); svg.style.transform = `translate(${dx}px,${dy}px) scale(1.15)`; };
  const end = v => { if (v.pointerId !== id) return; for (const [n, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) removeEventListener(n, f);
    const rect = svg.getBoundingClientRect(), ok = !busy && R && laid === g && v.type === 'pointerup'; svg.style.transform = ''; c.classList.remove('held');
    if (!ok) return; if (!far) touch(c); else tapBoard(c, g.drop(c, rect.left + rect.width / 2, rect.top + rect.height / 2, rect)); };
  for (const [n, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]]) addEventListener(n, f);
}
$('play').addEventListener('click', e => { if (e.detail) return; const c = e.target.closest('.card'); if (c) touch(c); else if (e.target.closest('#horn') && !busy) idle(false, hear()); else if (e.target.closest('#prompt') && !busy) Sound.say(nowAsk()); });
/* ── 뒤로 가기: 화면의 '뒤로' 버튼과 태블릿의 뒤로 가기가 똑같이 한 단계씩 돌아간다 ── */
let paused = null, armed = false, quiet = false;
const showing = id => $(id).classList.contains('on');
// 처음 화면이 아닐 때는 뒤로 가기를 한 번 받아 둘 자리를 만들어, 앱이 그냥 닫히지 않게 한다
function arm() {
  const top = showing('home') && !group && !showing('panel');
  try { if (!top && !armed) { history.pushState({ garden: 1 }, ''); armed = true; } else if (top && armed) { armed = false; quiet = true; history.back(); } } catch (e) {}
}
addEventListener('popstate', () => { if (quiet) { quiet = false; return; } armed = false; back(); arm(); });
function back() {
  if (paused) return resume();
  if (showing('panel')) { $('panel').classList.remove('on'); return arm(); }
  if (showing('play')) return pause();
  if (showing('src')) { home(group); $('panel').classList.add('on'); return arm(); }
  home(showing('end') ? group : null);
}
document.querySelectorAll('.back').forEach(b => b.addEventListener('click', back));
// 놀이 중에 뒤로를 누르면 잠깐 멈추고 묻는다. 실수로 눌러도 하던 것이 사라지지 않는다
function pause() {
  if (paused || !R) return; paused = { busy, level: S.level };
  if (busy) { token++; Reward.clear(); document.querySelectorAll('.medley, .bitfly, .platter').forEach(x => x.remove()); }
  clearT(); hushHear(); Sound.hush(); $('hand').getAnimations().forEach(a => a.cancel()); busy = true; showSettings(); $('pause').classList.add('on');
}
function resume() {
  const p = paused; paused = null; $('pause').classList.remove('on'); arm();
  if (S.level !== p.level) { const [lo, hi] = range(); Object.assign(R, { lo, hi, lv: Math.max(lo, Math.min(hi, R.lv)), next: 0, clean: 0, stuck: 0 }); return R.passed ? advance() : problem(); }
  if (p.busy) return R.passed ? advance() : problem(true);
  busy = false; Sound.say(nowAsk()); idle();
}
$('goOn').onclick = resume;
$('quit').onclick = () => { paused = null; $('pause').classList.remove('on'); home(group); };
for (const n of ['contextmenu', 'dragstart', 'gesturestart', 'dblclick']) document.addEventListener(n, e => { e.preventDefault(); });
$('play').addEventListener('touchmove', e => e.preventDefault(), { passive: false });

$('cloth').onclick = e => { const b = e.target.closest('[data-act]'), g = e.target.closest('[data-set]'); if (b) start(b.dataset.act); else if (g) home(SETS.find(x => x.id === g.dataset.set)); };
$('mix').onclick = () => { group = null; start(shuffle(ACTS).sort(less)[0].id); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.lv) S.level = d.lv; else if (d.setSlow) S.slow = d.setSlow === '1'; else if (d.setSound) { S.sound = d.setSound === '1'; Sound.on = S.sound; }
  else if (d.setVoice) { S.voice = Sound.voice = d.setVoice; if (!S.sound) S.sound = Sound.on = true; Sound.init(); Sound.say('안녕하세요. 이 목소리로 읽어 드릴게요.'); keep(); }   // 고르면 바로 들려 드린다
  else return;
  save(); showSettings();
});
// 고른 목소리를 조금씩 모두 받아 두어, 인터넷이 끊겨도 말이 나오게 한다(웹앱으로 깔았을 때만)
function keep() {
  const v = S.voice; if (v === 'device' || !navigator.serviceWorker || !navigator.serviceWorker.controller) return;
  (async () => { for (const n of VOICE_PACKS) { if (S.voice !== v) return; try { await (await fetch(`voice/${v}/${n}.js?v=${VOICE_ID}`)).arrayBuffer(); } catch (e) { return; } await new Promise(r => setTimeout(r, 300)); } })();
}
setTimeout(keep, 6000);
$('gear').onclick = () => { showSettings(); $('panel').classList.add('on'); arm(); };
$('panel').onclick = e => { if (e.target === $('panel')) back(); };
$('full').onclick = () => { const d = document, r = d.documentElement; try { const p = d.fullscreenElement ? d.exitFullscreen() : (r.requestFullscreen || r.webkitRequestFullscreen).call(r); p && p.catch && p.catch(() => {}); } catch (e) {} };
if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) $('fullRow').hidden = true;
$('two').onclick = e => { const b = e.target.closest('[data-act]'); if (b) start(b.dataset.act); };
$('again').onclick = () => start(lastAct);
$('openSrc').onclick = () => { $('panel').classList.remove('on'); view('src'); };
document.addEventListener('visibilitychange', () => { if (document.hidden) Sound.hush(); });
$('hand').src = PIC.hand;
$('flowerCredit').innerHTML = FLOWER_CREDITS.map(([a, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(a)}</a></li>`).join('');
$('soundCredit').innerHTML = SOUND_CREDITS.map(([n, t, a, l, u]) => `<li>${esc(n)}: <a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a> · ${esc(a)} · ${esc(l)}</li>`).join('');
$('credit').innerHTML = CREDITS.map(([t, a, l]) => `<li><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(t.replace(/ /g, '_'))}" target="_blank" rel="noopener">${esc(t)}</a> · ${esc(a)} · ${esc(l)}</li>`).join('');
home();
window.__app = { S, get R() { return R; }, get busy() { return busy; }, start, home, touch, step, PREP };   // 점검용
}
