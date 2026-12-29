// 맞혔을 때의 연출: 둥글게 피는 꽃, 흩날리는 꽃잎, 가득 차는 꽃밭. 번쩍임·흔들림 없이 천천히 피었다 가라앉는다.
const Reward = (() => {
  const SOFT = 'cubic-bezier(.45,.05,.35,1)', MAX = 70, HOLD = 1800, OUT = 200;   // HOLD: 약속이 풀리는 때, OUT: 그 뒤 그림이 사라지는 시간
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const css = document.createElement('style');
  css.textContent = `
.rw{position:absolute;pointer-events:none;margin:0}
.rw-veil{inset:0;z-index:20;background:#120d08;opacity:0}
.rw-glow{z-index:21;opacity:0;border-radius:50%;background:radial-gradient(closest-side,#fffdf6 0,#fffaea 46%,#ffecb9 62%,#fbd98a99 76%,#f7c66a33 89%,#f7c66a00 100%)}
.rw-bloom{z-index:21;opacity:0}.rw-bloom img{position:absolute;max-width:none;filter:drop-shadow(0 3px 5px #0004)}
.rw-canvas{left:0;top:0;width:100%;height:100%;z-index:22}
.rw-pic{z-index:23;opacity:0;transform-origin:50% 50%}
.rw-name{z-index:24;left:0;right:0;display:flex;justify-content:center;opacity:0}
.rw-name span{position:relative;padding:.24em .8em .28em;border-radius:.5em;background:var(--c);color:#fff;font-weight:800;line-height:1.15;letter-spacing:-.01em;white-space:nowrap;text-shadow:0 2px 8px #0009,0 0 2px #0008;box-shadow:0 8px 22px #0005}
.gd{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}`;
  document.head.append(css);

  /* ── 꽃잎: 화면 전체가 캔버스 하나를 같이 쓴다 ── */
  let sprites, cv, cx, dpr = 1, W = 0, H = 0, raf = 0, last = 0, petals = [], rain = null;
  const makeSprites = () => [['#fff0f3', '#f29cb3'], ['#ffd9e2', '#e67d9b'], ['#fffaf6', '#f1b3c4'], ['#f8b4c5', '#cc4f74', 1]].map(([tip, base, plum]) => {
    const c = document.createElement('canvas'), n = c.width = c.height = 80, g = c.getContext('2d'); g.scale(n / 100, n / 100);
    g.beginPath(); g.moveTo(50, 97);
    if (plum) { g.bezierCurveTo(8, 78, 6, 8, 50, 6); g.bezierCurveTo(94, 8, 92, 78, 50, 97); }          // 매화: 둥근 잎
    else { g.bezierCurveTo(10, 74, 8, 22, 36, 4); g.quadraticCurveTo(45, 8, 50, 19); g.quadraticCurveTo(55, 8, 64, 4); g.bezierCurveTo(92, 22, 90, 74, 50, 97); }   // 벚꽃: 끝이 갈라진 잎
    const f = g.createLinearGradient(0, 100, 0, 5); f.addColorStop(0, base); f.addColorStop(.62, tip); f.addColorStop(1, tip);
    g.fillStyle = f; g.fill(); g.strokeStyle = base; g.globalAlpha = .6; g.lineWidth = 2.2; g.stroke();
    g.globalAlpha = .35; g.lineWidth = 1.6; g.beginPath(); for (const d of [-13, 0, 13]) { g.moveTo(50, 90); g.quadraticCurveTo(50 + d, 62, 50 + d * 1.35, 38); } g.stroke();
    return c;
  });
  function fit() { if (!cv) return; dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = document.body.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  function wake() {
    if (!sprites) sprites = makeSprites();
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'rw rw-canvas'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); cx = cv.getContext('2d'); fit(); addEventListener('resize', fit); }
    if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
  }
  function sleep() { cancelAnimationFrame(raf); raf = 0; petals = []; rain = null; if (cv) { removeEventListener('resize', fit); cv.remove(); cv.width = cv.height = 0; cv = cx = null; } }
  // 처음 속도(vx,vy)는 tau초에 걸쳐 가라앉고, 그 뒤로는 천천히 떨어지며 좌우로 흔들린다
  const add = p => { if (petals.length < MAX) petals.push(Object.assign({ t: 0, vx: 0, vy: 0, tau: .5, sway: rnd(16, 34), sf: rnd(1.1, 1.8), ph: rnd(0, TAU), spin: rnd(-.8, .8), flip: rnd(.5, 2.1), img: Math.random() * 4 | 0, a: 1 }, p)); };
  const drop = (y = -40) => { const s = rnd(.042, .07) * Math.min(W, H); add({ x: rnd(-.04, 1.02) * W, y: y - s, s, fall: rnd(.17, .26) * H, rot: rnd(0, TAU), life: 9 }); };
  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, .05) : .016; last = now;
    if (rain) {
      rain.left -= dt * 1000; rain.due += dt * rain.rate;
      while (rain.due >= 1) { rain.due--; if (petals.length < MAX - 12) drop(); }                        // 12장은 정답 꽃잎 몫으로 남긴다
      if (rain.left <= 0) { rain = null; for (const p of petals) if (p.life > 5) p.life = p.t + rnd(1.4, 3.2); }
    }
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    petals = petals.filter(p => {
      p.t += dt; const e = Math.exp(-p.t / p.tau), free = 1 - e;                                         // free: 터져 나온 힘이 풀린 정도
      p.x += (p.vx * e + Math.cos(p.t * p.sf + p.ph) * p.sway * free) * dt; p.y += (p.vy * e + p.fall * free) * dt; p.rot += p.spin * free * dt;
      if (p.t >= p.life || p.y > H + 60) return false;
      const c = Math.cos(p.t * p.flip * free), sx = p.s / 80 * (.38 + .62 * Math.abs(c)) * dpr, sy = p.s / 80 * dpr, cr = Math.cos(p.rot), sr = Math.sin(p.rot);
      cx.globalAlpha = Math.min(1, p.t / .45, (p.life - p.t) / .9);
      cx.setTransform(cr * sx, sr * sx, -sr * sy, cr * sy, p.x * dpr, p.y * dpr); cx.drawImage(sprites[p.img], -40, -40);
      return true;
    });
    if (petals.length || rain) raf = requestAnimationFrame(tick); else { raf = 0; sleep(); }
  }
  function ring(x, y, r, size) {
    wake(); const n = 12, off = rnd(0, TAU);
    for (let i = 0; i < n; i++) { const a = off + i / n * TAU + rnd(-.07, .07), tau = .42, v = r * rnd(.62, .8) / tau;
      add({ x: x + Math.cos(a) * r * .52, y: y + Math.sin(a) * r * .52, vx: Math.cos(a) * v, vy: Math.sin(a) * v, tau, s: size * rnd(.85, 1.15), rot: a + Math.PI / 2, fall: rnd(.13, .19) * H, life: rnd(2.3, 3), img: i % 4 }); }
  }
  function fall(ms = 3000) {
    if (calm()) return; wake();
    if (rain) { rain.left = Math.max(rain.left, ms); return; }
    rain = { left: ms, due: 0, rate: 10 }; for (let i = 0; i < 18; i++) drop(rnd(-.25, .6) * H);
  }

  /* ── 정답: 그림이 가운데로 떠오르고 뒤에서 등불이 켜진다 ── */
  const live = new Set();                        // 진행 중인 연출의 정리 함수들
  const el = (cls, st) => { const d = document.createElement('div'); d.className = 'rw ' + cls; d.setAttribute('aria-hidden', 'true'); Object.assign(d.style, st); return d; };
  // 상자 안에서 실제로 보이는 그림의 크기(투명 여백·지폐 묶음의 빈 곳은 뺀다)
  function seen(node, w, h) {
    if (node.tagName === 'IMG' && node.naturalWidth && getComputedStyle(node).objectFit !== 'cover') { const k = Math.min(w / node.naturalWidth, h / node.naturalHeight); return [node.naturalWidth * k, node.naturalHeight * k]; }
    const box = node.getBoundingClientRect(), kids = [...node.children].map(c => c.getBoundingClientRect()).filter(b => b.width && b.height);
    if (!kids.length || !box.width) return [w, h];
    const z = w / box.width, l = Math.min(...kids.map(b => b.left)), r = Math.max(...kids.map(b => b.right)), t = Math.min(...kids.map(b => b.top)), m = Math.max(...kids.map(b => b.bottom));
    return [Math.min(w, (r - l) * z), Math.min(h, (m - t) * z)];
  }
  function copy(node) {                          // 카드 밖에서도 똑같이 보이도록, 카드 안에서만 걸리던 모양을 옮겨 적는다
    const g = node.cloneNode(true), c = getComputedStyle(node); g.removeAttribute('id');
    for (const k of ['objectFit', 'objectPosition', 'borderRadius', 'backgroundSize', 'backgroundPosition', 'backgroundRepeat']) if (c[k]) g.style[k] = c[k];
    for (const [k, v] of Object.entries({ position: 'static', display: c.display && c.display !== 'inline' && c.display !== 'none' ? c.display : 'block', width: '100%', height: '100%', 'max-width': 'none', 'max-height': 'none', margin: '0', 'aspect-ratio': 'auto', transform: 'none', opacity: '1', filter: 'none', animation: 'none', transition: 'none' })) g.style.setProperty(k, v, 'important');
    return g;
  }
  function hit({ from, node = null, name = '', color = '#0b635d', span = .45 } = {}) {
    return new Promise(resolve => {
      const vw = innerWidth, vh = document.body.clientHeight, side = Math.min(vw, vh), still = calm(), TOTAL = HOLD + OUT, els = [], timers = [];
      if (!from) from = node ? node.getBoundingClientRect() : new DOMRect(vw / 2, vh / 2, 1, 1);
      const w = node && node.offsetWidth || from.width || 1, h = node && node.offsetHeight || from.height || 1, [sw, sh] = node ? seen(node, w, h) : [w, h];
      const k = side * span / Math.max(sw, sh, 1), k0 = Math.min(from.width / w, from.height / h) || 1, ph = node ? sh * k : side * .3;
      const fs = name ? Math.min(node ? clamp(side * .08, 32, 84) : clamp(side * .13, 44, 130), vw * .8 / Math.max(name.length, 1)) : 0, gap = side * .035, lh = name && node ? fs * 1.67 + gap : 0;   // 글자만 있는 정답은 크게 한가운데에
      const X = vw / 2, Y = vh / 2 - lh / 2, R = side * .39, at = o => o / TOTAL;
      const put = (d, frames) => { els.push(d); document.body.append(d); d.animate(frames, { duration: TOTAL, fill: 'both' }); return d; };

      put(el('rw-veil'), [{ opacity: 0, easing: SOFT }, { opacity: .34, offset: at(420), easing: 'linear' }, { opacity: .34, offset: at(1600), easing: SOFT }, { opacity: 0 }]);
      const glow = el('rw-glow', { left: X - R + 'px', top: Y - R + 'px', width: 2 * R + 'px', height: 2 * R + 'px' });
      const big = still ? 'scale(1)' : 'scale(1.05)';
      put(glow, [{ opacity: 0, transform: still ? 'scale(.96)' : 'scale(.35)', offset: 0 }, { opacity: 0, transform: still ? 'scale(.96)' : 'scale(.35)', offset: at(still ? 1 : 130), easing: SOFT }, { opacity: 1, transform: 'scale(1)', offset: at(still ? 400 : 720), easing: 'linear' }, { opacity: 1, transform: big, offset: at(1600), easing: SOFT }, { opacity: 0, transform: big }]);

      // 빛 둘레에 꽃이 한 송이씩 돌아가며 핀다
      const wreath = put(el('rw-bloom', { left: X + 'px', top: Y + 'px' }), [{ opacity: 1 }, { opacity: 1, offset: at(1600), easing: SOFT }, { opacity: 0 }]), N = 12, set = mix(FLOWERS.length), turn = Math.PI / 2 + TAU / 24;   // 맨 아래는 이름표 자리라 비켜 놓는다
      for (let i = 0; i < N; i++) {
        const a = turn + i / N * TAU, d = side * (i % 2 ? .165 : .205), im = document.createElement('img'), rot = rnd(-40, 40); im.src = FLOWERS[set[i % set.length]]; im.alt = '';
        Object.assign(im.style, { width: d + 'px', height: d + 'px', objectFit: 'contain', left: Math.cos(a) * R * .97 - d / 2 + 'px', top: Math.sin(a) * R * .97 - d / 2 + 'px' }); wreath.append(im);
        if (!still) im.animate([{ transform: `scale(0) rotate(${rot - 70}deg)` }, { transform: `scale(1) rotate(${rot}deg)` }], { duration: 620, delay: 200 + i * 45, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' });
      }

      let pic = null;
      if (node) {
        pic = el('rw-pic', { left: X - w / 2 + 'px', top: Y - h / 2 + 'px', width: w + 'px', height: h + 'px' }); pic.append(copy(node));
        const start = `translate(${from.left + from.width / 2 - X}px,${from.top + from.height / 2 - Y}px) scale(${k0})`, mid = `translate(0px,0px) scale(${k})`;
        put(pic, still ? [{ opacity: 0, transform: `translate(0px,0px) scale(${k * .95})`, easing: SOFT }, { opacity: 1, transform: mid, offset: at(400) }, { opacity: 1, transform: mid, offset: at(HOLD), easing: SOFT }, { opacity: 0, transform: mid }]
          : [{ opacity: 1, transform: start, easing: SOFT }, { opacity: 1, transform: mid, offset: at(620) }, { opacity: 1, transform: mid, offset: at(HOLD), easing: SOFT }, { opacity: 0, transform: mid }]);
      }
      if (name) {
        const tag = el('rw-name', { top: (node ? Y + ph / 2 + gap : Y - fs * .83) + 'px', fontSize: fs + 'px' }), s = document.createElement('span'); s.textContent = name; s.style.setProperty('--c', color); tag.append(s);
        const low = still ? 'none' : 'translateY(16px)', a = still ? 1 : 380;
        put(tag, [{ opacity: 0, transform: low, offset: 0 }, { opacity: 0, transform: low, offset: at(a), easing: SOFT }, { opacity: 1, transform: 'none', offset: at(a + (still ? 399 : 320)) }, { opacity: 1, transform: 'none', offset: at(HOLD), easing: SOFT }, { opacity: 0, transform: 'none' }]);
      }
      const end = () => { timers.forEach(clearTimeout); els.forEach(d => d.remove()); live.delete(end); };
      live.add(end);
      if (!still) timers.push(setTimeout(() => ring(X, Y, R * .8, side * .08), 330));
      timers.push(setTimeout(() => resolve(pic ? pic.getBoundingClientRect() : new DOMRect(X - side * .225, Y - side * .225, side * .45, side * .45)), HOLD), setTimeout(end, TOTAL + 20));
    });
  }

  /* ── 꽃밭: 잎 위에 꽃을 빈틈없이 심는다. 다 핀 꽃은 바탕에 눌러 그려 태블릿에 부담을 주지 않는다 ── */
  const shots = FLOWERS.map(u => { const i = new Image(); i.src = u; return i; });
  const ready = Promise.all(shots.map(i => i.decode ? i.decode().catch(() => {}) : new Promise(f => { i.onload = i.onerror = f; })));
  const mix = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const LEAF = ['#2f6b34', '#3d7f3c', '#265c30', '#4b8f45', '#1f4f2b'];
  function leaves(g, w, h, s) {
    g.fillStyle = '#23552d'; g.fillRect(0, 0, w, h);
    for (let i = 0, n = Math.min(w * h / (s * s) * 9, 2600); i < n; i++) {
      const l = s * rnd(.45, .8); g.save(); g.translate(Math.random() * w, Math.random() * h); g.rotate(Math.random() * TAU); g.fillStyle = LEAF[Math.random() * 5 | 0];
      g.beginPath(); g.moveTo(-l / 2, 0); g.quadraticCurveTo(0, -l * .34, l / 2, 0); g.quadraticCurveTo(0, l * .34, -l / 2, 0); g.fill(); g.strokeStyle = '#ffffff1c'; g.lineWidth = Math.max(1, s * .015); g.beginPath(); g.moveTo(-l / 2, 0); g.lineTo(l / 2, 0); g.stroke(); g.restore();
    }
  }
  // 벌집 모양으로 조금씩 흩어 놓은 자리. 이웃끼리 같은 꽃이 오지 않게 고른다
  function spots(w, h, s) {
    const out = [], n = FLOWERS.length;
    for (let y = 0, row = 0; y < h + s; y += s * .8, row++) for (let x = row % 2 ? s / 2 : 0; x < w + s; x += s) {
      const p = { x: x + rnd(-.13, .13) * s, y: y + rnd(-.13, .13) * s, d: s * rnd(1.02, 1.42), rot: rnd(0, TAU) }, near = out.filter(q => Math.hypot(q.x - p.x, q.y - p.y) < s * 1.7).map(q => q.k), free = mix(n).filter(k => !near.includes(k));
      p.k = free.length ? free[0] : Math.random() * n | 0; out.push(p);
    }
    return out;
  }
  function flower(g, p, z = 1) {
    const im = shots[p.k]; if (!im.naturalWidth || z <= 0) return; const d = p.d * z, k = d / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
    g.fillStyle = '#0a1f0f38'; g.beginPath(); g.arc(p.x + d * .02, p.y + d * .05, d * .47, 0, TAU); g.fill();
    g.save(); g.translate(p.x, p.y); g.rotate(p.rot - (1 - z) * 1.1); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
  }
  // host를 꽃으로 채운다. ms가 있으면 여기저기서 피어나 번지고, 없으면 바로 가득하다
  function garden(host, { size = .16, ms = 0 } = {}) {
    let raf = 0, dead = false; const stop = () => { dead = true; cancelAnimationFrame(raf); live.delete(stop); }; if (ms) live.add(stop);
    host.querySelectorAll('.gd').forEach(c => c.remove());
    const z = Math.min(devicePixelRatio || 1, 1.5), w = host.clientWidth, h = host.clientHeight; if (!w || !h) return stop;
    const mk = () => { const c = document.createElement('canvas'); c.className = 'gd'; c.setAttribute('aria-hidden', 'true'); c.width = w * z; c.height = h * z; const g = c.getContext('2d'); g.scale(z, z); return [c, g]; };
    const s = clamp(Math.min(innerWidth, document.body.clientHeight) * size, 52, 170), [base, bg] = mk(); leaves(bg, w, h, s); host.prepend(base);
    ready.then(() => {
      if (dead && ms) return; const P = spots(w, h, s);
      if (!ms || calm()) { P.sort(() => Math.random() - .5).forEach(p => flower(bg, p)); return; }
      const [top, tg] = mk(), seeds = [[0, h], [w, h], [w * .5, h * 1.05], [0, 0], [w, 0]], far = Math.hypot(w, h) * .55, GROW = 900; base.after(top);
      P.forEach(p => { const d = Math.min(...seeds.map(([x, y], i) => Math.hypot(p.x - x, p.y - y) + (i > 2 ? far * .35 : 0))); p.at = clamp(d / far + rnd(-.1, .1), 0, 1) * (ms - GROW); }); P.sort((a, b) => a.at - b.at);
      let t0 = 0, done = 0;
      const tick = now => {
        if (dead) return; t0 = t0 || now; const t = now - t0; tg.clearRect(0, 0, w, h);
        while (done < P.length && t >= P[done].at + GROW) flower(bg, P[done++]);
        for (let i = done; i < P.length && P[i].at < t; i++) { const q = 1 - (t - P[i].at) / GROW; flower(tg, P[i], 1 - q * q * q); }
        if (done < P.length) raf = requestAnimationFrame(tick); else { top.remove(); live.delete(stop); }
      };
      raf = requestAnimationFrame(tick);
    });
    return stop;
  }
  // 화면 아래 화단에 꽃 한 송이를 심는다
  function plant(bed) {
    const used = [...bed.children].map(c => +c.dataset.k), im = document.createElement('img'), k = mix(FLOWERS.length).find(k => !used.slice(-5).includes(k)); im.src = FLOWERS[k]; im.dataset.k = k; im.alt = ''; bed.append(im);
    if (!calm()) im.animate([{ transform: 'scale(0) rotate(-80deg)' }, { transform: 'scale(1.18) rotate(6deg)', offset: .7 }, { transform: 'none' }], { duration: 900, easing: 'ease-out', fill: 'backwards' });
  }
  // 아까 본 것을 덮는 꽃 보자기 그림
  let sheet = ''; ready.then(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 400; const g = c.getContext('2d'); leaves(g, 900, 400, 100); spots(900, 400, 100).forEach(p => flower(g, p)); sheet = c.toDataURL('image/jpeg', .8); });

  function clear() { [...live].forEach(f => f()); sleep(); }
  return { hit, garden, plant, fall, clear, get sheet() { return sheet; } };
})();
