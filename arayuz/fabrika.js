// Fabrika yönetimi ekranı: istasyona dokun, sorunu ve parasını gör, düzelt, ekle, çıkar, günü çalıştır. Kurallar oyun/fabrika.js içinde.
import { AD, vardiyaParca } from '../akis.js';
import { bin, sy, tl } from '../oyun/fabrika.js';
import { $, h, im, satirla } from './ortak.js';
import { portre } from './portre.js';
import { YERI } from '../sahne.js';
import { DURUM } from './saha.js';

const NAV = ['Genel', ...AD], kucult = s => s.toLocaleLowerCase('tr'), art = x => (x > 0 ? '+' : '') + sy(x), nefes = () => new Promise(r => setTimeout(r));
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
    if (!e) return '<span class="kucuk">Etkisi hesaplanıyor</span>'; const u = V.katalog.find(q => q.id === (x.ekle || x.cikar)), k = Math.round(e.kar), renk = (iyi, m) => `<span class="${iyi === null ? 'kucuk' : iyi ? 'art' : 'eks'}">${m}</span>`;
    if (x.duzelt || x.bakim !== undefined) { const s = x.duzelt && f.ariza(x.duzelt); if (s?.risk) return renk(false, 'Çıktı henüz düşmedi, kırılma riski var'); return k >= 1 ? renk(false, `Günde yaklaşık ${bin(k)} kaybettiriyor${e.jant > 0 ? `, ${e.jant} jant` : ''}`) : e.jant > 0 ? renk(null, `Günde ${e.jant} jant eksiltiyor, şu an o jantı alacak müşteri yok`) : renk(null, 'Şu an çıktıyı düşürmüyor'); }
    if (x.musteriCikar) return k < 0 ? renk(true, `Günde ${bin(-k)} kazandırıyor`) : renk(k > 0 ? false : null, k ? `Çıkarırsan günde +${bin(k)}` : 'Şu an kâra etkisi yok');
    if (x.musteriEkle) return renk(k > 0 ? true : k < 0 ? false : null, k ? `Günde ${art(k)} bin TL` : 'Kârı değiştirmez');
    if (x.cikar === 'bakimci') return renk(null, 'Çıkarırsan makineler her gün yıpranır, arıza başlar');
    if (x.ekle === 'bakimci') return renk(k > 0 ? true : null, `${e.jant > 0 ? `+${e.jant} jant. ` : ''}Yıpranmayı durdurur, makineler her sabah hazır olur`);
    if (x.cikar) return k > 0 ? renk(true, `Çıkarırsan günde +${bin(k)}, ${e.jant < 0 ? `${-e.jant} jant azalır` : 'çıktı düşmez'}`) : k < 0 ? renk(null, `Günde ${bin(-k)} kazandırıyor`) : renk(null, e.jant < 0 ? `Çıkarırsan ${-e.jant} jant azalır` : 'Şu an kâra etkisi yok');
    if (e.talepte && k < 1) return renk(null, `+${e.jant} jant çıkar ama alacak müşteri yok. Önce müşteri ekle`);
    if (e.jant <= 0 && !(k > 0)) return renk(null, `Çıktıyı artırmaz${e.dar !== u.i ? `, hattı ${kucult(AD[e.dar])} yavaşlatıyor` : ''}${u.gunluk ? `. Günde ${bin(u.gunluk)} gider` : ''}`);
    return renk(k > 0, `${e.jant > 0 ? `+${e.jant} jant, ` : ''}günde ${art(k)} bin TL${e.geri ? `. ${e.geri} günde kendini öder` : ''}${e.talepte ? '. Müşteri eklersen artar' : ''}`);
  };
  const etk = (id, x) => { const y = sonuclar.get(id); if (!y) kuyruk.push([id, x]); return `<span data-etk="${id}">${etkiYaz(x, y)}</span>`; };
  async function hesapla() { const no = ++tur, l = kuyruk; kuyruk = []; for (const [id, x] of l) { await nefes(); if (no !== tur || calisan) return; const e = await f.etki(x, kos); if (no !== tur) return; sonuclar.set(id, e); document.querySelectorAll(`[data-etk="${id}"]`).forEach(q => q.innerHTML = etkiYaz(x, e)); }
    // Boş kalan işçi, oyuncunun en çok bakacağı yeri önden hesaplar: sorunlar ve hattı yavaşlatan istasyon
    if (!isciler.some(q => q.hazir)) return; const on = [...f.sorunlar().filter(s => s.dene).map(s => ['s:' + s.id, s.dene]), ...V.katalog.filter(u => u.i === f.dun().dar && !d.var[u.id]).map(u => ['e:' + u.id, { ekle: u.id }])];
    for (const [id, x] of on) if (!sonuclar.has(id)) { if (no !== tur || calisan) return; const e = await f.etki(x, kos); if (no !== tur) return; sonuclar.set(id, e); } }

  // --- Satırlar ---
  const dug = (id, ad, para, ek = '', kapali = false) => `<button class="ub ${ek}" data-yap="${id}" ${kapali || calisan ? 'disabled' : ''}><b>${h(ad)}</b>${para ? `<small>${para}</small>` : ''}</button>`;
  const eksik = m => m > 0 && d.kasa < m ? `<span class="kucuk">Kasada ${bin(m - Math.max(0, d.kasa))} eksik</span>` : '';
  const sorSat = (s, yerli) => `<div class="ur ${yeni.includes(s.id) ? 'yeni' : ''}"><div>${yerli && s.i >= 0 ? `<small class="yr">${AD[s.i]}</small>` : ''}<b>${h(s.ad)}</b><small>${h(s.ne)}</small>${s.dene ? etk('s:' + s.id, s.dene) : ''}${s.git ? '' : eksik(s.maliyet)}</div>${dug((s.git ? 'g:' : 's:') + s.id, s.dug, s.git ? '' : s.maliyet ? bin(s.maliyet) : 'Ücretsiz', s.git ? 'ik' : 'kor', !s.git && !f.yeter(s.maliyet))}</div>`;
  const ucret = u => u.maliyet ? bin(u.maliyet) : `günde ${sy(u.gunluk)} bin`;
  const ekSat = u => `<div class="ur"><div><b>${h(u.ad)}</b><small>${h(u.ne)}${u.maliyet && u.gunluk ? `. Günlük gideri ${bin(u.gunluk)}` : ''}</small>${etk('e:' + u.id, { ekle: u.id })}${eksik(u.maliyet)}</div>${dug('e:' + u.id, 'Ekle', ucret(u), '', !f.yeter(u.maliyet))}</div>`;
  const varSat = u => { const g = f.geriDeger(u.id); return `<div class="ur"><div><b>${h(u.ad)}</b><small>${u.gunluk ? `Günde ${bin(u.gunluk)} gider` : h(u.ne)}${d.var[u.id].gercek !== undefined ? `. İlk gün ${art(d.var[u.id].gercek)} jant` : ''}</small>${etk('c:' + u.id, { cikar: u.id })}</div>${dug('c:' + u.id, 'Çıkar', g ? `${bin(g)} geri` : '', 'ik')}</div>`; };
  const blok = (b, ic) => ic ? `<h3 class="ub_">${b}</h3>${ic}` : '';
  const katalog = i => { const l = V.katalog.filter(u => u.i === i); return blok('Ekleyebileceklerin', l.filter(u => !d.var[u.id]).map(ekSat).join('')) + blok('Şu an var olanlar', l.filter(u => d.var[u.id]).map(varSat).join('')); };

  function yap(k) {
    const [t, id] = k.split(/:(.*)/), ad = d.kasa; if (calisan) return; let ok = false, m = '';
    if (t === 's') { ok = id.length === 2 && id[0] === 'b' ? f.bakim(+id[1]) : f.duzelt(id); m = 'Düzeltildi'; if (ok && f.ariza(id)?.i >= 0) S.akis.bakimYap(f.ariza(id).i, 10); } else if (t === 'e') { ok = f.ekle(id); m = `${f.urun(id).ad} eklendi`; } else if (t === 'c') { ok = f.cikar(id); m = `${f.urun(id).ad} çıkarıldı`; } else if (t === 'm') { ok = f.musteriEkle(id); m = `${f.mus(id).ad} eklendi`; } else if (t === 'n') { ok = f.musteriCikar(id); m = `${f.mus(id).ad} çıkarıldı`; } else if (t === 'k') { ok = id === 'al' ? f.krediAl() : f.krediOde(); m = id === 'al' ? 'Kredi kasaya geçti' : 'Kredi ödendi'; } else if (t === 'g') return git('musteri');
    if (!ok) return; const fark = d.kasa - ad; kay(d); esle(); ciz(); U.haber(`<b>${h(m)}.</b>${fark ? ` Kasa ${art(fark)} bin TL` : ''}`, 2600);
  }

  // --- Günü çalıştır ---
  async function calistir(n) {
    if (calisan) return; tur++; const g0 = d.gun; let top = 0, k = 0, haber = [], patladi = ''; yeni = []; S.carp = 3; S.git(0); if (yer !== 'saha') git('saha');
    while (k < n && !d.bitti) { calisan = `${d.gun}. gün çalışıyor`; ciz(); await nefes(); const r = await f.gunKos(kos); k++; top += r.h.kar; kay(d); if (r.haber.length) { haber = r.haber; patladi = r.haber.find(x => /dağıldı/.test(x)) || ''; yeni = Object.keys(d.sorun).filter(x => d.sorun[x].gun === d.gun); break; } }
    calisan = ''; S.carp = 1; esle(); if (U.sirket !== api) return; if (d.bitti) return son(); sonNot = k > 1 ? `${k} günde ${art(top)} bin TL` : ''; ciz();
    if (patladi) U.pencere(`<h1>Büyük arıza</h1><p>${h(patladi)}</p><button class="dg" id="pT">Tamam</button>`, () => $('pT').onclick = U.kapat); else if (haber.length) U.haber(`<b>Yeni sorun.</b> ${h(haber.join(' '))}`, 5000); else if (k > 1) U.haber(`<b>${g0}-${d.gun - 1}. günler bitti.</b> Toplam kâr ${art(top)} bin TL`, 4000);
  }

  function ust() {
    const y = f.dun(), son = d.gecmis.length; $('ust').hidden = $('nav').hidden = false; $('nav').style.display = '';
    $('ust').innerHTML = `<button id="gunBtn" aria-label="Kasa. Hesabı aç"><b class="${d.kasa < 0 ? 'eksi' : ''}">${bin(d.kasa)}</b><span>Kasa</span></button><button id="adBtn" aria-label="Gün. Hesabı aç"><b>${d.gun}. gün${d.serbest ? '' : ` / ${V.sure}`}</b><span>${son ? `Dün ${art(y.kar)} bin TL` : 'Henüz çalışmadı'}</span></button><button id="sesBtn" aria-pressed="${U.ses.acik}" aria-label="Ses ${U.ses.acik ? 'açık' : 'kapalı'}">${im(U.ses.acik ? 'ses' : 'sessiz')}</button><button id="menuBtn" aria-label="Menü">${im('menu')}</button><div id="gunBar" style="width:${d.serbest ? 100 : (d.gun - 1) / V.sure * 100}%"></div>`;
    $('gunBtn').onclick = $('adBtn').onclick = () => git('para'); $('sesBtn').onclick = () => { U.ses.ayarla(!U.ses.acik); ust(); }; $('menuBtn').onclick = U.menu;
    $('nav').innerHTML = [['saha', 'Fabrika', 'saha'], ['musteri', 'Müşteri', 'ekip'], ['para', 'Para', 'para']].map(([k, a, i]) => `<button id="n_${k}" ${yer === k ? 'aria-current="page"' : ''}>${im(i)}${a}</button>`).join(''); for (const k of ['saha', 'musteri', 'para']) $('n_' + k).onclick = () => git(k);
    AD.forEach((_, i) => { const n = f.sorunlar(i).length, e = $('e' + i)?.querySelector('b'); if (e) { e.hidden = !n; e.textContent = n; } });
  }

  // --- Fabrika ---
  const serit = () => `<div class="ist" role="group" aria-label="İstasyonlar">${NAV.map((n, i) => `<button data-git="${i}" aria-pressed="${i === S.sec}">${n}${i && f.sorunlar(i - 1).length ? `<i aria-label="${f.sorunlar(i - 1).length} sorun">${f.sorunlar(i - 1).length}</i>` : ''}</button>`).join('')}</div>`;
  const farkYaz = y => { const o = d.gecmis.length ? d.gecmis.at(-2) || d.ilk : null; if (!o) return ''; const j = y.saglam - o.saglam, k = Math.round(y.kar) - Math.round(o.kar); return `<p class="frk">Önceki güne göre ${j ? `<b class="${j > 0 ? 'art' : 'eks'}">${art(j)} jant</b>` : 'jant aynı'}, ${k ? `kâr <b class="${k > 0 ? 'art' : 'eks'}">${art(k)} bin TL</b>` : 'kâr aynı'}</p>`; };
  function saha() {
    const i = S.sec, y = f.dun(), ks = $('ky')?.dataset.i === String(i) ? $('ky').scrollTop : 0; let ust_, ic;
    if (!i) { const l = f.sorunlar(); ust_ = `<div class="ozt"><p>Hattı <b>${kucult(AD[y.dar])}</b> yavaşlatıyor</p><div class="uc3"><span><b>${sy(y.saglam)}</b>jant çıktı</span><span><b>${sy(y.satis)}/${sy(y.talep)}</b>satıldı</span><span><b class="${y.kar < 0 ? 'eks' : 'art'}">${art(y.kar)}</b>bin TL kâr</span></div>${farkYaz(y)}</div>`; ic = blok(l.length ? `Sorunlar (${l.length})` : '', l.map(s => sorSat(s, true)).join('') || ' ') + (l.length ? '' : '<p class="kucuk" style="padding:6px 0">Açık sorun yok. Çıktıyı artırmak için hattı yavaşlatan istasyona dokun.</p>') + `<h3 class="ub_">Bütün hat için</h3>` + V.katalog.filter(u => u.i === -1).map(u => d.var[u.id] ? varSat(u) : ekSat(u)).join(''); }
    else { const q = y.yer[i - 1], s = f.soz(i - 1), sg = Math.round((i === 2 && d.var.tezgah2 ? Math.min(d.saglik[1], d.saglik[4]) : d.saglik[i - 1]) * 100), l = f.sorunlar(i - 1), bak = d.var.bakimci ? 100 : sg, gun = q.dolu >= 20 ? `İlerisi dolu olduğu için dün boş geçen süre yüzde ${q.dolu}.` : q.bekle >= 25 && y.dar !== i - 1 ? `Jant gelmediği için dün boş geçen süre yüzde ${q.bekle}.` : 'Dün neredeyse hiç beklemedi.';
      ust_ = `<div class="bas"><h1>${AD[i - 1]}</h1><span class="dr" id="dr"></span></div><p class="kucuk">${y.dar === i - 1 ? '<b class="eks">Hattı burası yavaşlatıyor.</b> ' : ''}${gun}</p>`;
      ic = (s ? `<div class="szk">${portre(s.kisi, 36)}<p><b>${h(V.kisiler[s.kisi])}:</b> ${h(s.metin)}</p></div>` : '') + blok(l.length ? `Sorunlar (${l.length})` : '', l.map(x => sorSat(x)).join('')) + katalog(i - 1) + (l.some(x => x.id[0] === 'b' && x.id.length === 2) ? '' : `<h3 class="ub_">Makine durumu</h3><div class="ur"><div><div class="olk"><span>Sağlam</span><b>%${bak}</b><i style="--w:${bak}%;--k:${bak < 55 ? 'var(--kor)' : 'var(--yesil)'}"></i></div><small>${d.var.bakimci ? 'Gece bakım ekibi her sabah hazırlıyor' : 'Çalıştıkça düşer, yüzde 40 altında arıza başlar'}</small></div>${d.var.bakimci || sg > 95 ? '' : dug('s:b' + (i - 1), 'Bakım yap', bin(V.bakim.maliyet[i - 1]), 'ik', !f.yeter(V.bakim.maliyet[i - 1]))}</div>`); }
    $('govde').innerHTML = `<section id="saha" class="fab">${ust_}<div class="ky" id="ky" data-i="${i}">${ic}</div><div class="iki cal">${calisan ? `<button class="dg" disabled style="grid-column:1/-1">${calisan}</button>` : `<button class="dg" id="g1">Günü çalıştır</button><button class="dg ik" id="g5">5 gün çalıştır</button>`}</div>${serit()}</section>`;
    $('ky').scrollTop = ks; S.pay(52, innerHeight - $('saha').getBoundingClientRect().top); hep('[data-git]', x => ist(+x.git)); if ($('g1')) { $('g1').onclick = () => calistir(1); $('g5').onclick = () => calistir(5); } api.kare();
  }
  const ist = i => { S.git(i); if (yer !== 'saha') git('saha'); else ciz(); };

  // --- Müşteri ve para ---
  const ekran = ic => { const ks = $('mi')?.dataset.k === yer ? $('mi').scrollTop : 0; $('govde').innerHTML = `<section class="ekran"><div class="ic" id="mi" data-k="${yer}"><div class="fsy">${ic}</div></div></section>`; $('mi').scrollTop = ks; };
  function musteri() {
    const y = f.dun(), t = f.talep(), mz = f.malzeme() + V.ekonomi.boya, sat = (m, v) => `<div class="ur"><div><b>${h(m.ad)}</b><small>Günde ${m.adet} jant, jantı ${tl(m.fiyat)}. Malzemeden sonra jant başına ${tl(m.fiyat - mz)} kalır.</small>${etk((v ? 'n:' : 'm:') + m.id, v ? { musteriCikar: m.id } : { musteriEkle: m.id })}</div>${dug((v ? 'n:' : 'm:') + m.id, v ? 'Çıkar' : 'Ekle', '', v ? 'ik' : '')}</div>`;
    ekran(`<h1>Müşteriler</h1><div class="sonuc"><div><small>Söz verdiğin, günde</small><b>${sy(t)}</b></div><div><small>Dün çıkan sağlam jant</small><b>${sy(y.saglam)}</b></div><div><small>Depoda bekleyen</small><b>${sy(d.stok)}</b></div></div><p class="kucuk">${y.saglam + d.stok / 5 < t - 3 ? 'Hat sözünü tutturamıyor. Eksik kalan her jant için 300 TL ceza ödersin.' : y.saglam > t + 5 ? `Hat günde ${sy(y.saglam - t)} jant fazla çıkarıyor. Yeni müşteri alabilirsin.` : 'Söz ile çıktı dengede.'}</p>${blok('Sattıkların', V.musteriler.filter(m => m.id in d.musteri).map(m => sat(m, 1)).join(''))}${blok('Sipariş vermek isteyenler', V.musteriler.filter(m => !(m.id in d.musteri)).map(m => sat(m, 0)).join(''))}`);
  }
  const GIDER = [['malzeme', 'Külçe'], ['boya', 'Boya ve enerji'], ['iscilik', 'Hat ekibinin ücreti'], ['ek', 'Eklediğin eleman ve kiralar'], ['genel', 'Bina, elektrik, diğer'], ['ceza', 'Eksik teslim cezası'], ['faiz', 'Faiz']];
  function cizgi(l) { // kasa, gün gün. Tek seri: adı başlıkta, son değer çizginin ucunda
    const W = 340, H = 132, x0 = 6, x1 = 282, en = Math.max(...l, 0), az = Math.min(...l, 0), X = i => x0 + (x1 - x0) * i / Math.max(1, l.length - 1), Y = v => 12 + (H - 34) * (en - v) / Math.max(1, en - az), n = l.length - 1;
    return `<svg class="kas" id="kas" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Kasa ${bin(l[0])} ile başladı, şimdi ${bin(l[n])}"><path d="M${x0} ${Y(0)}H${x1}" stroke="#c9cec9"/><path d="M${l.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}" fill="none" stroke="#2f5a4f" stroke-width="2" stroke-linejoin="round"/><g id="kis" hidden><path stroke="#566160" stroke-dasharray="3 3"/></g><circle id="kno" cx="${X(n)}" cy="${Y(l[n])}" r="4.500" fill="#2f5a4f" stroke="#fff" stroke-width="2"/><text x="${x1 + 9}" y="${Y(l[n]) + 5}" class="deg">${sy(l[n])}</text><text x="${x0}" y="${H - 6}">Başlangıç</text><text x="${x1}" y="${H - 6}" text-anchor="end">${n}. gün</text></svg><p class="kucuk" id="kyz" aria-live="polite">Çizgiye dokun, o günün kasasını gör.</p>`;
  }
  function para() {
    const y = f.dun(), g = d.gecmis, v = f.varlik(), H = V.esik.terfi, kasalar = [V.baslangic.kasa, ...g.map(x => x.kasa)], sat = (a, b, s = '') => `<tr class="${s}"><td>${a}</td><td class="s">${b}</td></tr>`, jm = f.jantMaliyeti(), ort = y.satis ? y.gelir / y.satis : 0;
    ekran(`<h1>Para</h1>${d.serbest ? '' : `<div class="olk"><span>Fabrikanın değeri ${bin(v)}</span><b>Hedef ${sy(H)}</b><i style="--w:${Math.max(0, Math.min(100, v / H * 100))}%;--k:var(--yesil)"></i></div><p class="kucuk">Kasa, artı makinelerin ikinci el değeri (${bin(f.makineDeger())}), eksi borç (${bin(d.kredi)}).</p>`}
    <h3 class="ub_">${g.length ? `${y.gun}. günün hesabı, bin TL` : 'Sen gelmeden önceki günün hesabı, bin TL'}</h3><table>${sat(`Satış, ${sy(y.satis)} jant`, '+' + sy(y.gelir))}${GIDER.filter(([k]) => y.gider[k] >= .5).map(([k, a]) => sat(a, '−' + sy(y.gider[k]))).join('')}<tfoot>${sat('Günün kârı', art(y.kar), y.kar < 0 ? 'eks' : 'art')}</tfoot></table>${y.harca ? `<p class="kucuk">O gün ayrıca düzeltme ve yatırıma ${bin(y.harca)} harcadın.</p>` : ''}
    <div class="sonuc" style="grid-template-columns:1fr 1fr"><div><small>Bir jantın sana maliyeti</small><b>${tl(jm)}</b></div><div><small>Ortalama satış fiyatı</small><b>${tl(ort)}</b></div></div><p class="kucuk">Ücret ve bina gideri sabittir. Çok jant çıkarsa jant başına düşen pay küçülür.</p>
    ${g.length > 1 ? `<h3 class="ub_">Kasa, bin TL</h3>${cizgi(kasalar)}` : ''}
    <h3 class="ub_">Banka kredisi</h3><div class="ur"><div><b>Borcun ${bin(d.kredi)}</b><small>En çok ${bin(V.kredi.enCok)} alabilirsin. Faizi günde yüzde 1,5: her ${sy(V.kredi.adim)} bin TL için ${(V.kredi.adim * V.ekonomi.krediFaiz).toFixed(1).replace('.', ',')} bin TL.</small></div><div class="ikd">${dug('k:al', 'Al', bin(V.kredi.adim), '', d.kredi >= V.kredi.enCok)}${d.kredi ? dug('k:ode', 'Öde', bin(Math.min(V.kredi.adim, d.kredi)), 'ik', d.kasa < Math.min(V.kredi.adim, d.kredi)) : ''}</div></div>
    ${blok('Yaptıkların', d.defter.length ? `<table class="blg"><tr><th>Gün</th><th>İş</th><th class="s">Bin TL</th></tr>${d.defter.slice().reverse().map(x => `<tr><td>${x.gun}</td><td>${h(x.ad)}${x.gercek !== undefined ? `<br><span class="${x.gercek >= 3 ? 'art' : 'kucuk'}">${x.gercek >= 3 ? `İlk gün +${sy(x.gercek)} jant` : 'İlk gün çıktı artmadı'}</span>` : ''}</td><td class="s">${x.tl ? art(x.tl) : '0'}</td></tr>`).join('')}</table>` : '')}
    ${g.length ? `<details class="kut" style="margin-top:14px"><summary>Gün gün tablo</summary><table><tr><th>Gün</th><th>Jant</th><th>Satış</th><th class="s">Kâr</th><th class="s">Kasa</th></tr>${g.slice().reverse().map(x => `<tr><td>${x.gun}</td><td>${sy(x.saglam)}</td><td>${sy(x.satis)}/${sy(x.talep)}</td><td class="s">${art(x.kar)}</td><td class="s">${sy(x.kasa)}</td></tr>`).join('')}</table></details>` : ''}<p class="kucuk" style="padding-top:12px">Bütün tutarlar kurgudur, gerçek bir fabrikadan alınmadı.</p>`);
    const e = $('kas'); if (e) e.onpointerdown = e.onpointermove = q => { const r = e.getBoundingClientRect(), n = kasalar.length - 1, i = Math.max(0, Math.min(n, Math.round(((q.clientX - r.left) / r.width * 340 - 6) / 276 * n))), X = 6 + 276 * i / n, en = Math.max(...kasalar, 0), az = Math.min(...kasalar, 0); $('kno').setAttribute('cx', X); $('kno').setAttribute('cy', 12 + 98 * (en - kasalar[i]) / Math.max(1, en - az)); $('kyz').textContent = i ? `${i}. gün sonunda kasa ${bin(kasalar[i])}, günün kârı ${art(g[i - 1].kar)} bin TL.` : `Başlangıçta kasa ${bin(kasalar[0])}.`; };
  }

  // --- Dönem sonu ---
  function son() {
    const s = f.sonuc(), M = V.son[s], y = f.yorum(), g = d.gecmis, i0 = d.ilk.saglam, li = l => `<ul>${l.map(x => `<li>${h(x)}</li>`).join('')}</ul>`; S.acik = false; $('haber').innerHTML = ''; $('nav').hidden = $('ust').hidden = true; $('govde').innerHTML = '';
    $('ek').innerHTML = `<div class="son"><div><header><div class="bas" style="justify-content:flex-start">${portre('genel', 64)}<div><h1>${h(M.baslik)}</h1><p>${h(d.ad)}, ${g.length} gün</p></div></div></header><div class="mektup"><p>${satirla(f.doldur(M.metin))}</p></div><div class="sonuc"><div><small>Fabrikanın değeri, hedef ${sy(V.esik.terfi)}</small><b>${sy(f.varlik())}</b></div><div><small>Günlük çıktı, önce ${sy(i0)}</small><b>${sy(f.dun().saglam)}</b></div><div><small>Günlük kâr, önce ${sy(d.ilk.kar)}</small><b>${sy(f.dun().kar)}</b></div></div>${g.length > 1 ? `<section><h2>Kasa, bin TL</h2>${cizgi([V.baslangic.kasa, ...g.map(x => x.kasa)]).replace(/<p[ >].*$/, '')}</section>` : ''}${y.iyi.length ? `<section><h2>Neyi iyi yaptın</h2>${li(y.iyi)}</section>` : ''}${y.kac.length ? `<section><h2>Neyi kaçırdın</h2>${li(y.kac)}</section>` : ''}<section><h2>Kullandığın yöntemlerin adı</h2><div class="for">${V.yontem.map(x => `<div><b>${h(x.ad)}</b><code>${h(x.f)}</code></div>`).join('')}</div></section><p class="kucuk">Jant sayıları simülasyondan çıkar. Bütün tutarlar kurgudur, gerçek bir fabrikanın verisi değildir.</p>${s === 'iflas' ? '' : '<button class="dg" id="sD">Fabrikayı işletmeye devam et</button>'}<button class="dg ${s === 'iflas' ? '' : 'ik'}" id="sB">Baştan oyna</button><button class="dg ik" id="sP">Staj planı</button></div></div>`;
    if ($('sD')) $('sD').onclick = () => { d.serbest = true; d.bitti = ''; kay(d); S.acik = true; $('ek').innerHTML = ''; esle(); git('saha'); }; $('sB').onclick = bastan; $('sP').onclick = () => { $('ek').innerHTML = ''; U.planAc(son); };
  }
  function karsila() { U.pencere(`<h1>Fabrika sende, ${h(d.ad.split(' ')[0])}</h1><p>${satirla(f.doldur(V.gorev))}</p><ol class="nas"><li><b>Gör.</b> Kırmızı sayılı istasyona dokun, sorunu ve günde kaç para kaybettirdiğini oku.</li><li><b>Karar ver.</b> Düzelt, ekle ya da çıkar. Maliyeti ve kazancı yanında yazar.</li><li><b>Çalıştır.</b> Günü çalıştır, kasanın nasıl değiştiğine bak.</li></ol><p class="kucuk">Jant sayıları simülasyondan çıkar. Tutarlar kurgudur.</p><button class="dg" id="pB">Başla</button>`, () => $('pB').onclick = () => { d.gordu = 1; kay(d); U.kapat(); }); }

  function git(k) { if (k !== yer && $('ek').innerHTML && !$('pen')) return; yer = k; S.acik = k === 'saha'; ciz(); }
  function ciz() { const im_ = durumImza(); if (im_ !== imza) { imza = im_; sonuclar = new Map(); } if (f.bellek.size > 400) f.bellek.clear(); kuyruk = []; ust(); yer === 'saha' ? saha() : yer === 'musteri' ? musteri() : para(); hep('[data-yap]', x => yap(x.yap)); if (!calisan) hesapla(); }
  function esle() { S.donat(V.katalog.filter(u => u.gorsel && d.var[u.id]).map(u => u.gorsel)); S.zaman(f.ayar(), V.tohum + d.gun, 60); U.gorunum(U.isik ?? false, V.tohum, d.gun); }

  const gorunur = () => U.sirket === api && yer === 'saha' && !$('pen');
  for (const k in S.etiket) delete S.etiket[k]; $('etiket').innerHTML = AD.map((n, i) => `<button class="et" id="e${i}" tabindex="-1"><span><i></i>${n}<b class="sn" hidden></b></span></button>`).join('');
  AD.forEach((_, i) => { S.etiket['e' + i] = { e: $('e' + i), p: YERI[i], kenar: true, g: () => gorunur() && !S.sec }; $('e' + i).onclick = () => ist(i + 1); }); for (const k of ['usta', 'operator', 'boyaci', 'depo']) { const q = S.kisi[k], [x, z, r] = q.userData.ev || [q.position.x, q.position.z, q.rotation.y]; q.position.set(x, 0, z); q.rotation.y = r; q.visible = true; }
  const api = { f, ciz, esle, git, ist, calistir, get calisan() { return calisan; }, get bekler() { return !!calisan || document.querySelectorAll('[data-etk] .kucuk').length > 0 && [...document.querySelectorAll('[data-etk]')].some(x => x.textContent === 'Etkisi hesaplanıyor'); },
    kare() { if (yer !== 'saha' || !S.sec || !$('dr')) return; const i = S.sec - 1; let r = DURUM[S.akis.is[i].durum]; if (i === 2 && S.akis.is[2].durum === 'bekle' && S.akis.kuyruk(2)) r = DURUM.calisiyor; if (r && $('dr').textContent !== r[0]) { $('dr').textContent = r[0]; $('dr').style.setProperty('--r', r[1]); } },
    boyut() { const e = $('saha'); if (e) S.pay(52, innerHeight - e.getBoundingClientRect().top); }, birak() { tur++; S.donat([]); S.carp = 1; },
    async ac() { isciKur(); S.git(0, true); esle(); if (!d.ilk) { await f.baslat(kos); kay(d); } if (d.bitti) son(); else { git('saha'); if (!d.gordu) karsila(); } } };
  return api;
}
