// Giriş noktası: vakayı yükler, sahneyi kurar, ekranlar arasında geçiş yapar, ilerlemeyi telefona yazar.
import { sahneKur, YERI } from './sahne.js';
import { AD } from './akis.js';
import { Oyun, saatYaz, say, ADIM_AD } from './oyun/motor.js';
import { kisaGun } from './oyun/kayit.js';
import { sesKur } from './ses.js';
import { $, h, im } from './arayuz/ortak.js';
import { sahaKur } from './arayuz/saha.js';
import { masaKur } from './arayuz/masa.js';
import { defterKur } from './arayuz/defter.js';
import { onerKur } from './arayuz/oner.js';
import { sonEkran } from './arayuz/son.js';
import { finalKur, stajDefteri } from './arayuz/final.js';
import { fabrikaKur } from './arayuz/fabrika.js';
import { Fabrika } from './oyun/fabrika.js';
import { karne } from './oyun/staj.js';
import { portre } from './arayuz/portre.js';
import { DURUM } from './arayuz/saha.js';
import { tanitim } from './arayuz/tanitim.js';
import { DIL } from './oyun/soz.js';

// Her mühendislik dalının stajı ayrı saklanır. Kayıt: { ad, dal, aktif, oyunlar: { birim: durum }, karne: { birim: sonuç }, guven: { kişi: puan }, sirket: işe alındıktan sonraki dönem }
// Her dilin kaydı ayrıdır: kayıtlı mail ve defter metinleri o dilde yazılmıştır.
const ON = { tr: 'darbogaz.', en: 'darbogaz.en.' }, ESKI = ON[DIL] + 'v1', DAL = ON[DIL] + 'dal', anahtar = (d, dil = DIL) => ON[dil] + (d === 'endustri' ? 'staj' : 'staj.' + d), bellek = {}, // tarayıcı kayda izin vermezse staj bellekte durur
  cub = w => $('cub').style.setProperty('--w', w + '%'), al = y => fetch(new URL(y, import.meta.url)).then(r => r.ok ? r.json() : Promise.reject(Error(y + ' okunamadı')));
const oku = k => { try { return JSON.parse(localStorage.getItem(k)) || bellek[k] || null; } catch { return bellek[k] || null; } };
const stajKay = () => { bellek[anahtar(staj.dal)] = staj; localStorage.setItem(anahtar(staj.dal), JSON.stringify(staj)); localStorage.setItem(DAL, JSON.stringify(staj.dal)); }, sil = () => { delete bellek[anahtar(staj.dal)]; try { localStorage.removeItem(anahtar(staj.dal)); if (staj.dal === 'endustri') localStorage.removeItem(ESKI); } catch { /* kayıt kapalı */ } };
cub(12); const liste = await al('./vakalar/liste.json'), vakalar = {}, vakaAl = async id => vakalar[id] ||= await al('./vakalar/' + liste.birimler.find(b => b.id === id).dosya);
// İlk sürümde başlanmış Üretim haftası yeni kayda taşınır
const dalVar = id => liste.dallar.some(d => d.id === id && d.hazir), sonDal = oku(DAL); let staj = oku(anahtar(dalVar(sonDal) ? sonDal : 'endustri')); if (!staj && (!sonDal || sonDal === 'endustri')) { const e = oku(ESKI); if (e?.vaka) staj = { surum: 1, ad: e.ad, dal: e.dal, aktif: e.vaka, oyunlar: { [e.vaka]: e }, karne: {}, guven: {} }; }
if (staj) staj.dal = dalVar(staj.dal) ? staj.dal : 'endustri';
// Seçilen dalın birimleri. "dal" yazmayan birim Endüstri'nindir, final hepsinde ortaktır.
const birimler = (dal = staj?.dal || 'endustri') => liste.birimler.filter(b => b.final || (b.dal || 'endustri') === dal), dalim = () => liste.dallar.find(d => d.id === (staj?.dal || 'endustri'));
let vaka = await vakaAl(birimler().some(b => b.hazir && !b.final && b.id === staj?.aktif) ? staj.aktif : birimler()[0].id);
const S = await sahneKur($('tuval'), cub), ses = sesKur();
const U = self.__u = { S, ses, vaka, gorunum, liste: { dallar: liste.dallar, get birimler() { return birimler(); } }, dalim, o: null, sayfa: 'saha', haber, git, ciz, yaz, pencere, kapat, esle, gunSonu, ilerle, birimAc, isAc, isler, yeniNot: () => { yaz(); ciz(); }, ipucu, kapanis, ozetler, planAc: plan, menu, sirket: null, get staj() { return staj; } };
let ekranlar; const ekranKur = () => { ekranlar = { saha: sahaKur(U), masa: masaKur(U), defter: defterKur(U), oner: onerKur(U) }; }; ekranKur();

