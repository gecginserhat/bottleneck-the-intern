// Ölçüm cihazlarının ekranları: titreşim ölçer, ısıl kamera, delik komparatörü, sinyal kaydedici, akım kaydedici.
// Okumalar oyun/cihaz.js'ten gelir. Ekran yorum yapmaz, oyuncu ne gördüğünü seçer.
import { Akis, ADIM, OLCEK } from '../akis.js';
import { YATAK, SPEKTRUM, TITRESIM_SINIR, KAYIT_SN, AKIM_DK, titresim, sicaklik, jantSerisi, sinyalKaydi, akimKaydi } from '../oyun/cihaz.js';
import { $, h, im } from './ortak.js';

const vir = x => String(x), G = 332, YX = [9.5, 32.5, 59.5, 88], SINYAL = ['Wheel present', 'CNC ready', 'Robot moving', 'Spindle turning'];
export const YUK = [['Furnace', '#a8480f'], ['Compressor', '#22508c'], ['Press', '#5f8f3a']];
const isi = d => { const t = Math.min(1, Math.max(0, (d - 36) / 34)); return `hsl(${18 + t * 22} 95% ${30 + t * 38}%)`; }; // tek renk, koyudan açığa: sıcaklık

// Motor, kaplin ve iğ: yandan görünüş
function milSema(isil, olculen) {
  const c = isil ? ['#1c2440', '#2a3358', '#39446e', '#0f1530'] : ['#c9d2d0', '#aab6b3', '#8b9895', '#f6f5f1'], n = (x, i) => { const o = isil && olculen.find(q => q.i === i); return o ? `<circle cx="${x}" cy="46" r="34" fill="url(#is${i})"/>` : ''; };
  return `<svg viewBox="0 0 ${G} 92" width="100%" aria-hidden="true" style="display:block"><defs>${olculen.filter(() => isil).map(o => `<radialGradient id="is${o.i}"><stop stop-color="${isi(o.v)}"/><stop offset=".45" stop-color="${isi(o.v - 8)}" stop-opacity=".8"/><stop offset="1" stop-color="${isi(o.v - 20)}" stop-opacity="0"/></radialGradient>`).join('')}</defs><rect width="${G}" height="92" rx="8" fill="${c[3]}"/>
  <rect x="14" y="80" width="304" height="5" fill="${c[2]}"/><rect x="22" y="70" width="96" height="11" fill="${c[1]}"/><rect x="184" y="70" width="116" height="11" fill="${c[1]}"/><rect x="16" y="18" width="108" height="54" rx="6" fill="${c[0]}" stroke="${c[2]}"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${40 + i * 10} 21v48" stroke="${c[2]}" stroke-width="2"/>`).join('')}
  <rect x="124" y="40" width="58" height="12" fill="${c[1]}"/><rect x="137" y="26" width="12" height="40" rx="2" fill="${c[2]}"/><rect x="153" y="26" width="12" height="40" rx="2" fill="${c[2]}"/><path d="M149 32h4M149 46h4M149 60h4" stroke="${c[1]}" stroke-width="3"/><rect x="180" y="20" width="124" height="52" rx="5" fill="${c[0]}" stroke="${c[2]}"/><path d="M304 34l12 5v14l-12 5z" fill="${c[1]}"/><path d="M316 43h12v6h-12z" fill="${c[2]}"/>
  ${[0, 1, 2, 3].map(i => n(YX[i] * G / 100, i)).join('')}<g font="600" font-size="12" font-family="Saira Semi Condensed,sans-serif" fill="${isil ? '#dfe5f5' : '#3a4745'}" text-anchor="middle"><text x="70" y="15">Motor</text><text x="151" y="21">Coupling</text><text x="242" y="15">Spindle</text></g></svg>`;
}
const EKRAN = {
  // --- Titreşim ölçer ve ısıl kamera: dört yatağa sırayla bakılır ---
  titresim: { hazir: () => ({ sec: 0 }), ciz: (k, D) => yatak(k, D, false), yeter: k => k.okuma.length >= 3, eksik: k => `At least 3 housings needed (${k.okuma.length}/3)` },
  sicaklik: { hazir: () => ({ sec: 0 }), ciz: (k, D) => yatak(k, D, true), yeter: k => k.okuma.length >= 3, eksik: k => `At least 3 housings needed (${k.okuma.length}/3)` },
  // --- Delik komparatörü: paletteki jantlar tek tek ölçülür ---
  kumpas: { hazir: (o, t) => ({ seri: jantSerisi(o.tamAyar(), t).filter((_, i) => i % 2) }), yeter: k => k.okuma.length >= 10, eksik: k => `Measure at least 10 wheels (${k.okuma.length}/10)`,
    ciz(k, D) {
      const tol = D.a.takim.tol, X = i => 34 + (i + .5) * (G - 40) / 24, ust = Math.max(tol + 15, ...k.okuma.map(o => o.sapma + 8)), Y = v => 104 - v / ust * 92;
      return `<p class="kucuk">The wheels on the pallet are in the order they left the CNC. Tap the one you want to measure.</p><svg viewBox="0 0 ${G} 122" width="100%" role="img" aria-label="Bore deviation of the measured wheels, microns" class="kay"><path d="M34 104H${G - 4}" stroke="#a9afad"/><path d="M34 ${Y(tol)}H${G - 4}" stroke="#bf3f0c" stroke-width="1.5" stroke-dasharray="5 4"/><text x="30" y="${Y(tol) + 4}" text-anchor="end" fill="#8f2f09">${tol}</text><text x="30" y="108" text-anchor="end">0</text>${k.seri.map((j, i) => i && j.n < k.seri[i - 1].n ? `<path d="M${X(i) - 6} 8V104" stroke="#566160" stroke-width="1"/><text x="${X(i) + (i > 16 ? -9 : -3)}" y="14" ${i > 16 ? 'text-anchor="end"' : ''}>new insert</text>` : '').join('')}${k.okuma.map(o => `<circle cx="${X(o.i)}" cy="${Y(o.sapma)}" r="4.5" fill="#2f5a4f" stroke="#f6f5f1" stroke-width="2"/>`).join('')}<text x="${G - 4}" y="119" text-anchor="end">deviation, microns. The dashed line is the drawing's limit</text></svg><div class="jnt">${k.seri.map((j, i) => { const o = k.okuma.find(x => x.i === i); return `<button data-j="${i}" aria-label="wheel ${i + 1}${o ? ', ' + o.sapma + ' microns' : ''}" class="${o ? 'ok' : ''}">${o ? '+' + o.sapma : i + 1}</button>`; }).join('')}</div>`;
    },
    bagla(k, D) { document.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { const i = +b.dataset.j; if (k.okuma.some(o => o.i === i)) return; k.okuma.push({ ...k.seri[i], i }); D.ciz(); }); } },
  // --- Sinyal kaydedici: iki işaret arasındaki süre okunur ---
  sinyal: { hazir: (o, t) => ({ l: sinyalKaydi(isin(o, t)), a: 40, b: 80, tut: 'a', okuma: [{ a: 40, b: 80 }] }), yeter: k => k.dokundu, eksik: () => 'Place the marks',
    ciz(k) {
      const X = s => 4 + s / KAYIT_SN * (G - 8), n = k.l.length, iz = q => { let y = null, d = ''; k.l.forEach((r, i) => { const s = i / n * KAYIT_SN, yy = q * 36 + (r[q] ? 20 : 32); if (y === null) d += `M${X(s)} ${yy}`; else if (yy !== y) d += `H${X(s).toFixed(1)}V${yy}`; y = yy; }); return d + `H${X(KAYIT_SN)}`; }, is = (ad, s) => `<path d="M${X(s)} 0V146" stroke="${k.tut === ad ? '#bf3f0c' : '#1b2322'}" stroke-width="1.6"/><rect x="${X(s) - 9}" y="146" width="18" height="17" rx="3" fill="${k.tut === ad ? '#bf3f0c' : '#1b2322'}"/><text x="${X(s)}" y="159" text-anchor="middle" class="isr1">${ad.toUpperCase()}</text>`;
      return `<p class="kucuk">A five-minute log. Line up: signal on. Put A where the wait starts and B where it ends.</p><svg viewBox="0 0 ${G} 164" width="100%" role="img" aria-label="Five-minute log of four signals" class="kay" id="ky" style="touch-action:none"><rect x="${X(Math.min(k.a, k.b))}" y="0" width="${Math.abs(X(k.b) - X(k.a))}" height="146" fill="#e08a1e" opacity=".16"/>${SINYAL.map((ad, q) => `<path d="M0 ${q * 36 + 35.500}H${G}" stroke="#dfe3dd"/><path d="${iz(q)}" fill="none" stroke="#2f5a4f" stroke-width="2"/><text x="6" y="${q * 36 + 13}">${ad}</text>`).join('')}${is('a', k.a)}${is('b', k.b)}</svg>${ayarla(k, ['a', 'b'], `<b id="sn">${Math.abs(Math.round(k.b - k.a))} s</b>`)}`;
    },
    bagla(k, D) { surgu(k, D, KAYIT_SN, x => { k[k.tut] = x; k.dokundu = true; k.okuma = [{ a: Math.min(k.a, k.b), b: Math.max(k.a, k.b) }]; }); } },
  // --- Akım kaydedici: imleç bir ana getirilir, üç yükün o andaki akımı okunur ---
  akim: { hazir: (o, t) => { const r = akimKaydi(isin(o, t)); return { ...r, a: 120, tut: 'a', okuma: [{ A: oku(r.l, 120) }] }; }, yeter: k => k.dokundu, eksik: () => 'Move the cursor to the moment you want to read',
    ciz(k, D) {
      const sn = AKIM_DK * 60, X = s => 30 + s / sn * (G - 34), Y = v => 130 - v / 540 * 122, n = k.l.length, A = k.okuma[0].A, alan = q => { const u = k.l.map((r, i) => [X(i / (n - 1) * sn), r.slice(0, q + 1).reduce((a, b) => a + b, 0), r.slice(0, q).reduce((a, b) => a + b, 0)]); return 'M' + u.map(p => `${p[0].toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('L') + 'L' + u.reverse().map(p => `${p[0].toFixed(1)} ${Y(p[2]).toFixed(1)}`).join('L') + 'Z'; }, s = D.a.akim.sinir;
      return `<p class="kucuk">Last ${AKIM_DK} ${/^\D?1$/.test(AKIM_DK) ? 'minute' : 'minutes'}, casting panel. ${k.at ? 'The breaker tripped at the end of the log. ' : 'The breaker didn\'t trip during the log. '}Drag the cursor and read the current at that moment.</p><svg viewBox="0 0 ${G} 146" width="100%" role="img" aria-label="Current of the three loads, amps" class="kay" id="ky" style="touch-action:none">${[0, 200].map(v => `<path d="M30 ${Y(v)}H${G}" stroke="#d3d3cb"/><text x="26" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}${YUK.map(([, r], q) => `<path d="${alan(q)}" fill="${r}" stroke="#f6f5f1" stroke-width=".8"/>`).join('')}<path d="M30 ${Y(s)}H${G}" stroke="#1b2322" stroke-width="1.4" stroke-dasharray="5 4"/><text x="34" y="${Y(s) - 4}">breaker limit ${s} A</text><path d="M${X(k.a)} 0V132" stroke="#1b2322" stroke-width="2"/><circle cx="${X(k.a)}" cy="134" r="6" fill="#1b2322"/></svg><div class="yuk">${YUK.map(([ad, r], q) => `<span><i style="background:${r}"></i>${ad}<b>${Math.round(A[q])} A</b></span>`).join('')}<span>Total<b>${Math.round(A[0] + A[1] + A[2])} A</b></span></div>${ayarla(k, [], `<b>${Math.round((sn - k.a) / 60 * 10) / 10 ? '' + vir(Math.round((sn - k.a) / 60 * 10) / 10) + ' min before the end' : 'End of the log'}</b>`)}`;
    },
    bagla(k, D) { surgu(k, D, AKIM_DK * 60, x => { k.a = x; k.dokundu = true; k.okuma = [{ A: oku(k.l, x) }]; }); } },
};
const oku = (l, s) => l[Math.min(l.length - 1, Math.max(0, Math.round(s / (AKIM_DK * 60) * (l.length - 1))))];
const isin = (o, t) => { const a = new Akis(o.tamAyar(), t); for (let i = 0; i < (200 + o.d.dk * 60 / OLCEK * .5) / ADIM; i++) a.adim(ADIM); return a; };
const ayarla = (k, isaret, ic) => `<div class="ayr">${isaret.map(x => `<button data-tut="${x}" aria-pressed="${k.tut === x}">${x.toUpperCase()}</button>`).join('')}<span>${ic}</span><button data-kay="-1" aria-label="A bit back">${im('geri', 18)}</button><button data-kay="1" aria-label="A bit forward">${im('ileri', 18)}</button></div>`;
function surgu(k, D, son, koy) {
  const e = $('ky'), sol = son === KAYIT_SN ? 4 : 30, sag = son === KAYIT_SN ? G - 4 : G, yer = x => { const r = e.getBoundingClientRect(); return Math.min(son, Math.max(0, ((x - r.left) / r.width * G - sol) / (sag - sol) * son)); };
  e.onpointerdown = v => { const x = yer(v.clientX); if (k.b !== undefined) { const da = Math.abs(x - k.a), db = Math.abs(x - k.b); if (Math.min(da, db) < 14) k.tut = da < db ? 'a' : 'b'; } koy(x); D.ciz(); const de = q => { koy(yer(q.clientX)); D.ciz(); }, bit = () => { removeEventListener('pointermove', de); removeEventListener('pointerup', bit); removeEventListener('pointercancel', bit); }; addEventListener('pointermove', de); addEventListener('pointerup', bit); addEventListener('pointercancel', bit); };
  document.querySelectorAll('[data-tut]').forEach(b => b.onclick = () => { k.tut = b.dataset.tut; D.ciz(); }); document.querySelectorAll('[data-kay]').forEach(b => b.onclick = () => { koy(Math.min(son, Math.max(0, k[k.tut] + b.dataset.kay * (son === KAYIT_SN ? 1 : 4)))); D.ciz(); });
}
function yatak(k, D, isil) {
  const o = k.okuma.find(x => x.i === k.sec), enb = o && !isil ? Math.max(8, ...o.v) : 8, Y = v => 84 - v / enb * 72;
  return `<div class="mil">${milSema(isil, k.okuma)}${YATAK.map((y, i) => { const v = k.okuma.find(x => x.i === i); return `<button data-ya="${i}" style="left:${YX[i]}%" aria-pressed="${k.sec === i && !!o}" aria-label="${y.ad}">${v ? isil ? v.v + '°' : vir(Math.max(...v.v)) : i + 1}</button>`; }).join('')}</div>
  <div class="bas" style="margin-top:8px"><b>${o ? YATAK[k.sec].ad : 'Tap a housing'}</b><span class="sure">${o ? isil ? o.v + ' degrees' : 'peaks, mm/s' : `${k.okuma.length}/4 measured`}</span></div>${isil ? '' : `<svg viewBox="0 0 ${G} 104" width="100%" class="kay" role="img" aria-label="Vibration peaks">${o ? o.v.map((v, j) => `<rect x="${52 + j * 74}" y="${Y(v)}" width="30" height="${84 - Y(v)}" rx="3" fill="#2f5a4f"/><text x="${67 + j * 74}" y="${Y(v) - 4}" text-anchor="middle" font-weight="700" fill="#1b2322">${vir(v)}</text>`).join('') : ''}<path d="M30 84H${G}" stroke="#a9afad"/><path d="M30 ${Y(TITRESIM_SINIR)}H${G}" stroke="#bf3f0c" stroke-width="1.5" stroke-dasharray="5 4"/><text x="26" y="${Y(TITRESIM_SINIR) + 4}" text-anchor="end" fill="#8f2f09">${vir(TITRESIM_SINIR)}</text>${SPEKTRUM.map((s, j) => `<text x="${67 + j * 74}" y="99" text-anchor="middle">${s}</text>`).join('')}</svg><p class="kucuk">1× is the shaft speed, 2× is twice that. The dashed line is the warning limit.</p>`}`;
}
EKRAN.titresim.bagla = EKRAN.sicaklik.bagla = (k, D) => document.querySelectorAll('[data-ya]').forEach(b => b.onclick = () => { const i = k.sec = +b.dataset.ya; if (!k.okuma.some(x => x.i === i)) k.okuma.push({ i, v: (k.m.cihaz === 'titresim' ? titresim : sicaklik)(D.a, i, D.t) }); D.ciz(); });

export function cihazKur(U, { kutu, git, bitti }) {
  let k = null; const D = { get a() { return U.o.tamAyar(); }, get t() { return U.o.d.tohum * 10 + U.o.d.gun; }, ciz: () => ciz() };
  function basla(i, mod) { const m = U.vaka.olcum[mod]; k = { i, mod, m, soru: false, okuma: [], ...EKRAN[m.cihaz].hazir(U.o, D.t) }; ciz(); return k; }
  function ciz() {
    const E = EKRAN[k.m.cihaz], ok = E.yeter(k);
    if (k.soru) { kutu(`<h2>${h(k.m.soru)}</h2><div class="liste">${k.m.secenek.map(s => `<button class="is" data-s="${s.id}"><span class="gen">${h(s.metin)}</span>${im('ileri', 18)}</button>`).join('')}</div><button class="dg ik" id="gr" style="width:100%;margin-top:6px">Back to measuring</button>`, true); $('gr').onclick = () => { k.soru = false; ciz(); }; document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const q = k; k = null; bitti(q.i, q.mod, q.okuma, b.dataset.s); }); return; }
    kutu(`<div class="bas"><h2>${h(k.m.ad)}</h2><button class="sure" id="vaz" style="padding:0 4px">Cancel</button></div>${E.ciz(k, D)}<button class="dg" id="ok" style="width:100%;margin-top:8px" ${ok ? '' : 'disabled'}>${ok ? 'Write what you saw' : h(E.eksik(k))}</button>`, true);
    E.bagla(k, D); $('vaz').onclick = () => { const i = k.i; k = null; git(i + 1); }; $('ok').onclick = () => { k.soru = true; ciz(); };
  }
  U.cihazK = () => k; return { basla, ciz };
}
