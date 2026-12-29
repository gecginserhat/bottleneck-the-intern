// Fabrika sesi: dosya yok, tarayıcıda üretilir. Varsayılan kapalı.
export function sesKur() {
  let c = null, ana, uygu, motor, yag, yagis = 0, acik = false;
  const kur = () => {
    c = new (self.AudioContext || self.webkitAudioContext)(); ana = c.createGain(); ana.gain.value = 0; ana.connect(c.destination);
    const n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let s = 0, r = 1234567; for (let i = 0; i < n; i++) { r = (r * 16807) % 2147483647; s = s * .985 + (r / 1073741823 - 1) * .015; d[i] = s * 6; } uygu = b;
    const g = c.createBufferSource(); g.buffer = b; g.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const v = c.createGain(); v.gain.value = .5; g.connect(f).connect(v).connect(ana); g.start();
    for (const [h, k] of [[50, .05], [100, .025], [149, .01]]) { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = h; q.gain.value = k; o.connect(q).connect(ana); o.start(); }
    const o = c.createOscillator(), q = c.createBiquadFilter(); motor = c.createGain(); motor.gain.value = 0; o.type = 'sawtooth'; o.frequency.value = 212; q.type = 'bandpass'; q.frequency.value = 900; q.Q.value = 2; o.connect(q).connect(motor).connect(ana); o.start();
    const w = c.createBuffer(1, n, c.sampleRate), wd = w.getChannelData(0); for (let i = 0; i < n; i++) { r = (r * 16807) % 2147483647; wd[i] = r / 1073741823 - 1; } // yağmur: çatıya vuran ince hışırtı
    const ys = c.createBufferSource(), yf = c.createBiquadFilter(); ys.buffer = w; ys.loop = true; yf.type = 'bandpass'; yf.frequency.value = 2600; yf.Q.value = .5; yag = c.createGain(); yag.gain.value = yagis; ys.connect(yf).connect(yag).connect(ana); ys.start();
  };
  const vur = (fr, sure, guc, tur = 'bandpass') => { if (!acik || !c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = uygu; f.type = tur; f.frequency.value = fr; f.Q.value = .8; g.gain.setValueAtTime(guc, t); g.gain.exponentialRampToValueAtTime(.001, t + sure); s.connect(f).connect(g).connect(ana); s.start(t, (t * 1.37) % 3, sure); };
  const ton = (fr, sure, guc) => { if (!acik || !c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.frequency.value = fr; g.gain.setValueAtTime(guc, t); g.gain.setValueAtTime(guc, t + sure * .8); g.gain.linearRampToValueAtTime(0, t + sure); o.connect(g).connect(ana); o.start(t); o.stop(t + sure); };
  const yakin = (i, sec) => sec === 0 ? .5 : sec === i + 1 ? 1 : .18;
  return { get acik() { return acik; },
    ayarla(x) { acik = x; if (x && !c) kur(); if (!c) return; if (x) c.resume(); ana.gain.linearRampToValueAtTime(x ? .5 : 0, c.currentTime + .4); if (!x) setTimeout(() => !acik && c.suspend(), 600); },
    yagmur(x) { yagis = x ? .07 : 0; if (c) yag.gain.setTargetAtTime(yagis, c.currentTime, .8); },
    olay(o, i, sec) { const y = yakin(i ?? 0, sec); if (o === 'dokum') vur(2400, .7, 1.6 * y, 'highpass'); else if (o === 'bit') vur(260, .16, 2.4 * y); else if (o === 'yuklendi') vur(700, .12, 1.8 * y); else if (o === 'ret') ton(880, .16, .1 * y); else if (o === 'kisa') ton(590, .18, .1 * y); else if (o === 'ariza') { ton(660, .22, .12 * y); setTimeout(() => ton(520, .3, .12 * y), 260); } },
    kare(akis, sec) { if (acik && c) motor.gain.setTargetAtTime(akis.cnc === 'isle' && !akis.dur(1) ? .12 * yakin(1, sec) : 0, c.currentTime, .12); } };
}