// Tek bildirim görünür: aynı anda gelen mailler tek satırda toplanır
let habSaat = 0, blokSaat = 0, mailSay = 0; const habSil = () => { clearTimeout(blokSaat); $('haber').innerHTML = ''; }; function haber(m, sure = 3400) { $('haber').innerHTML = `<div>${m}</div>`; clearTimeout(habSaat); habSaat = setTimeout(() => $('haber').innerHTML = '', sure); }
let uyardi = false; function yaz() { try { staj.oyunlar[vaka.id] = U.o.d; staj.aktif = vaka.id; stajKay(); } catch { if (!uyardi) { uyardi = true; haber('Bu tarayıcı kayda izin vermiyor. Sayfayı kapatırsan ilerleme silinir.', 7000); } } }
// Günün havası tohumdan gelir: aynı vaka, aynı gün, aynı hava. Yalnız görüntü ve ses, üretimi etkilemez
const HAVAAD = { acik: 'Açık', bulutlu: 'Bulutlu', yagmurlu: 'Yağmurlu' }; function gunHava(tohum, gun) { const x = ((tohum * 7 + gun * 5) % 11 + 11) % 11; return x < 5 ? 'acik' : x < 8 ? 'bulutlu' : 'yagmurlu'; }
function gorunum(gece, tohum, gun) { const hv = U.hava ?? gunHava(tohum, gun); if (S.gece !== gece || S.hava !== hv) { S.vardiya(gece, hv); ses.yagmur(hv === 'yagmurlu'); } }
// Sahnedeki hattı oyun saatine getirir
function esle() { if (U.sayfa === 'sirket') return U.sirket.esle(); const o = U.o, d = o.d; let net = d.dk; for (const b of o.bloklar()) if (b.ad === 'Öğle molası') net -= Math.max(0, Math.min(b.sure, d.dk - b.dk)); S.zaman(o.tamAyar(), d.tohum * 100 + d.gun + 50, net); const aksam = d.dk >= 465; gorunum(U.isik ?? aksam, d.tohum, d.gun); }
function ust() {
  const o = U.o, d = o.d; $('ust').hidden = $('nav').hidden = false; const yeni = d.posta.filter(p => !p.okundu).length;
  $('ust').innerHTML = `<button id="gunBtn" aria-label="Günün özeti"><b>${saatYaz(d.dk)}</b><span>${h(kisaGun(vaka.gunler[d.gun - 1]))}, ${d.gun}. gün</span></button><button id="adBtn" aria-label="Adım ${o.adim()}, ${ADIM_AD[o.adim() - 1]}. İşlerim"><b>Adım ${o.adim()}/4</b><span>${ADIM_AD[o.adim() - 1]}</span></button><button id="sesBtn" aria-pressed="${ses.acik}" aria-label="Ses ${ses.acik ? 'açık' : 'kapalı'}">${im(ses.acik ? 'ses' : 'sessiz')}</button><button id="menuBtn" aria-label="Menü">${im('menu')}</button><div id="gunBar" style="width:${d.dk / 5.4}%"></div>`;
  $('gunBtn').onclick = $('adBtn').onclick = isler; $('sesBtn').onclick = () => { ses.ayarla(!ses.acik); ust(); }; $('menuBtn').onclick = menu;
  $('nav').innerHTML = [['saha', 'Saha'], ['masa', 'Masa'], ['defter', 'Defter']].map(([k, a]) => `<button id="n_${k}" ${(U.sayfa === 'oner' ? 'defter' : U.sayfa) === k ? 'aria-current="page"' : ''}>${im(k)}${a}${k === 'masa' && yeni ? `<i aria-label="${yeni} okunmamış">${yeni}</i>` : ''}</button>`).join('');
  for (const k of ['saha', 'masa', 'defter']) $('n_' + k).onclick = () => git(k);
}
function git(k, ...a) { if (k !== U.sayfa) ekranlar[U.sayfa]?.birak?.(); U.sayfa = k; habSil(); S.acik = k === 'saha'; ekranlar[k].ac?.(...a); ciz(); }
function ciz() { if (U.sayfa === 'sirket') return U.sirket.ciz(); ust(); ekranlar[U.sayfa].ciz(); }
function ilerle(sonra) { esle(); yaz(); ciz(); duyur(); if (sonra) sonra(); else if (!U.o.sigar(15)) haber('Bugün için çalışma vaktin bitti. Günü kapatabilirsin.', 5000); }

