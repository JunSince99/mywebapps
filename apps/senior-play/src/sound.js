// 소리: 문제에 나오는 소리는 실제 녹음(snds.js), 딩동 같은 효과음은 그 자리에서 만든다. 말소리는 기기의 한국어 음성을 쓴다.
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
  // 말하기가 끝나면(또는 음성이 없으면 읽을 만한 시간이 지나면) then을 부른다
  function say(text, then) {
    let called = false; const end = () => { if (!called) { called = true; if (on && synth) talked = Date.now(); then && then(); } };
    const guess = 900 + text.length * 190;
    if (!on || !synth) { setTimeout(end, Math.min(guess, 1800)); return; }
    try {
      synth.cancel(); const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; if (voice) u.voice = voice; u.rate = .85; u.onend = end; u.onerror = end;
      synth.speak(u); let more = 12; const late = () => { if (!called && synth.speaking && more--) setTimeout(late, 300); else end(); }; setTimeout(late, guess + 800);   // 아직 말하는 중이면 자르지 않고 기다린다
    } catch (e) { setTimeout(end, 1200); }
  }
  const hush = () => { stop(); try { synth && synth.cancel(); } catch (e) {} };
  return { init, play, real, load, stop, say, hush, make, set on(v) { on = v; if (!v) hush(); }, get on() { return on; }, get hasVoice() { return !!voice; } };
})();
