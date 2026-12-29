// Fabrika yönetimi ekranı: istasyona dokun, sorunu ve parasını gör, düzelt, ekle, çıkar, günü çalıştır. Kurallar oyun/fabrika.js içinde.
import { AD, vardiyaParca } from '../akis.js';
import { bin, sy, tl } from '../oyun/fabrika.js';
import { $, h, im, satirla } from './ortak.js';
import { portre } from './portre.js';
import { YERI } from '../sahne.js';
import { DURUM } from './saha.js';

const NAV = ['Overview', ...AD], kucult = s => s.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase()), art = x => (x > 0 ? '+' : '') + sy(x), nefes = () => new Promise(r => setTimeout(r));
// Hesap arka plan işçilerinde yapılır. Tarayıcı işçiye izin vermezse ya da henüz hazır değilse gün parça parça burada hesaplanır.
const isciler = []; let isNo = 0; const bekleyen = new Map();
function isciKur() {
  if (isciler.length || self.__iscisiz) return; const n = (navigator.hardwareConcurrency || 2) > 3 ? 2 : 1;
  for (let i = 0; i < n; i++) try {
    const w = new Worker(new URL('../isci.js', import.meta.url), { type: 'module' }), q = { w, hazir: false, is: 0 }; isciler.push(q);
    const birak = () => { q.hazir = false; for (const [no, b] of bekleyen) if (b.q === q) { bekleyen.delete(no); b.bitti(null); } };
    w.onmessage = ({ data: [no, v] }) => { if (no === 'hazir') return void (q.hazir = true); const b = bekleyen.get(no); bekleyen.delete(no); q.is--; b?.bitti(v); }; w.onerror = w.onmessageerror = birak;
  } catch { return; }
}
export async function kos(ayar, tohum) {
  const q = isciler.filter(x => x.hazir).sort((a, b) => a.is - b.is)[0]; if (!q) return parca(ayar, tohum);
  const v = await new Promise(bitti => { const no = ++isNo; q.is++; bekleyen.set(no, { q, bitti }); q.w.postMessage([no, ayar, tohum]); }); return v || parca(ayar, tohum);
}
async function parca(ayar, tohum) { const g = vardiyaParca(ayar, tohum); let x, t = performance.now(); while (!(x = g.next()).done) if (performance.now() - t > 14) { await nefes(); t = performance.now(); } return x.value; }