// Pencere
function pencere(ic, kur) { habSil(); $('ek').innerHTML = `<div id="pen"><section role="dialog" aria-modal="true">${ic}</section></div>`; $('pen').onclick = e => { if (e.target.id === 'pen' && $('pen').dataset.zor !== '1') kapat(); }; kur?.(); $('pen').querySelector('button,input')?.focus({ preventScroll: true }); }
function kapat() { $('ek').innerHTML = ''; }
// Panelsiz izleme: yalnız görüntü, oyun saati durur
function seyir(x) { S.seyir(x); document.body.classList.toggle('seyir', x); if (!x) $('seyirBtn').focus({ preventScroll: true }); }
$('seyirBtn').innerHTML = im('genis'); $('seyirDon').innerHTML = im('geri') + 'Geri dön'; $('seyirBtn').onclick = () => seyir(true); $('seyirDon').onclick = () => seyir(false);
addEventListener('keydown', e => { if (e.key === 'Escape' && S.seyirde) return seyir(false); if (e.key === 'Escape' && $('pen') && $('pen').dataset.zor !== '1') kapat(); });
const gunce = g => `<div class="gunce">${g.map(x => `<div><time>${saatYaz(x.dk)}</time><span>${h(x.ne)}</span><span class="sure">${x.sure} dk</span></div>`).join('') || '<div><span></span><span>Henüz bir iş yapmadın.</span></div>'}</div>`;
// İşlerim: hangi adımdasın, açık işlerin neler, bugün ne yaptın
const adimlar = a => `<ol class="adim" aria-label="Haftanın adımları">${ADIM_AD.map((n, i) => `<li class="${i + 1 < a ? 'ok' : i + 1 === a ? 'su' : ''}"><i>${i + 1}</i>${n}</li>`).join('')}</ol>`;
function isler() {
  const o = U.o, d = o.d, l = o.gundem(), bl = o.bloklar().filter(b => b.dk >= d.dk), bug = d.gunce.filter(x => x.gun === d.gun);
  pencere(`<div class="bas"><h1>İşlerim</h1><span class="sure">Bugün ${o.kalan()} dk kaldı</span></div>${adimlar(o.adim())}<div class="liste">${l.map((x, i) => `<button class="is" data-is="${i}"><span class="gen">${h(x.metin)}</span>${im('ileri', 18)}</button>`).join('') || '<p class="kucuk">Açık işin yok.</p>'}${o.sigar(vaka.sureler.danisman) ? `<button class="is" id="pI"><span class="gen">Takıldım, danışmana sor<small>Her ipucu teşhis puanından 6 düşürür</small></span><span class="sure">${vaka.sureler.danisman} dk</span></button>` : ''}</div><details class="kut"><summary>Bugün yaptıkların (${bug.length})</summary><div style="padding:0 10px 6px">${gunce(bug)}</div></details>${bl.length ? `<p class="kucuk">Takvimde: ${bl.map(b => `${saatYaz(b.dk)} ${h(b.ad.toLocaleLowerCase('tr'))}`).join(', ')}.</p>` : ''}<div class="iki"><button class="dg ik" id="pG">Günü kapat</button><button class="dg" id="pK">Devam et</button></div>`, () => { $('pK').onclick = kapat; $('pG').onclick = gunSonu; if ($('pI')) $('pI').onclick = ipucu; document.querySelectorAll('[data-is]').forEach(b => b.onclick = () => isAc(l[+b.dataset.is])); });
}
function isAc(x) {
  kapat(); const { sayfa: s, arg } = x; if (s === 'kisi') { const k = U.o.kisi(arg); git('saha', k.yer); if (!U.o.musait(arg)) ekranlar.saha.kisi(arg); } else if (s === 'bekle') { if (U.o.bekle(arg, 'Cevap beklendi')) ilerle(); } else if (s === 'kapanis') kapanis(); else if (s === 'gun') gunSonu(); else if (s === 'saha') git('saha', arg ?? 0); else git(s, arg);
}
function ipucu() { const m = U.o.ipucuIste(); if (!m) return; ilerle(() => {}); pencere(`<div class="bas" style="justify-content:flex-start">${portre('danisman', 64)}<div><h2>Feride Uluğ</h2><p class="kucuk">Danışman mühendis</p></div></div><p>${h(m)}</p><button class="dg" id="pk">Tamam</button>`, () => $('pk').onclick = kapat); }
// Kapanış raporu: sonuç görüldüyse birim hafta sonunu beklemeden biter
function kapanis() {
  const k = vaka.kapanis; pencere(`<h1>Kapanış raporu</h1><p>${h(k.soru)}</p><div class="liste">${k.secenek.map((s, i) => `<button class="is" data-kp="${i}"><span class="gen">${h(s.ad)}</span>${im('ileri', 18)}</button>`).join('')}</div><p class="kucuk">Seçince ${h(vaka.birim.toLocaleLowerCase('tr'))} haftan biter ve yöneticin değerlendirmeni yazar.</p><button class="dg ik" id="pV">Henüz bitirme</button>`, () => { $('pV').onclick = kapat; document.querySelectorAll('[data-kp]').forEach(b => b.onclick = () => { if (!U.o.birimKapat(+b.dataset.kp)) return; yaz(); kapat(); son_(); }); });
}
function gunSonu() {
  const o = U.o, d = o.d, son = d.gun >= vaka.gunler.length, rapor = d.posta.some(p => p.kutu === 'giden' && p.gun === d.gun && p.kime === vaka.yonetici);
  pencere(`<h1>${son ? 'Haftayı bitir' : 'Akşam oldu'}</h1><p>${son ? 'Bu son gün. Kapatınca yöneticin değerlendirmeni yazacak.' : rapor ? 'Yöneticine bugün yazdın. Günü kapatabilirsin.' : 'Yöneticin gün sonunda kısa bir not bekliyor. İstersen yazmadan da kapatabilirsin.'}</p>${gunce(d.gunce.filter(x => x.gun === d.gun))}${!rapor && o.sigar(15) ? '<button class="dg ik" id="pR">Kısa not gönder, 15 dk</button>' : ''}<button class="dg" id="pE">${son ? 'Haftayı kapat' : 'Ertesi güne geç'}</button>`, () => {
    if ($('pR')) $('pR').onclick = () => { const a = { kime: vaka.yonetici, bilgi: [], konu: 'Günlük rapor, ' + vaka.gunler[d.gun - 1], karar: 'bilgi', bulgu: d.kanit.filter(k => k.gun === d.gun && !k.id.includes('.not.')).slice(-3).map(k => k.id) }, t = d.taslak; o.gonder(a, o.mailMetni(a)); d.taslak = t; esle(); yaz(); ciz(); gunSonu(); };
    $('pE').onclick = () => { const r = o.gunBitir(); yaz(); kapat(); if (r.son) return son_(); d2(r); }; });
}
function d2(r) {
  const o = U.o, u = o.d.uygulama.filter(x => x.gun === o.d.gun); son = blok = ''; mailSay = 0; esle(); git('saha', 0); const bugun = u.length ? `Bu sabah önerin uygulanıyor: ${u.map(x => o.oneri(x.oneri).ad.toLocaleLowerCase('tr')).join(', ')}. Sonucu akşam belli olur.` : '', tarih = h(vaka.gunler[o.d.gun - 1]);
  if (r.sonuc) { // sabah ilk iş: dünkü değişikliğin sonucu
    const s = r.sonuc, B = vaka.sonYazi?.birim || o.ol.ad, olur = o.kapatOlur(), p = o.d.posta.find(x => x.id === 's' + (o.d.gun - 1)); if (p) p.okundu = true; yaz(); ciz();
    pencere(`<h1>Önerinin sonucu</h1><div class="sonuc"><div><small>Önce, günde</small><b>${say(s.once)} ${h(B)}</b></div><div><small>Dün</small><b>${say(s.adet)} ${h(B)}</b></div><div><small>Hedef</small><b>${o.ol.yon < 0 ? 'en çok ' : ''}${vaka.hedef} ${h(B)}</b></div></div><div class="bas" style="justify-content:flex-start;align-items:flex-start">${portre(vaka.yonetici, 48)}<p style="flex:1">${h(s.metin).replace(/\n+/g, '<br>')}</p></div>${bugun ? `<p>${h(bugun)}</p>` : ''}<p class="kucuk">${olur ? 'İşi burada kapatabilir ya da haftanın kalanında daha iyisini arayabilirsin.' : 'Bulgularına dön: hangisi bu nedeni gerçekten gösteriyordu?'}</p><div class="iki"><button class="dg ik" id="pS">${olur ? 'Devam edeceğim' : 'Sahaya in'}</button><button class="dg" id="pM">${olur ? 'Kapanış raporu' : 'Defteri aç'}</button></div>`, () => { $('pS').onclick = kapat; $('pM').onclick = () => { kapat(); olur ? kapanis() : git('defter'); }; });
  } else pencere(`<h1>${tarih}</h1><p>${h([o.ol.gunSonu.replace('{adet}', r.adet), bugun].filter(Boolean).join(' '))}</p>${o.d.dk ? `<p class="kucuk">Güne ${h(o.bloklar()[0].ad.toLocaleLowerCase('tr'))} ile başladın, saat ${saatYaz(o.d.dk)}.</p>` : ''}${adimlar(o.adim())}<div class="iki"><button class="dg ik" id="pS">Sahaya in</button><button class="dg" id="pM">Gelen kutusu</button></div>`, () => { $('pS').onclick = kapat; $('pM').onclick = () => { kapat(); git('masa', 'gelen'); }; });
  for (const x of u) { const i = o.oneri(x.oneri).istasyon; if (i >= 0) S.akis.bakimYap(i, 22); } // değişikliği yapan ekip sahada görünür
}
// Bitmiş birimlerin özeti: staj defteri ve final bunu kullanır. Eski kayıtlarda yoksa oyunun kendisinden çıkarılır.
async function ozetler() {
  const l = []; for (const b of birimler()) { const k = staj.karne[b.id]; if (b.final || !k) continue; if (!k.ozet && staj.oyunlar[b.id]) try { k.ozet = new Oyun(await vakaAl(b.id), staj.oyunlar[b.id]).ozet(); } catch { /* bozuk kayıt atlanır */ } if (k.ozet) l.push(k.ozet); } return l;
}
function son_() {
  S.acik = false; habSil(); $('ek').innerHTML = '<div class="son"><div><header><h1>Değerlendirmen yazılıyor</h1><p>Simülasyon gelecek haftayı koşturuyor.</p></header></div></div>';
  setTimeout(() => {
    const p = U.o.puan(), sira = birimler().filter(b => b.hazir), sirada = sira[sira.findIndex(b => b.id === vaka.id) + 1] || null;
    staj.karne[vaka.id] = { genel: p.genel, not: p.not, cozuldu: p.cozuldu, ozet: U.o.ozet() }; for (const k in U.o.d.guven) staj.guven[k] = U.o.d.guven[k]; yaz();
    sonEkran(U, { bastan: () => birimAc(vaka.id, true), sirada, gec: () => birimAc(sirada.id) });
  }, 60);
}
// Birimler arasında geçiş: her birimin ilerlemesi ayrı saklanır
async function birimAc(id, bastan) {
  if (id === 'sirket') return sirketAc(bastan); if (liste.birimler.find(b => b.id === id)?.final) return finalAc(bastan);
  try { vaka = U.vaka = await vakaAl(id); } catch { return haber('Birim açılamadı. Bağlantını kontrol et.'); }
  kapat(); ekranlar[U.sayfa]?.birak?.(); clearTimeout(gecmisSaat); U.sirket?.birak(); U.sirket = null; S.acik = true; S.carp = 1; if (bastan) { delete staj.oyunlar[id]; delete staj.karne[id]; } ekranKur(); etiketKur(); const d = staj.oyunlar[id], g = d?.surum === vaka.surum && d.vaka === id;
  U.sayfa = 'saha'; if (g) { baslat(new Oyun(vaka, d)); return yaz(); } baslat(Oyun.yeni(vaka, { ad: staj.ad, dal: staj.dal, guven: staj.guven, gecmis: Object.fromEntries(Object.entries(staj.karne).filter(([k]) => k !== id).map(([k, x]) => [k, x.cozuldu])) })); yaz(); karsila();
}
async function finalAc(bastan) {
  let F; try { F = await vakaAl('final'); F = { ...F, ...F.dal[staj.dal] }; } catch { return haber('Sunum açılamadı. Bağlantını kontrol et.'); } const oz = await ozetler(); if (!oz.length) return plan(); kapat(); ekranlar[U.sayfa]?.birak?.(); clearTimeout(gecmisSaat); habSil(); U.sirket?.birak(); U.sirket = null; if (bastan) delete staj.final; staj.final ||= { secim: null, cevap: [], puan: null }; staj.aktif = 'final'; U.sayfa = 'final'; U.o ||= Oyun.yeni(vaka, { ad: staj.ad });
  $('ust').hidden = $('nav').hidden = true; $('govde').innerHTML = ''; KISI.forEach(k => S.kisi[k].visible = false); const kay = () => { try { stajKay(); } catch { /* kayıt kapalı */ } }; kay(); finalKur(U, { F, oz, kay, birimler: birimler().filter(b => !b.final), bastan: () => finalAc(true) });
}
// Fabrika yönetimi: iş teklifi alınca görev olarak, teklif beklemeden de menüden ya da ilk ekrandan açılır.
const teklifVar = async () => { if (!staj.final?.puan) return false; const F = await vakaAl('final'); return karne({ ...F, ...F.dal[staj.dal] }, birimler().filter(b => !b.final), staj.karne, staj.final.puan).sonuc === 'teklif'; };
let fabV = null; async function sirketAc(bastan) {
  try { fabV ||= await al('./vakalar/fabrika.json'); } catch { return haber('Fabrika açılamadı. Bağlantını kontrol et.'); } kapat(); ekranlar[U.sayfa]?.birak?.(); U.sirket?.birak(); clearTimeout(gecmisSaat); habSil(); U.o ||= Oyun.yeni(vaka, { ad: staj.ad });
  if (bastan || staj.sirket?.surum !== fabV.surum) delete staj.sirket; const f = staj.sirket ? new Fabrika(fabV, staj.sirket) : Fabrika.yeni(fabV, { ad: staj.ad, dal: staj.dal }); staj.aktif = 'sirket'; U.sayfa = 'sirket'; $('govde').innerHTML = ''; KISI.forEach(k => S.kisi[k].visible = false); S.carp = 1; S.acik = true;
  const kay = d => { staj.sirket = d; try { stajKay(); } catch { if (!uyardi) { uyardi = true; haber('Bu tarayıcı kayda izin vermiyor. Sayfayı kapatırsan ilerleme silinir.', 7000); } } }; kay(f.d); U.sirket = fabrikaKur(U, { f, kay, bastan: () => sirketAc(true) }); await U.sirket.ac();
}
addEventListener('resize', () => { if (U.sayfa === 'sirket') U.sirket?.boyut(); });
function karsila() {
  pencere(`<h1>${vaka.id === birimler()[0].id ? 'Hoş geldin, ' + h(staj.ad.split(' ')[0]) : h(vaka.birim) + ' birimi'}</h1><p>${h(vaka.karsilama)}</p>${adimlar(1)}<p>Her hafta bu dört adımdan geçer. Nerede olduğun ve açık işlerin ekranın üstündeki "Adım" düğmesinde yazar. Yaptığın her iş süre harcar, gün 18.00'de biter.</p><p class="kucuk">Oyundaki sayılar kurgudur. Hat 20 kat hızlı gösterilir.</p><button class="dg" id="pM">Gelen kutusunu aç</button>`, () => { $('pM').onclick = () => { kapat(); git('masa', 'gelen'); }; });
}
async function plan(geri = kapat) {
  const disarida = U.sayfa === 'final' || U.sayfa === 'sirket', ise = await teklifVar().catch(() => false), sk = staj.sirket;
  const biten = birimler().filter(b => !b.final && staj.karne[b.id]).length;
  pencere(`<h1>Staj planı</h1><p>${h(dalim().ad)} mühendisliği. Birimler sırayla ilerler. İstersen başka bir birime geçebilirsin, kaldığın yer saklanır.</p><div>${birimler().map(b => { const k = staj.karne[b.id], d = staj.oyunlar[b.id]; return `<button class="br" data-br="${b.id}" ${b.final ? (biten ? '' : 'disabled') : b.id !== vaka.id || disarida ? '' : 'disabled'}><span><b>${h(b.ad)}</b><span class="kucuk">${b.final ? (staj.final?.puan ? `Sunum puanı ${staj.final.puan.genel}` : biten ? `${biten} birimin kanıtıyla sunabilirsin` : 'En az bir birim bitince açılır') : k ? `${h(k.not)}, genel puan ${k.genel}` : d ? `${d.gun}. gündesin` : 'Henüz başlamadın'}</span></span><span class="sure">${b.final ? (biten ? 'Aç' : '') : b.id === vaka.id && !disarida ? 'Buradasın' : k ? 'Bak' : d ? 'Devam et' : 'Başla'}</span></button>`; }).join('')}<button class="br" data-br="sirket" ${U.sayfa === 'sirket' && geri === kapat ? 'disabled' : ''}><span><b>Fabrika yönetimi</b><span class="kucuk">${sk?.surum === 2 ? sk.bitti ? 'Dönem bitti' : `${sk.gun}. gündesin` : (ise ? 'İşe alındın. ' : '') + 'Sorunları düzelt, makine ve eleman ekle çıkar, parayı yönet'}</span></span><span class="sure">${U.sayfa === 'sirket' && geri === kapat ? 'Buradasın' : sk?.surum === 2 ? (sk.bitti ? 'Bak' : 'Devam et') : 'Başla'}</span></button></div>${biten ? '<button class="dg ik" id="mS">Staj defterini aç</button>' : ''}<button class="dg" id="mK">Kapat</button>`, () => { $('mK').onclick = geri; if (geri !== kapat) $('pen').dataset.zor = '1'; if ($('mS')) $('mS').onclick = async () => stajDefteri(U, await ozetler(), () => { kapat(); plan(geri); }); document.querySelectorAll('[data-br]').forEach(b => b.onclick = () => birimAc(b.dataset.br)); });
}
let gor = 'oto'; try { const g = localStorage.getItem('darbogaz.goruntu'); if (['oto', 'yuksek', 'hafif'].includes(g)) gor = g; } catch {}
function menu() {
  pencere(`<h1>Menü</h1><div><button class="is" id="mP"><span class="gen">Staj planı<small>Birimler ve puanların</small></span></button><button class="is" id="mM"><span class="gen">Mühendislik dalı: ${h(dalim().ad)}<small>Başka bir dalda da staj yapabilirsin, bu staj saklanır</small></span></button><button class="is" id="mN"><span class="gen">Nasıl oynanır<small>Dört adım, kısa anlatım</small></span></button><button class="is" id="mL"><span class="gen">Dil: Türkçe<small>Switch to English. Her dilin kaydı ayrı saklanır</small></span></button><button class="is" id="mI"><span class="gen">Işık<small>${U.isik === undefined ? 'Saate göre değişir' : U.isik ? 'Gece' : 'Gündüz'}</small></span></button><button class="is" id="mH"><span class="gen">Hava<small>${U.hava ? HAVAAD[U.hava] : 'Güne göre değişir'}</small></span></button><button class="is" id="mG"><span class="gen">Görüntü<small>${{ oto: 'Telefonuna göre ayarlanır', yuksek: 'Hep yüksek, pil daha çabuk biter', hafif: 'Hafif, pil ve ısınma için' }[gor]}</small></span></button><button class="is" id="mD"><span class="gen">${S.dur ? 'Hattı oynat' : 'Görüntüyü durdur'}<small>Oyun saatini etkilemez</small></span></button><button class="is" id="mY"><span class="gen">Baştan başla<small>Yalnız ${h(dalim().ad)} stajı ve yönettiğin fabrika silinir</small></span></button></div><p class="kucuk">Oyundaki sayılar kurgudur, gerçek bir fabrikadan alınmadı. Hat 20 kat hızlı gösterilir.</p><button class="dg" id="mK">Kapat</button>`, () => {
    $('mK').onclick = kapat; $('mP').onclick = () => plan(); $('mM').onclick = dalSec; $('mN').onclick = () => tanit(false); $('mL').onclick = () => dilGec(DIL === 'en' ? 'tr' : 'en'); $('mI').onclick = () => { U.isik = U.isik === undefined ? true : U.isik ? false : undefined; esle(); menu(); }; $('mH').onclick = () => { U.hava = { undefined: 'acik', acik: 'bulutlu', bulutlu: 'yagmurlu' }[U.hava]; esle(); menu(); }; $('mG').onclick = () => { gor = { oto: 'yuksek', yuksek: 'hafif', hafif: 'oto' }[gor]; try { localStorage.setItem('darbogaz.goruntu', gor); } catch {} S.goruntu(gor); menu(); }; $('mD').onclick = () => { S.dur = !S.dur; menu(); };
    $('mY').onclick = () => pencere(`<h1>Baştan başlansın mı?</h1><p>${h(dalim().ad)} stajının bütün birimlerindeki defterin, maillerin ve puanların, varsa yönettiğin fabrika silinecek. Yalnız bu haftayı yenilemek istersen hafta sonu değerlendirmesinden yapabilirsin.</p><div class="iki"><button class="dg ik" id="mV">Vazgeç</button><button class="dg kor" id="mE">Sil ve başla</button></div>`, () => { $('mV').onclick = kapat; $('mE').onclick = () => { sil(); location.reload(); }; }); });
}

