// 소리: 문제에 나오는 소리는 실제 녹음(snds.js), 딩동 같은 효과음은 그 자리에서 만든다. 말소리는 미리 만들어 둔 목소리(voice/)를 쓰고, 없으면 기기의 한국어 음성으로 읽는다.
const Sound = (() => {
  let ctx, master, voice = null, on = true, playing = [], talked = 0;
  function init(c) {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!c && !AC) return null;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // 아이패드: 말소리와 녹음이 번갈아 나와도 소리 크기가 흔들리지 않게 한다
      ctx = c || new AC(); master = ctx.createGain(); master.gain.value = .8; master.connect(ctx.destination);
    }
    if (ctx.state !== 'running' && ctx.resume) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    return ctx;
  }
  const gainAt = (t, peak, attack, decay) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + attack + decay); g.connect(master); return g;
  };
  function tone(f, t, dur, peak = .3, type = 'sine', attack = .008) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
    o.connect(gainAt(t, peak, attack, dur)); o.start(t); o.stop(t + attack + dur + .05); playing.push(o); return o;
  }
  const make = {
    ok(t) { tone(659, t, .35, .2, 'sine', .01); tone(988, t + .11, .6, .2, 'sine', .01); return .7; },
    tap(t) { tone(260, t, .08, .22, 'triangle', .002); return .1; },
    done(t) { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .14, .8, .17, 'sine', .01)); return 1.4; }
  };
  function play(name) { if (!on || !init()) return 0; return make[name](ctx.currentTime + .03) * 1000; }
  // 녹음해 둔 진짜 소리를 튼다. 길이(1/1000초)를 돌려주고, 기기가 못 틀면 fail을 부른다
  const ready = {}; let turn = 0;
  function load(name) {
    return ready[name] || (ready[name] = new Promise((ok, no) => {
      const s = atob(SND[name][1]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
      const p = ctx.decodeAudioData(b.buffer, ok, no); if (p && p.catch) p.catch(no);
    }));
  }
  // 말소리가 막 끝났으면 잠깐 기다린다. 아이패드는 말하는 동안 다른 소리를 줄였다가 끝난 뒤에야 되돌린다
  function real(name, fail) {
    if (!on || !init()) return 0; const mine = ++turn, wait = Math.max(0, talked + 650 - Date.now());
    Promise.all([load(name), new Promise(r => setTimeout(r, wait))]).then(([b]) => {
      if (mine !== turn || !on) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.connect(g); g.connect(master); s.fade = g; s.start(ctx.currentTime + .03); playing.push(s);
    }).catch(() => { delete ready[name]; if (mine === turn && fail) fail(); });
    return SND[name][0] + wait;
  }
  // 도중에 멈출 때는 뚝 끊지 않고 짧게 줄인다
  function stop() { turn++; const now = ctx ? ctx.currentTime : 0; playing.forEach(o => { try { if (o.fade) { o.fade.gain.setValueAtTime(1, now); o.fade.gain.linearRampToValueAtTime(0, now + .12); o.stop(now + .14); } else o.stop(now); } catch (e) {} }); playing = []; }

  const synth = window.speechSynthesis;
  const pick = () => { const v = synth ? synth.getVoices().filter(v => /^ko/i.test(v.lang)) : []; voice = v.find(x => /premium|enhanced|yuna|유나/i.test(x.name)) || v[0] || null; };
  if (synth) { pick(); try { synth.addEventListener('voiceschanged', pick); } catch (e) {} }

  /* ── 미리 만들어 둔 목소리 ──
     앱이 하는 말을 토막으로 나눠 녹음 파일로 넣어 두었다. voices.js의 VOICE_AT이 토막마다 어느 묶음의 몇 번째인지 알려 준다.
     묶음 파일(voice/목소리/묶음.js)은 놀이를 시작할 때 필요한 것만 읽어 온다. 한 토막이라도 없으면 그 말은 기기 음성으로 읽는다. */
  let who = 'device', cur = null; const packs = {}, clips = new Map();
  const key = t => t.trim().replace(/[.,!\s]+$/, ''), at = k => Object.prototype.hasOwnProperty.call(VOICE_AT, k) ? VOICE_AT[k] : null;
  function cut(text) {                               // 말 → [[토막, 뒤에 쉬는 시간(초)]…], 모르는 말이면 null
    const out = [];
    for (const m of text.split('\u2005')) {
      for (const t of m.match(/[^.?!]+[.?!]*/g) || []) {
        const k = key(t); if (!k) continue; if (at(k)) { out.push([k, .3]); continue; }
        const parts = t.split(', ').map(key).filter(Boolean); if (parts.length < 2 || !parts.every(at)) return null;
        parts.forEach((x, i) => out.push([x, i < parts.length - 1 ? .16 : .3]));
      }
      if (out.length) out[out.length - 1][1] = /[.?!,]\s*$/.test(m) ? .3 : .03;
    }
    return out.length ? out : null;
  }
  const VoicePack = window.VoicePack = (v, name, list) => { packs[v + '/' + name].list = list; };
  function pack(v, name) {
    const id = v + '/' + name; if (packs[id]) return packs[id].wait;
    const p = packs[id] = {}; return p.wait = new Promise((ok, no) => { const e = document.createElement('script'); e.src = `voice/${id}.js?v=${VOICE_ID}`; e.onload = () => { e.remove(); p.list ? ok(p) : no(); }; e.onerror = () => { e.remove(); delete packs[id]; no(); }; document.head.append(e); });
  }
  // 놀이를 시작할 때 그 놀이의 말을 미리 불러 둔다
  const ready4 = act => { if (who !== 'device') [VOICE_BASE, act].forEach(n => VOICE_PACKS.includes(n) && pack(who, n).catch(() => {})); };
  const bytes = b64 => { const s = atob(b64), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };
  function clip(v, k) {
    const id = v + '|' + k; let c = clips.get(id); if (c) { clips.delete(id); clips.set(id, c); return c; }
    const [name, i] = at(k); c = pack(v, VOICE_PACKS[name]).then(p => new Promise((ok, no) => { const q = ctx.decodeAudioData(bytes(p.list[i]), ok, no); if (q && q.catch) q.catch(no); }));
    clips.set(id, c); c.catch(() => clips.delete(id)); if (clips.size > 80) clips.delete(clips.keys().next().value); return c;
  }
  // 하던 말을 짧게 줄여 멈춘다. 기기 음성과 똑같이, 멈춘 말도 끝났다고 알린다
  function quiet() {
    if (!cur) return; const c = cur; cur = null; clearTimeout(c.timer); const now = ctx.currentTime;
    c.nodes.forEach(([s, g]) => { try { g.gain.setValueAtTime(1, now); g.gain.linearRampToValueAtTime(0, now + .06); s.stop(now + .07); } catch (e) {} }); setTimeout(c.end, 0);
  }
  function speak(list, end, fail) {
    const c = cur = { nodes: [], end, timer: 0 }; let given = false; const giveUp = () => { if (!given && cur === c) { given = true; cur = null; clearTimeout(c.timer); fail(); } };
    c.timer = setTimeout(giveUp, 3500);              // 묶음을 불러오는 데 너무 오래 걸리면 기기 음성으로 읽는다
    Promise.all(list.map(([k]) => clip(who, k))).then(bufs => {
      if (cur !== c || given) return; clearTimeout(c.timer); let t = ctx.currentTime + .04; const t0 = t;
      bufs.forEach((b, i) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.connect(g); g.connect(master); s.start(t); c.nodes.push([s, g]); t += b.duration + (i < bufs.length - 1 ? list[i][1] : 0); });
      const over = () => { if (cur !== c) return; clearTimeout(c.timer); cur = null; end(); };
      c.nodes[c.nodes.length - 1][0].onended = over; c.timer = setTimeout(over, (t - t0) * 1000 + 900);
    }, giveUp);
  }

  // 말하기가 끝나면(또는 음성이 없으면 읽을 만한 시간이 지나면) then을 부른다
  function say(text, then) {
    quiet(); const list = on && who !== 'device' && cut(text);
    if (list && init() && ctx.state !== 'closed') { try { synth && synth.speaking && synth.cancel(); } catch (e) {} return speak(list, () => { talked = Date.now() - 450; then && then(); }, () => device(text, then)); }   // 녹음과 같은 길로 나가므로 오래 기다리지 않아도 된다
    device(text.replace(/\u2005/g, ' '), then);
  }
  function device(text, then) {
    let called = false; const end = () => { if (!called) { called = true; if (on && synth) talked = Date.now(); then && then(); } };
    const guess = 900 + text.length * 190;
    if (!on || !synth) { setTimeout(end, Math.min(guess, 1800)); return; }
    try {
      synth.cancel(); const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; if (voice) u.voice = voice; u.rate = .85; u.onend = end; u.onerror = end;
      synth.speak(u); let more = 12; const late = () => { if (!called && synth.speaking && more--) setTimeout(late, 300); else end(); }; setTimeout(late, guess + 800);   // 아직 말하는 중이면 자르지 않고 기다린다
    } catch (e) { setTimeout(end, 1200); }
  }
  const hush = () => { stop(); quiet(); try { synth && synth.cancel(); } catch (e) {} };
  return { init, play, real, load, stop, say, hush, make, cut, pack, ready: ready4, get busy() { return !!cur || !!(synth && synth.speaking); }, set voice(v) { quiet(); who = VOICES[v] ? v : 'device'; }, get voice() { return who; }, set on(v) { on = v; if (!v) hush(); }, get on() { return on; }, get hasVoice() { return !!voice; } };
})();