export function fabrikaKur(U, { f, kay, bastan }) {
  const { S } = U, { V, d } = f; let yer = 'saha', calisan = '', sonuclar = new Map(), imza = '', tur = 0, kuyruk = [], yeni = [], sonNot = '';
  const hep = (q, g) => document.querySelectorAll(q).forEach(b => b.onclick = () => g(b.dataset, b));

  // --- Deneme hesapları: ekranda görünen satırlar için sırayla yapılır, sonuç yerine yazılır ---
  const durumImza = () => JSON.stringify([d.var, d.sorun, d.musteri, d.saglik.map(x => x.toFixed(2)), d.kredi, d.kasa < 0]);
  const etkiYaz = (x, e) => {
    if (!e) return '<span class="kucuk">Working out the effect</span>'; const u = V.katalog.find(q => q.id === (x.ekle || x.cikar)), k = Math.round(e.kar), renk = (iyi, m) => `<span class="${iyi === null ? 'kucuk' : iyi ? 'art' : 'eks'}">${m}</span>`;
    if (x.duzelt || x.bakim !== undefined) { const s = x.duzelt && f.ariza(x.duzelt); if (s?.risk) return renk(false, 'Output hasn\'t dropped yet, but it may break'); return k >= 1 ? renk(false, `Costs about ${bin(k)} a day${e.jant > 0 ? `, ${e.jant} ${/^\D?1$/.test(e.jant) ? 'wheel' : 'wheels'}` : ''}`) : e.jant > 0 ? renk(null, `Takes ${e.jant} ${/^\D?1$/.test(e.jant) ? 'wheel' : 'wheels'} a day, but no customer would buy them right now`) : renk(null, 'Isn\'t lowering output right now'); }
    if (x.musteriCikar) return k < 0 ? renk(true, `Earns ${bin(-k)} a day`) : renk(k > 0 ? false : null, k ? `+${bin(k)} a day if you remove it` : 'No effect on profit right now');
    if (x.musteriEkle) return renk(k > 0 ? true : k < 0 ? false : null, k ? `${art(k)}k TL a day` : 'Doesn\'t change profit');
    if (x.cikar === 'bakimci') return renk(null, 'If you remove it, machines wear every day and breakdowns start');
    if (x.ekle === 'bakimci') return renk(k > 0 ? true : null, `${e.jant > 0 ? `+${e.jant} ${/^\D?1$/.test(e.jant) ? 'wheel' : 'wheels'}. ` : ''}Stops the wear, machines are ready every morning`);
    if (x.cikar) return k > 0 ? renk(true, `+${bin(k)} a day if you remove it, ${e.jant < 0 ? `${-e.jant} fewer ${/^\D?1$/.test(-e.jant) ? 'wheel' : 'wheels'}` : 'output doesn\'t drop'}`) : k < 0 ? renk(null, `Earns ${bin(-k)} a day`) : renk(null, e.jant < 0 ? `${-e.jant} fewer ${/^\D?1$/.test(-e.jant) ? 'wheel' : 'wheels'} if you remove it` : 'No effect on profit right now');
    if (e.talepte && k < 1) return renk(null, `+${e.jant} ${/^\D?1$/.test(e.jant) ? 'wheel' : 'wheels'}, but no customer to buy them. Add a customer first`);
    if (e.jant <= 0 && !(k > 0)) return renk(null, `Doesn't raise output${e.dar !== u.i ? `, the line is held back by ${kucult(AD[e.dar])}` : ''}${u.gunluk ? `. Costs ${bin(u.gunluk)} a day` : ''}`);
    return renk(k > 0, `${e.jant > 0 ? `+${e.jant} ${/^\D?1$/.test(e.jant) ? 'wheel' : 'wheels'}, ` : ''}${art(k)}k TL a day${e.geri ? `. Pays for itself in ${e.geri} ${/^\D?1$/.test(e.geri) ? 'day' : 'days'}` : ''}${e.talepte ? '. More if you add a customer' : ''}`);
  };
  const etk = (id, x) => { const y = sonuclar.get(id); if (!y) kuyruk.push([id, x]); return `<span data-etk="${id}">${etkiYaz(x, y)}</span>`; };
  async function hesapla() { const no = ++tur, l = kuyruk; kuyruk = []; for (const [id, x] of l) { await nefes(); if (no !== tur || calisan) return; const e = await f.etki(x, kos); if (no !== tur) return; sonuclar.set(id, e); document.querySelectorAll(`[data-etk="${id}"]`).forEach(q => q.innerHTML = etkiYaz(x, e)); }
    // Boş kalan işçi, oyuncunun en çok bakacağı yeri önden hesaplar: sorunlar ve hattı yavaşlatan istasyon
    if (!isciler.some(q => q.hazir)) return; const on = [...f.sorunlar().filter(s => s.dene).map(s => ['s:' + s.id, s.dene]), ...V.katalog.filter(u => u.i === f.dun().dar && !d.var[u.id]).map(u => ['e:' + u.id, { ekle: u.id }])];
    for (const [id, x] of on) if (!sonuclar.has(id)) { if (no !== tur || calisan) return; const e = await f.etki(x, kos); if (no !== tur) return; sonuclar.set(id, e); } }

  // --- Satırlar ---
  const dug = (id, ad, para, ek = '', kapali = false) => `<button class="ub ${ek}" data-yap="${id}" ${kapali || calisan ? 'disabled' : ''}><b>${h(ad)}</b>${para ? `<small>${para}</small>` : ''}</button>`;
  const eksik = m => m > 0 && d.kasa < m ? `<span class="kucuk">${bin(m - Math.max(0, d.kasa))} short</span>` : '';
  const sorSat = (s, yerli) => `<div class="ur ${yeni.includes(s.id) ? 'yeni' : ''}"><div>${yerli && s.i >= 0 ? `<small class="yr">${AD[s.i]}</small>` : ''}<b>${h(s.ad)}</b><small>${h(s.ne)}</small>${s.dene ? etk('s:' + s.id, s.dene) : ''}${s.git ? '' : eksik(s.maliyet)}</div>${dug((s.git ? 'g:' : 's:') + s.id, s.dug, s.git ? '' : s.maliyet ? bin(s.maliyet) : 'Free', s.git ? 'ik' : 'kor', !s.git && !f.yeter(s.maliyet))}</div>`;
  const ucret = u => u.maliyet ? bin(u.maliyet) : `${sy(u.gunluk)}k a day`;
  const ekSat = u => `<div class="ur"><div><b>${h(u.ad)}</b><small>${h(u.ne)}${u.maliyet && u.gunluk ? `. Costs ${bin(u.gunluk)} a day` : ''}</small>${etk('e:' + u.id, { ekle: u.id })}${eksik(u.maliyet)}</div>${dug('e:' + u.id, 'Add', ucret(u), '', !f.yeter(u.maliyet))}</div>`;
  const varSat = u => { const g = f.geriDeger(u.id); return `<div class="ur"><div><b>${h(u.ad)}</b><small>${u.gunluk ? `Costs ${bin(u.gunluk)} a day` : h(u.ne)}${d.var[u.id].gercek !== undefined ? `. First day ${art(d.var[u.id].gercek)} ${/^\D?1$/.test(art(d.var[u.id].gercek)) ? 'wheel' : 'wheels'}` : ''}</small>${etk('c:' + u.id, { cikar: u.id })}</div>${dug('c:' + u.id, 'Remove', g ? `${bin(g)} back` : '', 'ik')}</div>`; };
  const blok = (b, ic) => ic ? `<h3 class="ub_">${b}</h3>${ic}` : '';
  const katalog = i => { const l = V.katalog.filter(u => u.i === i); return blok('What you can add', l.filter(u => !d.var[u.id]).map(ekSat).join('')) + blok('What you have now', l.filter(u => d.var[u.id]).map(varSat).join('')); };

  function yap(k) {
    const [t, id] = k.split(/:(.*)/), ad = d.kasa; if (calisan) return; let ok = false, m = '';
    if (t === 's') { ok = id.length === 2 && id[0] === 'b' ? f.bakim(+id[1]) : f.duzelt(id); m = 'Fixed'; if (ok && f.ariza(id)?.i >= 0) S.akis.bakimYap(f.ariza(id).i, 10); } else if (t === 'e') { ok = f.ekle(id); m = `Added: ${f.urun(id).ad}`; } else if (t === 'c') { ok = f.cikar(id); m = `Removed: ${f.urun(id).ad}`; } else if (t === 'm') { ok = f.musteriEkle(id); m = `Added: ${f.mus(id).ad}`; } else if (t === 'n') { ok = f.musteriCikar(id); m = `Removed: ${f.mus(id).ad}`; } else if (t === 'k') { ok = id === 'al' ? f.krediAl() : f.krediOde(); m = id === 'al' ? 'The loan is in the cash' : 'Loan repaid'; } else if (t === 'g') return git('musteri');
    if (!ok) return; const fark = d.kasa - ad; kay(d); esle(); ciz(); U.haber(`<b>${h(m)}.</b>${fark ? ` Cash ${art(fark)}k TL` : ''}`, 2600);
  }

  // --- Günü çalıştır ---
  async function calistir(n) {
    if (calisan) return; tur++; const g0 = d.gun; let top = 0, k = 0, haber = [], patladi = ''; yeni = []; S.carp = 3; S.git(0); if (yer !== 'saha') git('saha');
    while (k < n && !d.bitti) { calisan = `Running day ${d.gun}`; ciz(); await nefes(); const r = await f.gunKos(kos); k++; top += r.h.kar; kay(d); if (r.haber.length) { haber = r.haber; patladi = r.haber.find(x => /broke down/.test(x)) || ''; yeni = Object.keys(d.sorun).filter(x => d.sorun[x].gun === d.gun); break; } }
    calisan = ''; S.carp = 1; esle(); if (U.sirket !== api) return; if (d.bitti) return son(); sonNot = k > 1 ? `${art(top)}k TL in ${k} ${/^\D?1$/.test(k) ? 'day' : 'days'}` : ''; ciz();
    if (patladi) U.pencere(`<h1>Major breakdown</h1><p>${h(patladi)}</p><button class="dg" id="pT">OK</button>`, () => $('pT').onclick = U.kapat); else if (haber.length) U.haber(`<b>New problem.</b> ${h(haber.join(' '))}`, 5000); else if (k > 1) U.haber(`<b>Days ${g0}-${d.gun - 1} are done.</b> Total profit ${art(top)}k TL`, 4000);
  }

  function ust() {
    const y = f.dun(), son = d.gecmis.length; $('ust').hidden = $('nav').hidden = false; $('nav').style.display = '';
    $('ust').innerHTML = `<button id="gunBtn" aria-label="Cash. Open the accounts"><b class="${d.kasa < 0 ? 'eksi' : ''}">${bin(d.kasa)}</b><span>Cash</span></button><button id="adBtn" aria-label="Day. Open the accounts"><b>Day ${d.gun}${d.serbest ? '' : ` / ${V.sure}`}</b><span>${son ? `Yesterday ${art(y.kar)}k TL` : 'Hasn\'t run yet'}</span></button><button id="sesBtn" aria-pressed="${U.ses.acik}" aria-label="Sound ${U.ses.acik ? 'open' : 'off'}">${im(U.ses.acik ? 'ses' : 'sessiz')}</button><button id="menuBtn" aria-label="Menu">${im('menu')}</button><div id="gunBar" style="width:${d.serbest ? 100 : (d.gun - 1) / V.sure * 100}%"></div>`;
    $('gunBtn').onclick = $('adBtn').onclick = () => git('para'); $('sesBtn').onclick = () => { U.ses.ayarla(!U.ses.acik); ust(); }; $('menuBtn').onclick = U.menu;
    $('nav').innerHTML = [['saha', 'Factory', 'saha'], ['musteri', 'Customers', 'ekip'], ['para', 'Money', 'para']].map(([k, a, i]) => `<button id="n_${k}" ${yer === k ? 'aria-current="page"' : ''}>${im(i)}${a}</button>`).join(''); for (const k of ['saha', 'musteri', 'para']) $('n_' + k).onclick = () => git(k);
    AD.forEach((_, i) => { const n = f.sorunlar(i).length, e = $('e' + i)?.querySelector('b'); if (e) { e.hidden = !n; e.textContent = n; } });
  }

  // --- Fabrika ---
  const serit = () => `<div class="ist" role="group" aria-label="Stations">${NAV.map((n, i) => `<button data-git="${i}" aria-pressed="${i === S.sec}">${n}${i && f.sorunlar(i - 1).length ? `<i aria-label="${f.sorunlar(i - 1).length} ${/^\D?1$/.test(f.sorunlar(i - 1).length) ? 'problem' : 'problems'}">${f.sorunlar(i - 1).length}</i>` : ''}</button>`).join('')}</div>`;
  const farkYaz = y => { const o = d.gecmis.length ? d.gecmis.at(-2) || d.ilk : null; if (!o) return ''; const j = y.saglam - o.saglam, k = Math.round(y.kar) - Math.round(o.kar); return `<p class="frk">Compared to the day before: ${j ? `<b class="${j > 0 ? 'art' : 'eks'}">${art(j)} ${/^\D?1$/.test(art(j)) ? 'wheel' : 'wheels'}</b>` : 'wheels the same'}, ${k ? `profit <b class="${k > 0 ? 'art' : 'eks'}">${art(k)}k TL</b>` : 'profit the same'}</p>`; };
  function saha() {
    const i = S.sec, y = f.dun(), ks = $('ky')?.dataset.i === String(i) ? $('ky').scrollTop : 0; let ust_, ic;
    if (!i) { const l = f.sorunlar(); ust_ = `<div class="ozt"><p>The line is held back by <b>${kucult(AD[y.dar])}</b></p><div class="uc3"><span><b>${sy(y.saglam)}</b>wheels made</span><span><b>${sy(y.satis)}/${sy(y.talep)}</b>sold</span><span><b class="${y.kar < 0 ? 'eks' : 'art'}">${art(y.kar)}</b>k TL profit</span></div>${farkYaz(y)}</div>`; ic = blok(l.length ? `Problems (${l.length})` : '', l.map(s => sorSat(s, true)).join('') || ' ') + (l.length ? '' : '<p class="kucuk" style="padding:6px 0">No open problems. To raise output, tap the station that holds the line back.</p>') + `<h3 class="ub_">For the whole line</h3>` + V.katalog.filter(u => u.i === -1).map(u => d.var[u.id] ? varSat(u) : ekSat(u)).join(''); }
    else { const q = y.yer[i - 1], s = f.soz(i - 1), sg = Math.round((i === 2 && d.var.tezgah2 ? Math.min(d.saglik[1], d.saglik[4]) : d.saglik[i - 1]) * 100), l = f.sorunlar(i - 1), bak = d.var.bakimci ? 100 : sg, gun = q.dolu >= 20 ? `Idle ${q.dolu} percent of yesterday because it was full ahead.` : q.bekle >= 25 && y.dar !== i - 1 ? `Idle ${q.bekle} percent of yesterday because no wheels came.` : 'It hardly waited at all yesterday.';
      ust_ = `<div class="bas"><h1>${AD[i - 1]}</h1><span class="dr" id="dr"></span></div><p class="kucuk">${y.dar === i - 1 ? '<b class="eks">This station holds the line back.</b> ' : ''}${gun}</p>`;
      ic = (s ? `<div class="szk">${portre(s.kisi, 36)}<p><b>${h(V.kisiler[s.kisi])}:</b> ${h(s.metin)}</p></div>` : '') + blok(l.length ? `Problems (${l.length})` : '', l.map(x => sorSat(x)).join('')) + katalog(i - 1) + (l.some(x => x.id[0] === 'b' && x.id.length === 2) ? '' : `<h3 class="ub_">Machine condition</h3><div class="ur"><div><div class="olk"><span>Good</span><b>%${bak}</b><i style="--w:${bak}%;--k:${bak < 55 ? 'var(--kor)' : 'var(--yesil)'}"></i></div><small>${d.var.bakimci ? 'The night crew prepares it every morning' : 'Drops as it runs, breakdowns start below 40 percent'}</small></div>${d.var.bakimci || sg > 95 ? '' : dug('s:b' + (i - 1), 'Do maintenance', bin(V.bakim.maliyet[i - 1]), 'ik', !f.yeter(V.bakim.maliyet[i - 1]))}</div>`); }
    $('govde').innerHTML = `<section id="saha" class="fab">${ust_}<div class="ky" id="ky" data-i="${i}">${ic}</div><div class="iki cal">${calisan ? `<button class="dg" disabled style="grid-column:1/-1">${calisan}</button>` : `<button class="dg" id="g1">Run the day</button><button class="dg ik" id="g5">Run 5 days</button>`}</div>${serit()}</section>`;
    $('ky').scrollTop = ks; S.pay(52, innerHeight - $('saha').getBoundingClientRect().top); hep('[data-git]', x => ist(+x.git)); if ($('g1')) { $('g1').onclick = () => calistir(1); $('g5').onclick = () => calistir(5); } api.kare();
  }
  const ist = i => { S.git(i); if (yer !== 'saha') git('saha'); else ciz(); };

  // --- Müşteri ve para ---
  const ekran = ic => { const ks = $('mi')?.dataset.k === yer ? $('mi').scrollTop : 0; $('govde').innerHTML = `<section class="ekran"><div class="ic" id="mi" data-k="${yer}"><div class="fsy">${ic}</div></div></section>`; $('mi').scrollTop = ks; };
  function musteri() {
    const y = f.dun(), t = f.talep(), mz = f.malzeme() + V.ekonomi.boya, sat = (m, v) => `<div class="ur"><div><b>${h(m.ad)}</b><small>${m.adet} ${/^\D?1$/.test(m.adet) ? 'wheel' : 'wheels'} a day at ${tl(m.fiyat)} each. After material, ${tl(m.fiyat - mz)} remain per wheel.</small>${etk((v ? 'n:' : 'm:') + m.id, v ? { musteriCikar: m.id } : { musteriEkle: m.id })}</div>${dug((v ? 'n:' : 'm:') + m.id, v ? 'Remove' : 'Add', '', v ? 'ik' : '')}</div>`;
    ekran(`<h1>Customers</h1><div class="sonuc"><div><small>Promised per day</small><b>${sy(t)}</b></div><div><small>Good wheels yesterday</small><b>${sy(y.saglam)}</b></div><div><small>Waiting in stock</small><b>${sy(d.stok)}</b></div></div><p class="kucuk">${y.saglam + d.stok / 5 < t - 3 ? 'The line can\'t keep your promise. You pay a 300 TL penalty for every missing wheel.' : y.saglam > t + 5 ? `The line makes ${sy(y.saglam - t)} extra ${/^\D?1$/.test(sy(y.saglam - t)) ? 'wheel' : 'wheels'} a day. You can take a new customer.` : 'Promise and output are in balance.'}</p>${blok('Your customers', V.musteriler.filter(m => m.id in d.musteri).map(m => sat(m, 1)).join(''))}${blok('Want to order', V.musteriler.filter(m => !(m.id in d.musteri)).map(m => sat(m, 0)).join(''))}`);
  }
  const GIDER = [['malzeme', 'Ingots'], ['boya', 'Paint and energy'], ['iscilik', 'Line crew wages'], ['ek', 'Added staff and rentals'], ['genel', 'Building, electricity, other'], ['ceza', 'Penalty for missing wheels'], ['faiz', 'Interest']];
  function cizgi(l) { // kasa, gün gün. Tek seri: adı başlıkta, son değer çizginin ucunda
    const W = 340, H = 132, x0 = 6, x1 = 282, en = Math.max(...l, 0), az = Math.min(...l, 0), X = i => x0 + (x1 - x0) * i / Math.max(1, l.length - 1), Y = v => 12 + (H - 34) * (en - v) / Math.max(1, en - az), n = l.length - 1;
    return `<svg class="kas" id="kas" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Cash started at ${bin(l[0])}, now ${bin(l[n])}"><path d="M${x0} ${Y(0)}H${x1}" stroke="#c9cec9"/><path d="M${l.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}" fill="none" stroke="#2f5a4f" stroke-width="2" stroke-linejoin="round"/><g id="kis" hidden><path stroke="#566160" stroke-dasharray="3 3"/></g><circle id="kno" cx="${X(n)}" cy="${Y(l[n])}" r="4.500" fill="#2f5a4f" stroke="#fff" stroke-width="2"/><text x="${x1 + 9}" y="${Y(l[n]) + 5}" class="deg">${sy(l[n])}</text><text x="${x0}" y="${H - 6}">Start</text><text x="${x1}" y="${H - 6}" text-anchor="end">Day ${n}</text></svg><p class="kucuk" id="kyz" aria-live="polite">Tap the line to see the cash on that day.</p>`;
  }
  function para() {
    const y = f.dun(), g = d.gecmis, v = f.varlik(), H = V.esik.terfi, kasalar = [V.baslangic.kasa, ...g.map(x => x.kasa)], sat = (a, b, s = '') => `<tr class="${s}"><td>${a}</td><td class="s">${b}</td></tr>`, jm = f.jantMaliyeti(), ort = y.satis ? y.gelir / y.satis : 0;
    ekran(`<h1>Money</h1>${d.serbest ? '' : `<div class="olk"><span>Factory value ${bin(v)}</span><b>Target ${sy(H)}</b><i style="--w:${Math.max(0, Math.min(100, v / H * 100))}%;--k:var(--yesil)"></i></div><p class="kucuk">Cash, plus the resale value of the machines (${bin(f.makineDeger())}), minus debt (${bin(d.kredi)}).</p>`}
    <h3 class="ub_">${g.length ? `Accounts for day ${y.gun}, k TL` : 'Accounts for the day before you came, k TL'}</h3><table>${sat(`Sales, ${sy(y.satis)} ${/^\D?1$/.test(sy(y.satis)) ? 'wheel' : 'wheels'}`, '+' + sy(y.gelir))}${GIDER.filter(([k]) => y.gider[k] >= .5).map(([k, a]) => sat(a, '−' + sy(y.gider[k]))).join('')}<tfoot>${sat('Profit of the day', art(y.kar), y.kar < 0 ? 'eks' : 'art')}</tfoot></table>${y.harca ? `<p class="kucuk">That day you also spent ${bin(y.harca)} on fixes and investments.</p>` : ''}
    <div class="sonuc" style="grid-template-columns:1fr 1fr"><div><small>What one wheel costs you</small><b>${tl(jm)}</b></div><div><small>Average selling price</small><b>${tl(ort)}</b></div></div><p class="kucuk">Wages and building costs are fixed. The more wheels you make, the smaller the share per wheel.</p>
    ${g.length > 1 ? `<h3 class="ub_">Cash, k TL</h3>${cizgi(kasalar)}` : ''}
    <h3 class="ub_">Bank loan</h3><div class="ur"><div><b>You owe ${bin(d.kredi)}</b><small>You can borrow up to ${bin(V.kredi.enCok)}. Interest is 1.5 percent a day: ${(V.kredi.adim * V.ekonomi.krediFaiz).toFixed(1)}k TL for every ${sy(V.kredi.adim)}k TL.</small></div><div class="ikd">${dug('k:al', 'Borrow', bin(V.kredi.adim), '', d.kredi >= V.kredi.enCok)}${d.kredi ? dug('k:ode', 'Repay', bin(Math.min(V.kredi.adim, d.kredi)), 'ik', d.kasa < Math.min(V.kredi.adim, d.kredi)) : ''}</div></div>
    ${blok('What you did', d.defter.length ? `<table class="blg"><tr><th>Day</th><th>Item</th><th class="s">k TL</th></tr>${d.defter.slice().reverse().map(x => `<tr><td>${x.gun}</td><td>${h(x.ad)}${x.gercek !== undefined ? `<br><span class="${x.gercek >= 3 ? 'art' : 'kucuk'}">${x.gercek >= 3 ? `First day +${sy(x.gercek)} ${/^\D?1$/.test(sy(x.gercek)) ? 'wheel' : 'wheels'}` : 'No extra output on the first day'}</span>` : ''}</td><td class="s">${x.tl ? art(x.tl) : '0'}</td></tr>`).join('')}</table>` : '')}
    ${g.length ? `<details class="kut" style="margin-top:14px"><summary>Day by day table</summary><table><tr><th>Day</th><th>Wheels</th><th>Sales</th><th class="s">Profit</th><th class="s">Cash</th></tr>${g.slice().reverse().map(x => `<tr><td>${x.gun}</td><td>${sy(x.saglam)}</td><td>${sy(x.satis)}/${sy(x.talep)}</td><td class="s">${art(x.kar)}</td><td class="s">${sy(x.kasa)}</td></tr>`).join('')}</table></details>` : ''}<p class="kucuk" style="padding-top:12px">All amounts are fictional and not taken from a real factory.</p>`);
    const e = $('kas'); if (e) e.onpointerdown = e.onpointermove = q => { const r = e.getBoundingClientRect(), n = kasalar.length - 1, i = Math.max(0, Math.min(n, Math.round(((q.clientX - r.left) / r.width * 340 - 6) / 276 * n))), X = 6 + 276 * i / n, en = Math.max(...kasalar, 0), az = Math.min(...kasalar, 0); $('kno').setAttribute('cx', X); $('kno').setAttribute('cy', 12 + 98 * (en - kasalar[i]) / Math.max(1, en - az)); $('kyz').textContent = i ? `At the end of day ${i}: cash ${bin(kasalar[i])}, profit of the day ${art(g[i - 1].kar)}k TL.` : `Cash at the start: ${bin(kasalar[0])}.`; };
  }

  // --- Dönem sonu ---
  function son() {
    const s = f.sonuc(), M = V.son[s], y = f.yorum(), g = d.gecmis, i0 = d.ilk.saglam, li = l => `<ul>${l.map(x => `<li>${h(x)}</li>`).join('')}</ul>`; S.acik = false; $('haber').innerHTML = ''; $('nav').hidden = $('ust').hidden = true; $('govde').innerHTML = '';
    $('ek').innerHTML = `<div class="son"><div><header><div class="bas" style="justify-content:flex-start">${portre('genel', 64)}<div><h1>${h(M.baslik)}</h1><p>${h(d.ad)}, ${g.length} ${/^\D?1$/.test(g.length) ? 'day' : 'days'}</p></div></div></header><div class="mektup"><p>${satirla(f.doldur(M.metin))}</p></div><div class="sonuc"><div><small>Factory value, target ${sy(V.esik.terfi)}</small><b>${sy(f.varlik())}</b></div><div><small>Daily output, was ${sy(i0)}</small><b>${sy(f.dun().saglam)}</b></div><div><small>Daily profit, was ${sy(d.ilk.kar)}</small><b>${sy(f.dun().kar)}</b></div></div>${g.length > 1 ? `<section><h2>Cash, k TL</h2>${cizgi([V.baslangic.kasa, ...g.map(x => x.kasa)]).replace(/<p[ >].*$/, '')}</section>` : ''}${y.iyi.length ? `<section><h2>What you did well</h2>${li(y.iyi)}</section>` : ''}${y.kac.length ? `<section><h2>What you missed</h2>${li(y.kac)}</section>` : ''}<section><h2>The methods you used</h2><div class="for">${V.yontem.map(x => `<div><b>${h(x.ad)}</b><code>${h(x.f)}</code></div>`).join('')}</div></section><p class="kucuk">Wheel counts come from the simulation. All amounts are fictional, not data from a real factory.</p>${s === 'iflas' ? '' : '<button class="dg" id="sD">Keep running the factory</button>'}<button class="dg ${s === 'iflas' ? '' : 'ik'}" id="sB">Play again</button><button class="dg ik" id="sP">Internship plan</button></div></div>`;
    if ($('sD')) $('sD').onclick = () => { d.serbest = true; d.bitti = ''; kay(d); S.acik = true; $('ek').innerHTML = ''; esle(); git('saha'); }; $('sB').onclick = bastan; $('sP').onclick = () => { $('ek').innerHTML = ''; U.planAc(son); };
  }
  function karsila() { U.pencere(`<h1>The factory is yours, ${h(d.ad.split(' ')[0])}</h1><p>${satirla(f.doldur(V.gorev))}</p><ol class="nas"><li><b>See.</b> Tap a station with a red number and read the problem and what it costs per day.</li><li><b>Decide.</b> Fix, add or remove. The cost and the gain are written next to it.</li><li><b>Run.</b> Run the day and watch how the cash changes.</li></ol><p class="kucuk">Wheel counts come from the simulation. Amounts are fictional.</p><button class="dg" id="pB">Start</button>`, () => $('pB').onclick = () => { d.gordu = 1; kay(d); U.kapat(); }); }

  function git(k) { if (k !== yer && $('ek').innerHTML && !$('pen')) return; yer = k; S.acik = k === 'saha'; ciz(); }
  function ciz() { const im_ = durumImza(); if (im_ !== imza) { imza = im_; sonuclar = new Map(); } if (f.bellek.size > 400) f.bellek.clear(); kuyruk = []; ust(); yer === 'saha' ? saha() : yer === 'musteri' ? musteri() : para(); hep('[data-yap]', x => yap(x.yap)); if (!calisan) hesapla(); }
  function esle() { S.donat(V.katalog.filter(u => u.gorsel && d.var[u.id]).map(u => u.gorsel)); S.zaman(f.ayar(), V.tohum + d.gun, 60); U.gorunum(U.isik ?? false, V.tohum, d.gun); }

  const gorunur = () => U.sirket === api && yer === 'saha' && !$('pen');
  for (const k in S.etiket) delete S.etiket[k]; $('etiket').innerHTML = AD.map((n, i) => `<button class="et" id="e${i}" tabindex="-1"><span><i></i>${n}<b class="sn" hidden></b></span></button>`).join('');
  AD.forEach((_, i) => { S.etiket['e' + i] = { e: $('e' + i), p: YERI[i], kenar: true, g: () => gorunur() && !S.sec }; $('e' + i).onclick = () => ist(i + 1); }); for (const k of ['usta', 'operator', 'boyaci', 'depo']) { const q = S.kisi[k], [x, z, r] = q.userData.ev || [q.position.x, q.position.z, q.rotation.y]; q.position.set(x, 0, z); q.rotation.y = r; q.visible = true; }
  const api = { f, ciz, esle, git, ist, calistir, get calisan() { return calisan; }, get bekler() { return !!calisan || document.querySelectorAll('[data-etk] .kucuk').length > 0 && [...document.querySelectorAll('[data-etk]')].some(x => x.textContent === 'Working out the effect'); },
    kare() { if (yer !== 'saha' || !S.sec || !$('dr')) return; const i = S.sec - 1; let r = DURUM[S.akis.is[i].durum]; if (i === 2 && S.akis.is[2].durum === 'bekle' && S.akis.kuyruk(2)) r = DURUM.calisiyor; if (r && $('dr').textContent !== r[0]) { $('dr').textContent = r[0]; $('dr').style.setProperty('--r', r[1]); } },
    boyut() { const e = $('saha'); if (e) S.pay(52, innerHeight - e.getBoundingClientRect().top); }, birak() { tur++; S.donat([]); S.carp = 1; },
    async ac() { isciKur(); S.git(0, true); esle(); if (!d.ilk) { await f.baslat(kos); kay(d); } if (d.bitti) son(); else { git('saha'); if (!d.gordu) karsila(); } } };
  return api;
}