// Dal değiştirmek: her dalın stajı kendi kaydında durur
function dalSec() {
  pencere(`<h1>Mühendislik dalı</h1><p>Araçlar ve vakalar dala göre değişir.</p><div>${liste.dallar.filter(d => d.hazir).map(d => { const s = d.id === staj.dal ? staj : oku(anahtar(d.id)), n = s ? birimler(d.id).filter(b => s.karne[b.id]).length : 0; return `<button class="br" data-dal="${d.id}" ${d.id === staj.dal ? 'disabled' : ''}><span><b>${h(d.ad)}</b><span class="kucuk">${s ? n ? `${n} birim bitti` : 'İlk birimdesin' : h(d.arac)}</span></span><span class="sure">${d.id === staj.dal ? 'Buradasın' : s ? 'Devam et' : 'Başla'}</span></button>`; }).join('')}</div><button class="dg" id="mK">Kapat</button>`, () => { $('mK').onclick = kapat; document.querySelectorAll('[data-dal]').forEach(b => b.onclick = () => stajAc(b.dataset.dal, staj.ad)); });
}
const yeniStaj = (dal, ad) => ({ surum: 1, ad, dal, aktif: birimler(dal)[0].id, oyunlar: {}, karne: {}, guven: {} });
async function stajAc(dal, ad) { if (staj) try { stajKay(); } catch { /* kayıt kapalı */ } staj = oku(anahtar(dal)) || yeniStaj(dal, ad); staj.dal = dal; await birimAc(staj.aktif === 'sirket' || birimler().some(b => b.id === staj.aktif) ? staj.aktif : birimler()[0].id); }

