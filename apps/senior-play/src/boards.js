// 퍼즐 놀이: 판이 다 찰 때까지 이어서 하는, 누구나 아는 놀이들. 한 번 만질 때마다 바로 결과가 보인다.
// 판(board)이 갖추는 것: cls, html(), start(판 요소), want() → 지금 만지면 맞는 카드들, tap(카드) → {k:'pick'|'ok'|'no'|'none', say, card, full}
// glides(카드): 손가락을 떼지 않고 지나가기만 해도 만진 것으로 칠 카드인가 / drive(손길, …): 손가락을 줄곧 따라 움직이는 판(길 찾기)
const Boards = h => {
  let serial = 0;                                  // 조각 모양 이름이 서로 겹치지 않게
  const { src, nm, shuffle, one, HAN, alike, josa } = h;
  const img = (id, cls = '') => `<img class="${cls}" src="${src(id)}" alt="">`;
  // 서로 헷갈리지 않는 사진 n개
  const apart = (pool, n, ok = () => true) => { const out = []; for (const x of shuffle(pool)) if (out.length < n && !out.includes(x) && !out.some(y => alike(x, y)) && ok(x)) out.push(x); return out; };
  const things = Object.keys(GROUPS).filter(g => g !== 'etc' && g !== 'grocery').flatMap(g => Object.keys(GROUPS[g])), solid = things.filter(id => !h.BOXED.includes(id));
  const kind = id => Object.keys(GROUPS).find(g => id in GROUPS[g]);

  /* ── 빈자리에 끼우기: 사진 퍼즐, 모양 끼우기, 조각 그림, 똑같이 만들기가 함께 쓰는 틀 ──
     반짝이는 자리에 맞는 조각을 만지면 날아가 끼워진다. 끌어다 제자리에 놓아도 된다.
     W,H 판 크기 / holes [{x,y,w,h,key}] / hole(i) 빈자리 테두리(d) / face(key, 이름) 조각 그림 / size(key) 조각 크기 / show 한 번에 보여 줄 조각 수
     extra 맞는 자리가 없는 조각 / palette 써도 없어지지 않는 조각들 / fixed 처음부터 놓여 있는 자리 / under 판 바닥 그림 / side 옆에 둘 본보기 */
  function fit(o) {
    const { W, H, holes } = o, uid = 'j' + (++serial), N = holes.length, placed = new Set(o.fixed || []), keys = [...new Set(holes.map(t => t.key).concat(o.extra || [], o.palette || []))];
    const next = () => holes.findIndex((_, i) => !placed.has(i)); let root, lead = next();
    // 조각 둘레에 여백 P를 두어, 튀어나온 꼭지와 테두리까지 그림 칸 안에 들어오게 한다. 칸 밖으로 나가면 아이패드에서 끌 때 잘리거나 자국이 남는다
    const P = o.pad || 5, tile = (k, tag) => { const [w, h] = o.size(k); return `<svg viewBox="${-P} ${-P} ${w + 2 * P} ${h + 2 * P}" aria-hidden="true">${o.face(k, uid + tag)}</svg>`; };
    const inner = (k, a) => { const [w] = o.size(k), z = a.width / (w + 2 * P); return { left: a.left + P * z, top: a.top + P * z, width: w * z }; };
    // 접시의 조각은 판에 놓일 크기 그대로 보여 주고, 접시보다 크면 그만큼만 줄인다
    const scale = () => { const z = root.querySelector('.puz').getBoundingClientRect().width / W; slots.forEach((k, s) => { const e = slotEl(s); if (k === null || !e) return; const [w, h] = o.size(k), t = Math.min(z, e.clientWidth / w, e.clientHeight / h), v = e.querySelector('svg'); v.style.width = (w + 2 * P) * t + 'px'; v.style.height = (h + 2 * P) * t + 'px'; v.style.margin = -P * t + 'px'; }); };
    let bank = shuffle(holes.filter((_, i) => !placed.has(i)).map(t => t.key).concat(o.extra || [])), slots = [];
    // 빈 접시를 채운다. 지금 필요한 조각은 언제나 보이게 한다
    const refill = s => { const k = lead < 0 ? null : holes[lead].key, i = k !== null && !slots.includes(k) ? bank.indexOf(k) : 0; slots[s] = bank.length ? bank.splice(Math.max(0, i), 1)[0] : null; };
    if (o.palette) slots = o.palette.slice(); else { slots = Array(Math.min(o.show, bank.length)).fill(null); slots.forEach((_, s) => refill(s)); slots = shuffle(slots); }
    const M = Math.max(W, H) * .07;                // 판 둘레 여백: 가장자리 자리의 불빛과 별빛이 잘리지 않게
    const slotEl = s => root.querySelector(`[data-i="${s}"]`), n = slots.length;
    // 지금 채울 자리: 맨 위에 불빛을 얹어 켜졌다 꺼졌다 하고, 둘레에서 별빛이 반짝인다
    const twinkle = () => { const g = root.querySelector('.glint'); if (+g.dataset.p === lead) return; g.dataset.p = lead; if (lead < 0) { g.innerHTML = ''; return; }
      const t = holes[lead], z = Math.max(W, H) / 400 * 17, ray = 'M0 -1L.2 -.2L1 0L.2 .2L0 1L-.2 .2L-1 0L-.2 -.2Z';
      g.innerHTML = `<path class="lamp" d="${o.hole(lead)}"/>` + [[.04, .06, 1], [.97, .2, .75], [.9, .97, 1.1], [.08, .88, .7]].map(([x, y, s], i) => `<g transform="translate(${t.x + t.w * x} ${t.y + t.h * y}) scale(${z * s})"><path class="spark" d="${ray}" style="animation-delay:${i * .28}s"/></g>`).join(''); };
    const paint = () => { twinkle(); root.querySelectorAll('.spot').forEach(e => { const i = +e.dataset.p, t = holes[i]; e.classList.toggle('now', i === lead); if (placed.has(i) && !e.dataset.done) { e.dataset.done = 1; e.classList.add('in'); e.innerHTML = `<g transform="translate(${t.x} ${t.y})">${o.face(t.key, uid + 'b' + i)}</g>`; } if (o.mirror) root.querySelectorAll('.echo').forEach(x => x.classList.toggle('now', +x.dataset.p === lead)); }); };
    const put = (s, i, from) => {
      const k = slots[s], t = holes[i], e = slotEl(s), a = inner(k, from || e.querySelector('svg').getBoundingClientRect()), b0 = root.querySelector('.puz').getBoundingClientRect(), z = b0.width / W, b = { left: b0.left + t.x * z, top: b0.top + t.y * z, width: t.w * z };
      const fly = document.createElement('div'), [w, h] = o.size(k); fly.className = 'fly bitfly'; fly.innerHTML = `<svg viewBox="${-P} ${-P} ${w + 2 * P} ${h + 2 * P}" style="width:${(w + 2 * P) / w * 100}%;margin:${-P / w * 100}% 0 0 ${-P / w * 100}%">${o.face(k, uid + 'f')}</svg>`; Object.assign(fly.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px' }); document.body.append(fly);
      placed.add(i); lead = next(); if (!o.palette) { slots[s] = null; e.classList.add('gone0'); refill(s); if (slots[s] !== null) { e.innerHTML = tile(slots[s], 't' + s + '-' + placed.size); e.classList.remove('gone0'); scale(); } }
      const land = () => { fly.remove(); if (root.isConnected) paint(); }, go = fly.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' }); go.onfinish = land; go.oncancel = land;
      root.querySelectorAll('.spot.now').forEach(x => x.classList.remove('now')); { const g = root.querySelector('.glint'); g.innerHTML = ''; g.dataset.p = ''; } const full = lead < 0; return { k: 'ok', say: full ? '' : o.name ? o.name(k) : '딱 맞아요', card: e, full };
    };
    const at = (x, y) => { const b = root.querySelector('.puz').getBoundingClientRect(), u = (x - b.left) / b.width * W, v = (y - b.top) / b.height * H; let best = -1, far = 1e9; holes.forEach((t, i) => { const d = Math.hypot(t.x + t.w / 2 - u, t.y + t.h / 2 - v); if (d < far && d < Math.max(t.w, t.h) * .62) { far = d; best = i; } }); return best; };
    const no = (k, e) => ({ k: 'no', say: o.name ? `${o.name(k)}, 여기는 아니에요` : '여기가 아니에요', card: e });
    return {
      cls: `pz s${n > 6 ? n > 9 ? 12 : 9 : n > 4 ? 6 : n} ${o.cls || ''}`, ask: o.ask, title: o.title, done: o.done, finalName: o.finalName, final: () => root.querySelector(o.whole ? '.whole' : '.felt'),
      html: () => `<div class="puz" style="--ar:${W / H}"><svg class="felt" viewBox="${-M} ${-M} ${W + 2 * M} ${H + 2 * M}" style="left:${-M / W * 100}%;top:${-M / H * 100}%;width:${(W + 2 * M) / W * 100}%;height:${(H + 2 * M) / H * 100}%" aria-hidden="true">${o.under || ''}${holes.map((_, i) => `<g class="spot" data-p="${i}"><path d="${o.hole(i)}" ${o.tint ? `style="stroke:${o.tint(i)}"` : ''}/></g>`).join('')}<g class="glint"></g></svg>${o.whole ? `<img class="whole" src="${o.whole}" alt="">` : ''}</div><div class="side">${o.side ? `<figure class="model">${o.side}</figure>` : ''}<div class="bits">${slots.map((k, s) => `<button class="card tile" data-i="${s}" aria-label="${o.name ? o.name(k) : '조각'}" style="animation-delay:${s * .05}s">${tile(k, 't' + s)}</button>`).join('')}</div></div>`,
      start(x) { root = x; paint(); scale(); }, resize: () => scale(), want: () => { const s = lead < 0 ? -1 : slots.indexOf(holes[lead].key); return s < 0 ? [] : [slotEl(s)]; },
      tap(e) { const s = +e.dataset.i, k = slots[s]; if (k === null) return { k: 'none' }; return k === holes[lead].key ? put(s, lead) : no(k, e); },
      drag: true, drop(e, x, y, rect) { const s = +e.dataset.i, k = slots[s], i = at(x, y); if (k === null || i < 0 || placed.has(i)) return { k: 'none' }; return holes[i].key === k ? put(s, i, rect) : no(k, e); }
    };
  }

  /* ── 색과 모양 ── */
  const COLOR = { red: '#d8322a', yellow: '#f5bf14', blue: '#2768c4', green: '#2f9448', purple: '#7a46ad', orange: '#ee7d20', pink: '#ec7ba4', sky: '#6bbbe6', white: '#fdfaf2' }, HUE = { red: '빨간', yellow: '노란', blue: '파란', green: '초록', purple: '보라', orange: '주황', pink: '분홍', sky: '하늘색', white: '하얀' };
  const poly = (n, r = 48, a = -90) => 'M' + Array.from({ length: n }, (_, i) => { const t = (a + i * 360 / n) * Math.PI / 180; return `${(50 + Math.cos(t) * r).toFixed(1)} ${(50 + Math.sin(t) * r).toFixed(1)}`; }).join('L') + 'Z';
  const star = 'M' + Array.from({ length: 10 }, (_, i) => { const t = (-90 + i * 36) * Math.PI / 180, r = i % 2 ? 21 : 50; return `${(50 + Math.cos(t) * r).toFixed(1)} ${(52 + Math.sin(t) * r).toFixed(1)}`; }).join('L') + 'Z';
  const round = (rx, ry = rx) => `M${50 - rx} 50A${rx} ${ry} 0 1 1 ${50 + rx} 50A${rx} ${ry} 0 1 1 ${50 - rx} 50Z`;
  const SHAPE = {   // 100×100 안에 그린 모양: [이름, 테두리]
    circle: ['동그라미', round(46)], square: ['네모', 'M7 7H93V93H7Z'], triangle: ['세모', 'M50 6L96 90H4Z'], star: ['별', star], heart: ['하트', 'M50 92C-14 50 8 6 34 8C44 9 50 18 50 25C50 18 56 9 66 8C92 6 114 50 50 92Z'],
    flower: ['꽃', 'M' + Array.from({ length: 5 }, (_, i) => { const p = t => `${(50 + Math.cos(t) * 25).toFixed(1)} ${(50 + Math.sin(t) * 25).toFixed(1)}`, a = (-126 + i * 72) * Math.PI / 180, b = a + 72 * Math.PI / 180; return `${i ? 'L' : ''}${p(a)}A19 19 0 1 1 ${p(b)}`; }).join('') + 'Z'], moon: ['초승달', 'M66 5A46 46 0 1 0 66 95A54 54 0 0 1 66 5Z'], cross: ['열십자', 'M34 5H66V34H95V66H66V95H34V66H5V34H34Z'],
    diamond: ['마름모', 'M50 3L90 50L50 97L10 50Z'], hexagon: ['육각형', poly(6)], pentagon: ['오각형', poly(5, 49)], octagon: ['팔각형', poly(8, 49, 22.5)], oval: ['달걀 모양', round(33, 47)], half: ['반달', 'M3 68A47 47 0 0 1 97 68Z'], bar: ['길쭉한 네모', 'M27 3H73V97H27Z'], arrow: ['화살표', 'M50 4L94 50H70V96H30V50H6Z']
  };
  const paintIn = (d, c, extra = '') => `<path d="${d}" fill="${COLOR[c]}" stroke="#0003" stroke-width="2.4" stroke-linejoin="round"/>${extra}`;
  const wood = (W, H) => `<rect width="${W}" height="${H}" rx="14" fill="#d9a862"/>${Array.from({ length: 7 }, (_, i) => `<path d="M0 ${H * (i + .6) / 7}Q${W * .3} ${H * (i + .3) / 7} ${W * .55} ${H * (i + .7) / 7}T${W} ${H * (i + .5) / 7}" fill="none" stroke="#b98341" stroke-opacity=".45" stroke-width="2"/>`).join('')}`;
  // 조각 그림: [이름, 가로, 세로, [[색, 꼭짓점들…]…]]. 조각들은 서로 겹치지 않고 맞닿는다
  const PIECES = {
    1: [['집', 100, 100, [['red', '0,50 50,0 100,50'], ['yellow', '12,50 88,50 88,100 12,100']]], ['아이스크림', 80, 110, [['pink', '10,40 20,10 40,0 60,10 70,40'], ['orange', '10,40 70,40 40,110']]], ['배', 110, 100, [['yellow', '50,0 50,60 5,60'], ['sky', '56,14 100,60 56,60'], ['blue', '0,66 110,66 88,100 22,100']]], ['나무', 90, 110, [['green', '45,0 90,75 0,75'], ['orange', '34,75 56,75 56,110 34,110']]]],
    2: [['물고기', 120, 80, [['orange', '30,40 60,8 60,72'], ['yellow', '60,8 100,40 60,72'], ['red', '0,10 30,40 0,70']]], ['소나무', 90, 120, [['green', '45,0 72,36 18,36'], ['green', '45,36 80,70 10,70'], ['green', '45,70 90,102 0,102'], ['orange', '36,102 54,102 54,120 36,120']]], ['트럭', 130, 80, [['blue', '0,10 80,10 80,60 0,60'], ['red', '84,26 108,26 130,44 130,60 84,60'], ['purple', '14,60 34,60 34,80 14,80'], ['purple', '94,60 114,60 114,80 94,80']]], ['꽃', 90, 120, [['pink', '45,0 65,20 45,40 25,20'], ['pink', '25,20 45,40 25,60 5,40'], ['pink', '65,20 85,40 65,60 45,40'], ['green', '40,62 50,62 50,120 40,120']]]],
    3: [['로켓', 100, 130, [['red', '50,0 72,34 28,34'], ['sky', '28,34 72,34 72,70 28,70'], ['blue', '28,70 72,70 72,104 28,104'], ['orange', '28,70 28,104 0,104'], ['orange', '72,70 100,104 72,104'], ['yellow', '34,104 66,104 50,130']]], ['고양이', 120, 120, [['orange', '10,0 34,20 10,40'], ['orange', '70,0 70,40 46,20'], ['yellow', '10,40 34,20 46,20 70,40 40,66'], ['red', '40,66 70,40 96,84 40,84'], ['orange', '40,84 60,84 60,120 40,120'], ['orange', '76,84 96,84 96,120 76,120']]], ['기와집', 130, 100, [['purple', '20,0 110,0 130,36 0,36'], ['white', '12,36 44,36 44,84 12,84'], ['orange', '44,36 86,36 86,84 44,84'], ['white', '86,36 118,36 118,84 86,84'], ['green', '4,84 126,84 126,100 4,100']]], ['오리', 130, 100, [['yellow', '30,6 58,6 58,36 30,36'], ['orange', '30,14 30,30 8,22'], ['yellow', '34,36 58,36 58,60 34,60'], ['yellow', '34,60 118,60 96,92 50,92'], ['green', '62,58 96,36 118,58']]]],
    4: [['성', 130, 120, [['red', '17,0 34,30 0,30'], ['red', '113,0 130,30 96,30'], ['yellow', '3,30 31,30 31,80 3,80'], ['yellow', '99,30 127,30 127,80 99,80'], ['sky', '31,46 99,46 99,80 31,80'], ['yellow', '3,80 50,80 50,120 3,120'], ['purple', '50,80 80,80 80,120 50,120'], ['yellow', '80,80 127,80 127,120 80,120']]], ['기차', 160, 90, [['red', '0,20 44,20 44,66 0,66'], ['blue', '50,30 100,30 100,66 50,66'], ['blue', '106,30 156,30 156,66 106,66'], ['yellow', '8,0 28,0 28,20 8,20'], ['purple', '6,66 24,66 24,86 6,86'], ['purple', '64,66 84,66 84,86 64,86'], ['purple', '122,66 142,66 142,86 122,86']]], ['나비', 130, 110, [['pink', '58,50 6,0 0,44'], ['orange', '58,50 0,44 20,72'], ['purple', '58,54 20,72 34,108'], ['pink', '72,50 124,0 130,44'], ['orange', '72,50 130,44 110,72'], ['purple', '72,54 110,72 96,108'], ['green', '60,30 70,30 70,96 60,96']]], ['돛단배', 140, 120, [['white', '64,0 64,38 34,38'], ['sky', '64,38 64,78 8,78 34,38'], ['white', '72,10 72,44 98,44'], ['sky', '72,44 98,44 126,78 72,78'], ['red', '0,84 46,84 46,116 22,116'], ['yellow', '46,84 94,84 94,116 46,116'], ['red', '94,84 140,84 118,116 94,116']]]],
    5: [['해바라기', 130, 150, [['yellow', '65,0 81,28 49,28'], ['yellow', '27,16 49,28 33,44'], ['yellow', '103,16 97,44 81,28'], ['orange', '49,28 81,28 97,44 97,64 81,80 49,80 33,64 33,44'], ['yellow', '33,44 33,64 5,54'], ['yellow', '97,44 125,54 97,64'], ['yellow', '33,64 49,80 27,92'], ['yellow', '97,64 103,92 81,80'], ['yellow', '49,80 81,80 65,108'], ['green', '61,108 69,108 69,150 61,150'], ['green', '61,146 22,118 61,124']]], ['한옥', 170, 110, [['purple', '30,0 85,0 85,34 0,34'], ['purple', '85,0 140,0 170,34 85,34'], ['white', '14,34 42,34 42,62 14,62'], ['orange', '42,34 70,34 70,90 42,90'], ['white', '70,34 100,34 100,62 70,62'], ['orange', '100,34 128,34 128,90 100,90'], ['white', '128,34 156,34 156,62 128,62'], ['yellow', '14,62 42,62 42,90 14,90'], ['yellow', '70,62 100,62 100,90 70,90'], ['yellow', '128,62 156,62 156,90 128,90'], ['green', '4,90 58,90 58,106 4,106'], ['green', '58,90 112,90 112,106 58,106'], ['green', '112,90 166,90 166,106 112,106']]], ['거북이', 160, 100, [['green', '40,40 60,12 80,40'], ['yellow', '60,12 100,12 80,40'], ['green', '100,12 120,40 80,40'], ['yellow', '40,40 80,40 60,68'], ['green', '80,40 100,68 60,68'], ['yellow', '80,40 120,40 100,68'], ['orange', '120,40 150,28 150,54'], ['orange', '40,40 48,52 16,52'], ['orange', '60,68 72,68 66,92 48,92'], ['orange', '88,68 100,68 112,92 94,92']]]]
  };
  const pts = s => s.split(' ').map(p => p.split(',').map(Number)), toPath = P => 'M' + P.map(p => p.join(' ')).join('L') + 'Z';
  // 100×100 모양을 판 위의 자리로 옮긴다. 대문자 명령만 쓰는 테두리라 숫자만 밀면 된다
  const shift = (d, x, y) => d.replace(/([MLHVCAQZ])([^MLHVCAQZ]*)/g, (_, c, s) => { const n = s.trim() ? s.trim().split(/[ ,]+/).map(Number) : [], out = c === 'H' ? n.map(v => v + x) : c === 'V' ? n.map(v => v + y) : c === 'A' ? n.map((v, i) => i % 7 === 5 ? v + x : i % 7 === 6 ? v + y : v) : n.map((v, i) => v + (i % 2 ? y : x)); return c + out.join(' '); });

  return {
    // 사진 퍼즐
    jig(q, lv, at) {
      const grid = ['a', 'b', 'b', 'c', 'd'][lv - 1], [c, r] = { a: [2, 2], b: [3, 2], c: [3, 3], d: [4, 3] }[grid], list = PUZZLES[grid], pic = list[at % list.length], W = 400, H = 300, w = W / c, hh = H / r, k = Math.min(w, hh), ghost = lv < 3;
      // 조각 테두리: 이웃한 두 조각의 볼록과 오목이 꼭 맞물린다
      const way = (x0, y0, x1, y1, s) => { const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, P = (t, o) => `${(x0 + ux * L * .5 + ux * t * k + uy * o * k * s).toFixed(1)} ${(y0 + uy * L * .5 + uy * t * k - ux * o * k * s).toFixed(1)}`; return s ? `L${P(-.12, 0)}C${P(-.05, 0)} ${P(-.07, .04)} ${P(-.09, .07)}C${P(-.16, .2)} ${P(.16, .2)} ${P(.09, .07)}C${P(.07, .04)} ${P(.05, 0)} ${P(.12, 0)}L${x1} ${y1}` : `L${x1} ${y1}`; };
      const sign = (y, x) => (x + y) % 2 ? 1 : -1, path = i => { const x = i % c, y = i / c | 0, X = x * w, Y = y * hh; return `M${X} ${Y}` + way(X, Y, X + w, Y, y ? sign(y - 1, x) : 0) + way(X + w, Y, X + w, Y + hh, x < c - 1 ? sign(y, x) : 0) + way(X + w, Y + hh, X, Y + hh, y < r - 1 ? -sign(y, x) : 0) + way(X, Y + hh, X, Y, x ? -sign(y, x - 1) : 0) + 'Z'; };
      return fit({ W, H, holes: Array.from({ length: c * r }, (_, i) => ({ x: i % c * w, y: (i / c | 0) * hh, w, h: hh, key: i })), hole: path, size: () => [w, hh], pad: k * .2 + 3, show: [2, 3, 6, 9, 12][lv - 1], whole: SCENE(pic), finalName: PLACES[pic],
        face: (i, id) => `<g transform="translate(${-(i % c) * w} ${-(i / c | 0) * hh})"><clipPath id="${id}"><path d="${path(i)}"/></clipPath><image href="${SCENE(pic)}" width="${W}" height="${H}" preserveAspectRatio="none" clip-path="url(#${id})"/><path d="${path(i)}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></g>`,
        under: ghost ? `<image class="faint" href="${SCENE(pic)}" width="${W}" height="${H}" preserveAspectRatio="none"/>` : '', side: ghost ? '' : `<img src="${SCENE(pic)}" alt="">`, ask: '반짝이는 빈칸에 들어갈 조각은 어느 것일까요?', done: `${PLACES[pic]}, 사진이 완성됐어요.` });
    },

    // 모양 끼우기: 나무판 구멍에 같은 모양 조각을 끼운다
    peg(q, lv) {
      const n = [2, 3, 4, 6, 8][lv - 1], easy = ['circle', 'square', 'triangle', 'star', 'heart', 'flower', 'moon', 'cross'], alikes = ['square', 'diamond', 'hexagon', 'pentagon', 'octagon', 'circle', 'oval', 'bar', 'half', 'triangle', 'arrow', 'cross'];
      const all = shuffle(lv < 4 ? easy : lv < 5 ? easy.concat('diamond', 'half', 'arrow', 'hexagon') : alikes), ids = all.slice(0, n), extra = all.slice(n, n + [0, 0, 0, 1, 2][lv - 1]), cs = shuffle(['red', 'yellow', 'blue', 'green', 'purple', 'orange', 'pink', 'sky']), mono = lv > 3 && one(['red', 'blue', 'green', 'purple']);
      const hue = {}; ids.concat(extra).forEach((id, i) => { hue[id] = mono || cs[i % cs.length]; }); const c = [2, 3, 2, 3, 4][lv - 1], r = Math.ceil(n / c), W = c * 130 + 20, H = r * 130 + 20, holes = ids.map((id, i) => ({ x: 25 + i % c * 130, y: 25 + (i / c | 0) * 130, w: 100, h: 100, key: id }));
      return fit({ cls: 'peg', W, H, holes, extra, show: 12, size: () => [100, 100], hole: i => shift(SHAPE[holes[i].key][1], holes[i].x, holes[i].y), tint: lv < 3 ? i => COLOR[hue[holes[i].key]] : null, face: k => paintIn(SHAPE[k][1], hue[k], `<path d="${SHAPE[k][1]}" fill="#fff" fill-opacity=".22" transform="translate(12 10) scale(.72)"/>`), name: k => SHAPE[k][0], under: wood(W, H), ask: '반짝이는 구멍에 맞는 모양은 어느 것일까요?', done: '모양을 모두 끼우셨어요.', finalName: '' });
    },

    // 조각 그림: 세모와 네모를 맞춰 그림을 만든다
    pieces(q, lv, at) {
      const [name, w, hh, P] = PIECES[lv][at % PIECES[lv].length], z = 400 / w, G = P.map(([c, s]) => { const p = pts(s).map(([x, y]) => [x * z, y * z]), xs = p.map(a => a[0]), ys = p.map(a => a[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, abs: toPath(p), d: toPath(p.map(a => [+(a[0] - x).toFixed(1), +(a[1] - y).toFixed(1)])), c }; });
      const holes = G.map(g => ({ x: g.x, y: g.y, w: g.w, h: g.h, key: g.c + g.d })), by = {}; G.forEach(g => { by[g.c + g.d] = g; });
      return fit({ cls: 'pcs', W: 400, H: hh * z, holes, show: 12, size: k => [by[k].w, by[k].h], hole: i => G[i].abs, tint: lv < 3 ? i => COLOR[G[i].c] : null, face: k => `<path d="${by[k].d}" fill="${COLOR[by[k].c]}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`, ask: '반짝이는 자리에 맞는 조각은 어느 것일까요? 무엇이 될까요?', title: '반짝이는 자리에 맞는 조각은 어느 것일까요?', done: `${josa(name)}.`, finalName: name });
    },

    // 똑같이 만들기: 본보기와 똑같이 색 조각을 채운다
    copy(q, lv) {
      const [c, r, n] = [[2, 1, 2], [2, 2, 3], [3, 2, 4], [3, 3, 4], [4, 4, 5]][lv - 1], cs = shuffle(['red', 'yellow', 'blue', 'green', 'purple', 'pink']), two = lv > 3;
      // 4단계부터는 두 색이 비스듬히 만나는 조각이 섞인다
      const kinds = Array.from({ length: n }, (_, i) => two && i > 1 ? `${cs[0]}/${cs[1]}/${i % 2 ? 90 : 0}${i > 3 ? 'x' : ''}` : cs[i]); let cells = [];
      if (lv < 5) { do cells = Array.from({ length: c * r }, () => one(kinds)); while (new Set(cells).size < Math.min(n, 2) + (lv > 2)); }
      else { const m = [0, 1, 2, 3].map(() => shuffle(kinds)); cells = Array.from({ length: 16 }, (_, i) => { const x = i % 4, y = i / 4 | 0; return m[Math.min(y, 3 - y)][Math.min(x, 3 - x)]; }); }
      const face = k => { const [a, b, t] = k.split('/'), turn = b ? parseInt(t) + (t.endsWith('x') ? 180 : 0) : 0; return b ? `<g transform="rotate(${turn} 50 50)"><path d="M0 0H100V100H0Z" fill="${COLOR[a]}"/><path d="M0 0H100L0 100Z" fill="${COLOR[b]}"/></g><path d="M1 1H99V99H1Z" fill="none" stroke="#fff" stroke-width="3"/>` : `<path d="M1 1H99V99H1Z" fill="${COLOR[a]}" stroke="#fff" stroke-width="3"/>`; };
      const holes = cells.map((k, i) => ({ x: i % c * 100, y: (i / c | 0) * 100, w: 100, h: 100, key: k })), fixed = lv > 4 ? [0, 3, 5, 6, 9, 10, 12, 15] : [];
      return fit({ cls: 'copy', W: c * 100, H: r * 100, holes, fixed, palette: [...new Set(kinds)], mirror: true, size: () => [100, 100], hole: i => `M${holes[i].x + 2} ${holes[i].y + 2}h96v96h-96Z`, face, name: k => k.includes('/') ? '두 가지 색 조각' : `${HUE[k]}색`,
        side: `<svg viewBox="-4 -4 ${c * 100 + 8} ${r * 100 + 8}" aria-hidden="true">${holes.map((t, i) => `<g transform="translate(${t.x} ${t.y})">${face(t.key)}</g>`).join('')}${lv < 4 ? holes.map((t, i) => `<path class="echo" data-p="${i}" d="M${t.x + 3} ${t.y + 3}h94v94h-94Z"/>`).join('') : ''}</svg><figcaption>본보기</figcaption>`, ask: '본보기와 똑같이 만들어 보세요. 반짝이는 자리에는 무슨 색일까요?', title: '본보기와 똑같이 만들어 보세요.', done: '똑같이 만드셨어요.', finalName: '' });
    },

    // 무늬 맞추기: 되풀이되는 무늬에서 빠진 조각을 찾는다(판이 아니라 카드 고르기)
    plain: {
      pattern(q, lv) {
        const S = shuffle(['circle', 'square', 'triangle', 'star', 'heart', 'flower', 'diamond', 'moon']), C = shuffle(['red', 'yellow', 'blue', 'green', 'purple', 'orange']), t = (s, c, n = 1) => `${s}/${c}/${n}`;
        const draw = k => { const [s, c, n] = k.split('/'), p = { 1: [[0, 0, 1]], 2: [[2, 26, .48], [50, 26, .48]], 3: [[26, 2, .48], [2, 50, .48], [50, 50, .48]] }[n]; return `<svg class="tp" viewBox="-6 -6 112 112" aria-hidden="true">${p.map(([x, y, z]) => `<g transform="translate(${x} ${y}) scale(${z})">${paintIn(SHAPE[s][1], c)}</g>`).join('')}</svg>`; };
        const say = k => { const [s, c, n] = k.split('/'); return `${HUE[c]} ${SHAPE[s][0]}${n > 1 ? '\u2005' + HAN[n] + ' 개' : ''}`; }, card = k => ({ key: k, html: draw(k), name: '', say: say(k), label: say(k) }); let cells, hole, no, cols;
        const [a, b, c] = [t(S[0], C[0]), t(S[1], C[1]), t(S[2], C[2])];
        if (lv === 1) { cells = [a, b, a, b]; hole = 3; no = [t(S[2], C[2])]; }
        else if (lv === 2) { cells = one([[a, b, a, b, a, b], [a, a, b, a, a, b]]); hole = 5; no = [a, c]; }
        else if (lv === 3) { cells = one([[a, b, c, a, b, c], [a, a, b, b, a, a, b, b].slice(0, 7), [a, b, b, a, b, b]]); hole = cells.length - 1 - (Math.random() < .4 ? 1 : 0); const ok = cells[hole], [s, k] = ok.split('/'); no = [a, b, c, t(s, C[3])].filter(x => x !== ok).slice(-3); }
        else { cols = 3; cells = Array.from({ length: 9 }, (_, i) => { const x = i % 3, y = i / 3 | 0; return lv < 5 ? t(S[y], C[x]) : t(S[(x + y) % 3], C[y], x + 1); }); hole = lv < 5 ? 8 : one([4, 7, 8]); const [s, k, n] = cells[hole].split('/'), O = x => x === s ? S[0] === s ? S[1] : S[0] : s, oc = C.find(x => x !== k), on = n % 3 + 1;
          no = lv < 5 ? [t(S[0], k), t(s, C[0]), t(S[1], C[1])] : [t(O(s), k, n), t(s, oc, n), t(s, k, on), t(O(s), k, on), t(s, oc, on)]; }
        let ok = false; const ans = cells[hole];
        return { all: true, pale: true, steps: [{ ask: '빈자리에 들어갈 무늬는 어느 것일까요?', ok: card(ans), no: shuffle([...new Set(no)].filter(x => x !== ans)).map(card), done: say(ans) + '.' }], solve() { ok = true; },
          draw: () => `<div class="quilt ${cols ? 'q3' : ''}" style="--w:${cols || cells.length}">${cells.map((k, i) => i === hole && !ok ? '<span class="miss">?</span>' : `<span>${draw(k)}</span>`).join('')}</div>` };
      }
    },

    // 카드 뒤집기: 잠깐 보여 드린 뒤 덮고, 같은 그림 두 장을 찾는다
    flip(q, lv) {
      const n = [2, 3, 4, 6, 8][lv - 1], ids = apart(things, n - 1, x => !alike(x, q.ans) && x !== q.ans).concat(q.ans), cells = shuffle(ids.concat(ids)); let root, open = null, wait = 0;
      const el = i => root.querySelector(`[data-i="${i}"]`), free = () => cells.map((_, i) => i).filter(i => !el(i).classList.contains('got'));
      return { cls: `flip f${n * 2}`, peek: 2400 + n * 900, medley: ids, finalName: '짝을 다 맞췄어요', ask: '같은 그림 두 장을 찾아보세요.', done: '짝을 모두 찾으셨어요.',
        html: () => cells.map((id, i) => `<button class="card" data-i="${i}" style="animation-delay:${i * .04}s" aria-label="덮은 카드"><span class="im"><div class="box">${img(id)}<div class="lid" style="background-image:url(${Reward.sheet})"></div></div></span></button>`).join(''),
        start(r) { root = r; },
        want() { return (open === null ? free().slice(0, 1) : free().filter(i => i !== open && cells[i] === cells[open])).map(el); },
        tap(c) { const i = +c.dataset.i; if (i === open || Date.now() < wait) return { k: 'none' };
          c.classList.add('up'); if (open === null) { open = i; return { k: 'pick', say: nm(cells[i]) }; }
          const a = el(open), same = cells[i] === cells[open]; open = null;
          if (!same) { wait = Date.now() + 1500; setTimeout(() => [a, c].forEach(x => { if (!x.classList.contains('got')) x.classList.remove('up'); }), 1500); return { k: 'no', soft: true, say: nm(cells[i]), card: c }; }
          a.classList.add('got'); c.classList.add('got'); return { k: 'ok', say: `${nm(cells[i])}, 찾으셨어요`, card: c, name: nm(cells[i]), full: !free().length }; } };
    },

    // 숫자 잇기: 숫자를 차례로 이으면 숨은 그림이 나타난다. 손가락으로 죽 그어도 된다
    dots(q, lv) {
      const D = DOTS[q.ans], P = D.p[[0, 1, 2, 3, 3][lv - 1]], N = P.length, back = lv > 4, num = i => back ? N - i : i + 1; let root, at = 0;
      const el = i => root.querySelector(`[data-i="${i}"]`), draw = () => { root.querySelector('polyline').setAttribute('points', P.slice(0, at).concat(at === N ? [P[0]] : []).map(p => p.join(',')).join(' ')); root.querySelectorAll('.now').forEach(x => x.classList.remove('now')); if (lv < 3 && at < N) el(at).classList.add('now'); };
      return { cls: 'dots', ask: back ? `${N}부터 거꾸로 이어 보세요. 무엇이 나올까요?` : '1부터 차례대로 이어 보세요. 무엇이 나올까요?', done: josa(nm(q.ans)) + '.',
        html: () => `<div class="sheet9" style="--r:${D.r}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" vector-effect="non-scaling-stroke"/></svg>${img(q.ans, 'hid')}${P.map(([x, y], i) => `<button class="card dot" data-i="${i}" style="left:${x}%;top:${y}%;animation-delay:${i * .04}s">${num(i)}</button>`).join('')}</div>`,
        start(r) { root = r; draw(); }, glides: e => +e.dataset.i === at, final: () => root.querySelector('.hid'), finalName: nm(q.ans),
        want: () => at < N ? [el(at)] : [],
        tap(e) { const i = +e.dataset.i; if (i < at) return { k: 'none' }; if (i !== at) return { k: 'no', say: `${num(i)}번이에요. ${num(at)}번을 찾아보세요`, card: e };
          e.classList.add('got'); at++; draw(); return at === N ? { k: 'ok', say: String(num(i)), card: e, full: true } : { k: 'pick', say: String(num(i)) }; } };
    },

    // 길 찾기: 손가락을 대고 움직이면 길을 따라 부드럽게 따라온다. 갈 곳을 만지기만 해도 간다
    maze(q, lv) {
      const wide = innerWidth > innerHeight, size = [[3, 2], [4, 3], [5, 4], [7, 5], [9, 6]][lv - 1], [c, r] = wide ? size : [size[1], size[0]], N = c * r, link = Array.from({ length: N }, () => new Set()); let root;
      const near = i => [i % c ? i - 1 : -1, i % c < c - 1 ? i + 1 : -1, i - c, i + c].filter(x => x >= 0 && x < N);
      const seen = new Set([0]), stack = [0]; while (stack.length) { const i = stack[stack.length - 1], to = one(near(i).filter(x => !seen.has(x))); if (to === undefined) { stack.pop(); continue; } link[i].add(to); link[to].add(i); seen.add(to); stack.push(to); }
      const walk = (a, b) => { const from = { [a]: -1 }, Q = [a]; for (const i of Q) for (const x of link[i]) if (!(x in from)) { from[x] = i; Q.push(x); } if (b === undefined) return Q[Q.length - 1]; const out = []; for (let i = b; i !== -1; i = from[i]) out.unshift(i); return out; };
      const start = walk(0), goal = walk(start), el = i => root.querySelector(`[data-i="${i}"]`), X = i => i % c + .5, Y = i => (i / c | 0) + .5;   // 자리는 칸 하나를 1로 센다
      // 지금 자리: at 칸에서 to 칸 쪽으로 t만큼 간 곳(칸 한가운데면 to는 -1)
      let at = start, to = -1, t = 0, trail = [start], runner, line, field, wants = [], frame = 0, last = 0, hands = null, arrived = false;
      const spot = (a, b, k) => b < 0 ? [X(a), Y(a)] : [X(a) + (X(b) - X(a)) * k, Y(a) + (Y(b) - Y(a)) * k];
      const paint = () => {
        const [x, y] = spot(at, to, t), w = field.clientWidth / c; runner.style.transform = `translate3d(${x * w}px,${y * w}px,0) translate(-50%,-50%)`;
        line.setAttribute('points', (to >= 0 && to === trail[trail.length - 2] ? trail.slice(0, -1) : trail).map(i => [X(i), Y(i)]).concat([[x, y]]).map(p => p.map(v => (v * 100).toFixed(1)).join(',')).join(' '));
      };
      // 길 위에서 손가락과 가장 가까운 곳을 찾는다. 벽 너머로 건너뛰지 않도록, 지금 자리에서 길을 따라 가까운 곳만 본다
      const REACH = 2.6;
      function seek([fx, fy]) {
        const far = (a, b, k) => { const [x, y] = spot(a, b, k); return Math.hypot(fx - x, fy - y); }, along = (a, b) => { const k = (fx - X(a)) * (X(b) - X(a)) + (fy - Y(a)) * (Y(b) - Y(a)); return k > .92 ? 1 : k < .08 ? 0 : k; };   // 칸 한가운데 가까이는 가운데로 친다
        let best = { cost: far(at, to, t), len: 0, way: [] }; const put = (len, way, end) => { const cost = far(...end) + len * .1; if (cost < best.cost - .004) best = { cost, len, way }; };
        const cost = { [at]: to < 0 ? 0 : t }, way = { [at]: to < 0 ? [] : [[at, to, 0]] }, Q = [at]; if (to >= 0) { cost[to] = 1 - t; way[to] = [[at, to, 1]]; Q.push(to); const k = along(at, to); put(Math.abs(k - t), [[at, to, k]], [at, to, k]); }
        for (const i of Q) for (const x of link[i]) { if (to >= 0 && (i === at && x === to || i === to && x === at)) continue; const k = along(i, x); if (k > 0) put(cost[i] + k, way[i].concat([[i, x, k]]), [i, x, k]); if (!(x in cost) && cost[i] + 1 < REACH) { cost[x] = cost[i] + 1; way[x] = way[i].concat([[i, x, 1]]); Q.push(x); } }
        return best;
      }
      const reach = i => { at = i; to = -1; t = 0; const old = trail.indexOf(i); if (old >= 0) trail.length = old + 1; else trail.push(i); };
      // 정해진 길을 dist만큼 나아간다
      function go(way, dist) {
        for (const [a, b, k] of way) {
          if (to < 0) { if (at !== a) return; to = b; t = 0; }
          const flip = at !== a, end = flip ? 1 - k : k, d = end - t, m = Math.min(Math.abs(d), dist); t += Math.sign(d) * m; dist -= m;
          if (t > .99) reach(to); else if (t < .01) reach(at);
          if (at === goal && to < 0) return; if (dist <= 1e-6) return;
        }
      }
      function tick(now) {
        frame = 0; if (!root || !root.isConnected || !field.isConnected || arrived) return;
        const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; const was = at; let plan = wants.length ? seek(wants[0]) : { len: 0, way: [] };
        while (wants.length > 1 && plan.len < .25) { wants.shift(); plan = seek(wants[0]); }     // 손가락이 지나간 길을 차례로 따라간다
        // 도착점에 거의 다 왔으면 저절로 들어간다
        if (to >= 0 && (to === goal || at === goal)) { const k = to === goal ? 1 : 0, left = Math.abs(k - t); if (left < .45 && plan.len < left + .5) plan = { len: left, way: [[at, to, k]] }; }
        // 손을 떼면 칸 사이에 어중간하게 서지 않고, 만진 칸이나 가까운 칸으로 들어가 선다
        if (hands && hands.up && wants.length < 2 && plan.len <= .02 && to >= 0) { const [x, y] = wants[0], k = (y | 0) * c + (x | 0) === to || t >= .5 ? 1 : 0; hands.end = [at, to, k]; }
        if (hands && hands.end) plan = to >= 0 ? { len: Math.abs(hands.end[2] - t), way: [hands.end] } : { len: 0, way: [] };
        if (plan.len > .004) go(plan.way, Math.min(plan.len, Math.max(plan.len * (1 - Math.exp(-dt * 20)), dt * 1.2), dt * (18 + wants.length * 6)));
        paint(); if (at !== was && hands) hands.moved();
        if (at === goal && to < 0) { arrived = true; wants = []; const f = hands; hands = null; if (f) f.arrive(el(goal)); return; }
        if (plan.len > .004 || wants.length > 1) frame = requestAnimationFrame(tick); else if (hands && hands.up) { const f = hands; hands = null; wants = []; f.rest(); }
      }
      const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
      // 길과 꽃은 그림 한 장으로 그려 둔다. 움직일 때마다 다시 그리지 않아 매끄럽다
      function ground() {
        const cv = root.querySelector('canvas'), w = field.clientWidth, k = Math.min(2, devicePixelRatio || 1), u = w * k / c, g = cv.getContext('2d'); cv.width = Math.round(w * k); cv.height = Math.round(w * k * r / c);
        g.lineCap = 'round'; g.lineWidth = u * .66; g.strokeStyle = '#f6e8c3'; g.beginPath(); link.forEach((s, i) => s.forEach(x => { if (x > i) { g.moveTo(X(i) * u, Y(i) * u); g.lineTo(X(x) * u, Y(x) * u); } })); g.stroke();
        for (let y = 1; y < r; y++) for (let x = 1; x < c; x++) { const m = new Image(), src = FLOWERS[(x * 7 + y * 5) % FLOWERS.length]; m.onload = () => { const f = u * .3 / Math.max(m.naturalWidth, m.naturalHeight), a = m.naturalWidth * f, b = m.naturalHeight * f; g.drawImage(m, x * u - a / 2, y * u - b / 2, a, b); }; m.src = src; }
      }
      const straight = x => { if (x === at || to >= 0) return null; const d = x - at, step = x % c === at % c ? Math.sign(d) * c : (x / c | 0) === (at / c | 0) ? Math.sign(d) : 0; if (!step) return null; const out = []; for (let i = at; i !== x; i += step) { if (!link[i].has(i + step)) return null; out.push(i + step); } return out; };
      return { cls: 'maze', ask: `${q.say} 길을 따라가 보세요.`, done: q.after,
        html: () => `<div class="field" style="--c:${c};--r:${r};--a:${q.size[0]};--b:${q.size[1]}"><canvas aria-hidden="true"></canvas><svg viewBox="0 0 ${c * 100} ${r * 100}" aria-hidden="true"><polyline class="trail" fill="none" stroke="#f7931d" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg>${Array.from({ length: N }, (_, i) => `<button class="card way" data-i="${i}" style="left:${i % c / c * 100}%;top:${(i / c | 0) / r * 100}%"></button>`).join('')}<div class="goal" style="left:${X(goal) / c * 100}%;top:${Y(goal) / r * 100}%">${img(q.to)}</div><div class="runner"><i></i>${img(q.ans)}</div></div>`,
        start(x) { root = x; field = x.querySelector('.field'); runner = x.querySelector('.runner'); line = x.querySelector('.trail'); ground(); paint(); }, resize() { ground(); paint(); },
        // 손가락(e)을 뗄 때까지 따라간다. f: moved() 한 칸 갔을 때, rest() 멈췄을 때, arrive(도착 칸)
        drive(e, f) {
          if (arrived) return; const id = e.pointerId, box = field.getBoundingClientRect(), u = box.width / c, put = v => { const p = [(v.clientX - box.left) / u, (v.clientY - box.top) / u], z = wants[wants.length - 1]; if (!z || wants.length < 2 || Math.hypot(p[0] - z[0], p[1] - z[1]) > .2) wants.push(p); else wants[wants.length - 1] = p; if (wants.length > 40) wants.shift(); };
          field.classList.add('off'); wants = []; hands = { ...f, up: false, id }; put(e); wake(); const mine = hands;
          const move = v => { if (v.pointerId !== id) return; if (hands !== mine) return off(); const all = v.getCoalescedEvents ? v.getCoalescedEvents() : []; (all.length ? all : [v]).forEach(put); wake(); };
          const end = v => { if (v.pointerId !== id) return; off(); mine.up = true; if (hands === mine) wake(); };
          const off = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
          addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
        },
        final: () => root.querySelector('.goal img'), finalName: '',
        want() { const way = walk(at, goal); let k = way[1]; if (k === undefined) return []; for (const i of way.slice(2)) if (straight(i)) k = i; else break; return [el(k)]; },
        // 자판으로 고를 때: 곧은 길이면 그 칸까지 바로 간다
        tap(e) { const x = +e.dataset.i; if (to >= 0) reach(t < .5 ? at : to); if (x === at) return { k: 'none' }; const way = straight(x); if (!way) return { k: 'no', calm: true, say: '길을 따라가 보세요', card: el(at) };
          for (const i of way) { reach(i); if (i === goal) break; } paint(); arrived = at === goal; return arrived ? { k: 'ok', say: '도착했어요', card: e, full: true } : { k: 'pick', say: '' }; } };
    },

    // 틀린 그림 찾기: 똑같은 선반 두 개에서 다른 곳을 만진다
    diff(q, lv) {
      const [r, c, k] = [[1, 3, 1], [2, 3, 1], [2, 4, 2], [3, 4, 3], [3, 5, 4]][lv - 1], N = r * c, A = apart(solid, N), B = A.map(id => ({ id })), where = shuffle(A.map((_, i) => i)).sort((x, y) => (LOPSIDED.includes(A[y]) - LOPSIDED.includes(A[x])) * (lv > 3)).slice(0, k), found = new Set(); let root;
      where.forEach((i, j) => { const id = A[i], ways = [['other'], ['other'], ['other', 'none'], ['turn', 'none', 'kin'], ['turn', 'small', 'kin', 'none']][lv - 1]; let way = ways[j % ways.length]; if (way === 'turn' && !LOPSIDED.includes(id)) way = 'kin';
        const swap = same => shuffle(solid.filter(x => !A.includes(x) && !B.some(b => b.id === x) && !alike(x, id) && (kind(x) === kind(id)) === same))[0];
        B[i] = way === 'none' ? { id: null } : way === 'turn' ? { id, turn: 1 } : way === 'small' ? { id, small: 1 } : { id: swap(way === 'kin') || swap(false) }; });
      const flipSide = Math.random() < .5, sides = flipSide ? [B, A.map(id => ({ id }))] : [A.map(id => ({ id })), B];
      const spot = (t, i, s) => `<button class="card item" data-i="${s * 100 + i}">${t.id ? img(t.id, (t.turn ? 'turn ' : '') + (t.small ? 'small' : '')) : ''}</button>`;
      return { cls: `diff r${r}`, ask: `두 그림에서 다른 곳을 찾아보세요.${k > 1 ? ` 모두 ${HAN[k]} 군데예요.` : ''}`, done: '다른 곳을 모두 찾으셨어요.',
        html: () => sides.map((side, s) => `<div class="shelf" style="--c:${c};--r:${r}">${side.map((t, i) => spot(t, i, s)).join('')}</div>`).join(''),
        start(x) { root = x; }, wordy: true, finalName: '다 찾았어요',
        want: () => where.filter(i => !found.has(i)).slice(0, 1).map(i => root.querySelector(`[data-i="${100 + i}"]`)),
        tap(e) { const i = +e.dataset.i % 100; if (found.has(i)) return { k: 'none' }; if (!where.includes(i)) return { k: 'no', say: '거기는 똑같아요', card: e };
          found.add(i); [i, 100 + i].forEach(x => { const b = root.querySelector(`[data-i="${x}"]`); b.classList.add('got'); b.insertAdjacentHTML('beforeend', '<svg class="ring" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="100" d="M62 6C30 0 5 22 5 52c0 28 20 44 47 43 28-1 44-20 43-46C94 22 74 5 44 8" fill="none"/></svg>'); });
          const left = k - found.size; return { k: 'ok', say: left ? `찾으셨어요. ${HAN[left]} 군데 남았어요` : '', card: e, full: !left }; } };
    }
  };
};