// Sahnedeki etiketler
const genel = () => U.o && !$('pen') && U.sayfa === 'saha' && !ekranlar.saha.mesgul(), KISI = Object.keys(S.kisi).filter(k => S.kisi[k].isObject3D);
function etiketKur() {
  for (const k in S.etiket) delete S.etiket[k]; $('etiket').innerHTML = AD.map((n, i) => `<button class="et" id="e${i}" tabindex="-1"><span><i></i>${n}</span></button>`).join('') + vaka.kisiler.map(k => `<button class="et ki" id="k_${k.id}" tabindex="-1"><span>${h(k.hitap)}</span></button>`).join('');
  AD.forEach((_, i) => { S.etiket['e' + i] = { e: $('e' + i), p: YERI[i], g: () => genel() && !S.sec }; $('e' + i).onclick = () => ekranlar.saha.istasyon(i + 1); });
  KISI.forEach(k => S.kisi[k].visible = false); // yalnız bu birimin insanları sahada
  vaka.kisiler.forEach(k => { const f = S.kisi[k.id]; f.visible = true; f.userData.ev ||= [f.position.x, f.position.z, f.rotation.y]; const [kx, kz, kr] = k.konum || f.userData.ev; f.position.set(kx, 0, kz); f.rotation.y = kr; S.etiket[k.id] = { e: $('k_' + k.id), p: [f.position.x, 2.15, f.position.z], g: () => genel() && f.visible && S.sec === k.yer && S.sec > 0 }; $('k_' + k.id).onclick = () => ekranlar.saha.kisi(k.id); });
}
etiketKur(); S.dinle.olay = (o, i, x) => { ses.olay(o === 'kontrol' && x.ret ? 'ret' : o, i, S.sec); ekranlar.saha.olay(o, i, x); }; let yz = 0; S.dinle.kare = dt => { ekranlar.saha.kare(dt); if ((yz += dt) > .3) { yz = 0; ses.kare(S.akis, S.sec); S.akis.is.forEach((d, i) => $('e' + i).style.setProperty('--r', DURUM[d.durum][1])); U.sirket?.kare(); if (U.o && U.sayfa !== 'final' && U.sayfa !== 'sirket') for (const k of vaka.kisiler) S.kisi[k.id].visible = U.o.musait(k.id); } };

// Bir iş bitince öncelik sırası: deftere yazılan, sonra takvim, sonra mail
let son = '', blok = '', sonNot = 0; function yazildi(m, sure) { haber(m, sure); sonNot = Date.now(); }
function duyur() { if (blok) blokSaat = setTimeout(haber, Date.now() - sonNot < 200 ? 3000 : 0, blok); else if (son && Date.now() - sonNot > 200 && U.sayfa !== 'masa') haber(mailSay > 1 ? `<b>${mailSay} yeni mail</b> geldi.` : son); son = blok = ''; mailSay = 0; }
let gecmisSaat = 0;
function baslat(o) {
  U.o = o; o.dinle = (tur, x) => { if (tur === 'kanit') { yazildi('<b>Deftere yazıldı.</b>' + (x.kaynak === 'insan' ? '' : ' ' + h(x.metin)), x.kaynak === 'insan' ? 1800 : 6500); } if (tur === 'posta' && ++mailSay && !son) son = `<b>Yeni mail:</b> ${h(o.kisi(x.kimden).ad)}, ${h(x.konu)}`; if (tur === 'blok') blok = `${saatYaz(x.dk)}-${saatYaz(x.dk + x.sure)} ${h(x.ad)}`; };
  if (o.d.bitti) return son_(); esle(); git('saha', 0); const sirayla = i => { const g = o.v.gecmis[i]; if (!g) return; o.kayit.kos(i - o.v.gecmis.length, g.ayar); gecmisSaat = setTimeout(sirayla, 500, i + 1); }; gecmisSaat = setTimeout(sirayla, 1500, 0); // geçen haftanın kayıtları önceden hazırlanır
}
// Dil: seçim saklanır, sayfa o dilin kopyasıyla yeniden açılır
const dilSec = () => `<div class="dil" role="group" aria-label="Dil">${[['en', 'English'], ['tr', 'Türkçe']].map(([k, a]) => `<button type="button" data-dil="${k}" lang="${k}" aria-pressed="${k === DIL}">${a}</button>`).join('')}</div>`, dilKur = () => document.querySelectorAll('[data-dil]').forEach(b => b.onclick = () => b.dataset.dil !== DIL && dilGec(b.dataset.dil));
function dilGec(k) { try { localStorage.setItem('darbogaz.dil', k); } catch { location.hash = k; } location.reload(); }
const tanit = giris => tanitim(U, { giris, ust: giris ? dilSec() : '', ustKur: dilKur, adimlar, bitti: giris ? girisEkrani : kapat });
function girisEkrani() {
  const obur = DIL === 'en' ? 'tr' : 'en', oburVar = liste.dallar.some(d => oku(anahtar(d.id, obur)));
  S.pay(0, 470); S.git(0, true); $('ek').innerHTML = `<form id="gir"><div class="tanU">${dilSec()}<button type="button" class="sure" id="gN">Nasıl oynanır</button></div>${oburVar ? '<p class="kucuk">Yarım kalan bir İngilizce stajın var. Dili değiştirince kaldığın yerden açılır.</p>' : ''}<h1>Darboğaz: Stajyer</h1><p id="gA"></p><label class="al">Adın soyadın<input id="ad" autocomplete="name" maxlength="40" required></label><div role="radiogroup" aria-label="Mühendislik dalı"><p class="kucuk" style="font-weight:600;padding-bottom:4px">Mühendisliğin</p>${liste.dallar.map(d => `<label class="dal ${d.hazir ? '' : 'yok'}"><input type="radio" name="dal" value="${d.id}" ${d.hazir ? d.id === (dalVar(sonDal) ? sonDal : 'endustri') ? 'checked' : '' : 'disabled'}><span><b>${h(d.ad)}${d.hazir ? '' : ', hazırlanıyor'}</b>${h(d.arac)}</span></label>`).join('')}</div><button class="dg">Staja başla</button><button type="button" class="dg ik" id="gF">Doğrudan fabrikayı yönet</button></form>`;
  const secili = () => document.querySelector('[name=dal]:checked').value, anlat = () => { const l = birimler(secili()).filter(b => !b.final); $('gA').textContent = `Jant fabrikasında ${['', 'bir', 'iki', 'üç', 'dört', 'beş'][l.length]} birimde birer hafta çalışacak, sonunda genel müdüre sunum yapacaksın. İlk birimin: ${l[0].ad.toLocaleLowerCase('tr')}.${oku(anahtar(secili())) ? ' Bu dalda yarım kalan stajın var, kaldığın yerden açılır.' : ''}`; }; anlat(); document.querySelectorAll('[name=dal]').forEach(r => r.onchange = anlat);
  dilKur(); $('gN').onclick = () => tanit(true); let fab = false; $('gF').onclick = () => { fab = true; $('gir').requestSubmit(); fab = false; };
  $('gir').onsubmit = async e => { e.preventDefault(); const yonet = fab, ad = $('ad').value.trim().replace(/\s+/g, ' '); if (!ad) return $('ad').focus(); const dal = secili(); document.querySelector('#gir .dg').disabled = true; if (oku(anahtar(dal))) return stajAc(dal, ad); staj = yeniStaj(dal, ad); if (yonet) return sirketAc(); await birimAc(staj.aktif, true); };
}
const eski = staj?.oyunlar[vaka.id]; let o = null; if (eski?.surum === vaka.surum && eski.vaka === vaka.id) try { o = new Oyun(vaka, eski); } catch { o = null; }
if (staj?.aktif === 'final') await finalAc(); else if (staj?.aktif === 'sirket') await sirketAc(); else if (o) baslat(o); else if (staj?.ad) await birimAc(vaka.id, true); else { let gordu = 0; try { gordu = localStorage.getItem('darbogaz.tanitim'); } catch { /* kayıt kapalı */ } if (gordu) girisEkrani(); else tanit(true); }
S.goruntu(gor); S.basla(); $('yuk').remove();
