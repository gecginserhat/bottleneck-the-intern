// Saha: istasyon paneli, izleme ve sayma, kronometre, konuşma.
import { AD, OLCEK, ADIM, RENK_AD } from '../akis.js';
import { $, h, im } from './ortak.js';
import { saatYaz, say } from '../oyun/motor.js';
import { portre } from './portre.js';
import { OLAY } from '../oyun/cihaz.js';
import { cihazKur } from './cihaz.js';

export const DURUM = { calisiyor: ['Çalışıyor', '#2f7d4f'], bekle: ['Jant bekliyor', '#9a7200'], dolu: ['Çıkışı dolu', '#9a7200'], ariza: ['Arızalı', '#b3231a'], bakim: ['Bakımda', '#22508c'], kisa: ['Kısa duruş', '#b35c00'], bidon: ['Bidon değişiyor', '#22508c'], renk: ['Renk değişiyor', '#22508c'], malzeme: ['Külçe yok', '#b3231a'], uc: ['Uç değişiyor', '#22508c'] };
const NAV = ['Genel', ...AD], sy = x => Math.round(x).toLocaleString('tr-TR');
export function sahaKur(U) {
  const { S } = U; let kip = null, gecmis = [], son = 0, pz = 0;
  const kutu = (ic, tam) => { $('govde').innerHTML = `<section id="saha" class="${tam ? 'tam' : ''}">${ic}</section>`; $('nav').style.display = tam ? 'none' : ''; yerles(); };
  const yerles = () => { const e = $('saha'); if (e) S.pay(52, innerHeight - e.getBoundingClientRect().top); };
  const sure = k => U.vaka.sureler[k], kisiler = i => U.vaka.kisiler.filter(k => i < 0 || k.yer === i);
  const kisiSatir = k => { const m = U.o.musait(k.id), s = U.o.sigar(sure('konusma')), g = !m && U.o.gelis(k.id), n = m ? U.o.yeniSoru(k.id) : 0; return `<button class="is" data-kisi="${k.id}" ${m && s || g ? '' : 'disabled'}>${portre(k.id, 40)}<span>${h(k.ad)}<small>${m ? n ? '<b class="yn">Soracak yeni bir şeyin var.</b> ' + h(k.nokta) : `${h(k.unvan)}. ${h(k.nokta)}` : h(k.mesgul)}</small></span><span class="sure">${m ? sure('konusma') + ' dk' : g ? saatYaz(g) : ''}</span></button>`; };
  // Yerinde olmayan kişi: bekle ya da başka işe geç
  const kisiBekle = id => { const o = U.o, k = o.kisi(id), g = o.gelis(id); U.pencere(`<h1>${h(k.hitap)} yerinde değil</h1><p>${saatYaz(g)} gibi ${h(k.nokta.toLocaleLowerCase('tr'))} olur. Beklersen o saate kadar başka iş yapamazsın.</p><div class="iki"><button class="dg ik" id="pB">${saatYaz(g)} olsun, bekle</button><button class="dg" id="pV">Başka işe geç</button></div>`, () => { $('pV').onclick = U.kapat; $('pB').onclick = () => { U.kapat(); if (o.bekle(g, k.hitap + ' beklendi')) U.ilerle(); }; }); };
  const strip = () => `<div class="ist" role="group" aria-label="İstasyonlar">${NAV.map((n, i) => `<button data-git="${i}" aria-pressed="${i === S.sec}">${n}</button>`).join('')}</div>`;
  const git = i => { kip = null; S.git(i); api.ciz(); };
  const cihaz = cihazKur(U, { kutu, git, bitti(i, mod, okuma, id) { kip = null; U.o.cihaz(i, mod, okuma, id); S.git(i + 1); U.ilerle(); } });

  const modlar = i => Object.entries(U.vaka.olcum).filter(([, m]) => !m.istasyon || m.istasyon.includes(i));
  function panel() {
    const i = S.sec, o = U.o;
    if (!i) { const s = o.gundem()[0], az = o.kalan() < 45; const ac = o.dunAcik(); kutu(`${ac.tl ? `<p class="acik">Dün ${say(ac.deger)}, hedef ${say(U.vaka.hedef)}: <b>günde ${sy(ac.tl)} TL kayıp</b></p>` : ''}${s ? `<button class="sirada" id="sr"><span><small>Sıradaki iş</small>${h(s.metin)}</span>${im('ileri', 18)}</button>` : ''}<div class="liste">${kisiler(-1).map(kisiSatir).join('')}</div>${az || o.adim() === 4 ? `<button class="dg ${az ? '' : 'ik'}" id="gk" style="width:100%;margin-top:6px">Günü kapat</button>` : ''}${strip()}`); if (s) $('sr').onclick = () => U.isAc(s); }
    else { const g = U.vaka.gozlem[i - 1], m = modlar(i - 1).filter(x => !x[1].cihaz), ci = modlar(i - 1).filter(x => x[1].cihaz), cet = m.length === 1 && m[0][0] === 'cetele', ks = kisiler(i);
      kutu(`<div class="bas"><h1>${AD[i - 1]}</h1><span class="dr" id="dr"></span></div><div class="liste">${g ? `<button class="is" id="iz" ${o.sigar(sure('gozlem')) ? '' : 'disabled'}><span class="gen">Durup izle${g.say ? ', say' : ''}<small>${o.kanit('goz.' + (i - 1)) ? 'Daha önce baktın, yenisi eskisinin yerine geçer' : 'Gördüğünü deftere yazarsın'}</small></span><span class="sure">${sure('gozlem')} dk</span></button>` : ''}${m.length ? `<button class="is" id="kr" ${o.sigar(sure('olcum')) ? '' : 'disabled'}><span class="gen">${cet ? 'Çetele tut' : 'Kronometre tut'}<small>${cet ? h(m[0][1].acik) : 'En az 3 tur, 5 tur daha güvenilir'}</small></span><span class="sure">${sure('olcum')} dk</span></button>` : ''}${ci.map(([k, c]) => `<button class="is" data-ci="${k}" ${o.sigar(c.sure || sure('olcum')) ? '' : 'disabled'}><span class="gen">${h(c.ad)}<small>${h(c.acik)}</small></span><span class="sure">${c.sure || sure('olcum')} dk</span></button>`).join('')}${ks.map(kisiSatir).join('')}${onerSat(i - 1)}${g || m.length || ci.length || ks.length ? '' : '<p class="kucuk" style="padding:12px 0">Bu haftaki konunla ilgili burada ölçülecek bir şey yok.</p>'}</div>${strip()}`); }
    document.querySelectorAll('[data-git]').forEach(b => b.onclick = () => git(+b.dataset.git)); document.querySelectorAll('[data-kisi]').forEach(b => b.onclick = () => U.o.musait(b.dataset.kisi) ? api.kisi(b.dataset.kisi) : kisiBekle(b.dataset.kisi));
    if ($('onr')) $('onr').onclick = () => onerSec(i - 1); if ($('gk')) $('gk').onclick = U.gunSonu; if ($('iz')) $('iz').onclick = izle; if ($('kr')) $('kr').onclick = () => { const m = modlar(i - 1).filter(x => !x[1].cihaz); m.length === 1 && m[0][0] === 'cetele' ? cetBasla(i - 1) : olcSec(); }; document.querySelectorAll('[data-ci]').forEach(b => b.onclick = () => { const m = U.vaka.olcum[b.dataset.ci]; S.git(m.kamera ?? i + 4); kip = { tur: 'cihaz', i: i - 1 }; cihaz.basla(i - 1, b.dataset.ci); }); durumYaz();
  }
  // Sorunu gören oyuncu düzeltmeyi olduğu yerden önerir: liste maliyetiyle gelir, seçilince mail hazır açılır
  const para = o => `${o.odeme === 'gun' ? 'günde ' : ''}${String(o.maliyet).replace('.', ',')} bin TL`;
  function onerSec(i) { const l = U.vaka.oneriler.filter(o => o.istasyon === i || o.istasyon < 0); U.pencere(`<h1>${AD[i]}: ne değişsin?</h1><p class="kucuk">Birini seç. Sebebini ve bulgularını ekleyip yöneticine gönderirsin. Onaylarsa ertesi gün uygulanır.</p><div class="liste">${l.map(o => `<button class="is" data-on="${o.id}"><span class="gen">${h(o.ad)}${o.istasyon < 0 ? '<small>Bütün hattı etkiler</small>' : ''}</span><span class="sure">${para(o)}</span></button>`).join('')}</div><button class="dg ik" id="pV">Vazgeç</button>`, () => { $('pV').onclick = U.kapat; document.querySelectorAll('[data-on]').forEach(b => b.onclick = () => { U.kapat(); U.git('oner', b.dataset.on); }); }); }
  const onerSat = i => U.vaka.oneriler.some(o => o.istasyon === i) ? `<button class="is" id="onr"><span class="gen">Düzeltme öner<small>Seçenekler ve maliyetleri</small></span>${im('ileri', 18)}</button>` : '';
  const durumYaz = () => { const e = $('dr'); if (!e || !S.sec || !S.akis.is[S.sec - 1]) return; const d = S.akis.is[S.sec - 1].durum, r = DURUM[d][1], a = U.vaka.durumAd?.[d] ?? DURUM[d][0]; if (e.textContent !== a) e.textContent = a; e.style.setProperty('--r', r); };
  const palet = () => Math.ceil(Math.max(0, S.akis.kulce) / U.vaka.stok.palet), birik = dt => { pz += dt; if (pz < .25) return; pz = 0; gecmis.push(S.akis.is.map((d, i) => [d.durum, U.vaka.gozlem[i]?.sayKaynak === 'kulce' ? palet() : S.akis.kuyruk(i)])); if (gecmis.length > 160) gecmis.shift(); };

  // --- İzle ve say ---
  function izle() {
    const i = S.sec - 1; S.git(U.vaka.gozlem[i].kamera ?? i + 5); gecmis = []; pz = 0; const z = U.vaka.gozlem[i].hazirla; const ek = U.vaka.gozlem[i].sonra; if (z && ek) S.bekle(a => !OLAY[z](a)); if (z) S.bekle(OLAY[z]); if (ek) { const b = S.akis.t + ek; S.bekle(a => a.t >= b); } // izlenecek olayın başına, istenirse biraz sonrasına gelinir
    for (let t = 0; t < (z === 'kisa' || z === 'uc' ? 3 : z ? .4 : 20); t += ADIM) { S.akis.adim(ADIM); birik(ADIM); }
    kip = { tur: 'goz', i, sayi: 0, adim: U.vaka.gozlem[i].say ? 0 : 1 }; izleCiz();
  }
  function izleCiz() {
    const g = U.vaka.gozlem[kip.i];
    if (!kip.adim) { kutu(`<div class="bas"><h2>${h(g.say)}</h2></div><p class="kucuk">Ekranda sayıp yaz. Görüntüyü parmağınla çevirebilirsin.</p><div class="sayac"><button id="az" aria-label="Azalt">${im('eksi')}</button><b id="sy" aria-live="polite">${kip.sayi}</b><button id="cok" aria-label="Artır">${im('arti')}</button></div><div class="iki"><button class="dg ik" id="vaz">Vazgeç</button><button class="dg" id="dev">Devam</button></div>`, true);
      const d = f => { kip.sayi = Math.max(0, Math.min(g.sayKaynak ? 30 : 12, kip.sayi + f)); $('sy').textContent = kip.sayi; }; $('az').onclick = () => d(-1); $('cok').onclick = () => d(1); $('dev').onclick = () => { kip.adim = 1; izleCiz(); }; }
    else { kutu(`<h2>${h(g.soru)}</h2><div class="liste">${g.secenek.map(s => `<button class="is" data-s="${s.id}"><span class="gen">${h(s.metin)}</span>${im('ileri', 18)}</button>`).join('')}</div><button class="dg ik" id="vaz" style="width:100%;margin-top:6px">Vazgeç</button>`, true);
      document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { if (!gecmis.length) return; const l = gecmis.map(x => x[kip.i]), pay = {}, son = l.slice(-60).map(x => x[1]); l.forEach(x => pay[x[0]] = (pay[x[0]] || 0) + 1 / l.length); const ii = kip.i, a = { sayi: kip.sayi, durum: b.dataset.s }; kip = null; U.o.gozlem(ii, a, { pay, enAz: Math.min(...son), enCok: Math.max(...son) }); S.git(ii + 1); U.ilerle(); }); }
    $('vaz').onclick = () => git(kip.i + 1);
  }

  // --- Kronometre ---
  function olcSec() {
    const i = S.sec - 1; kip = { tur: 'olcSec', i }; kutu(`<h2>${AD[i]}: neyi ölçüyorsun?</h2><div class="liste">${modlar(i).filter(x => !x[1].cihaz).map(([k, m]) => `<button class="is" data-m="${k}"><span class="gen">${h(m.ad)}<small>${h(m.acik)}</small></span>${im('ileri', 18)}</button>`).join('')}</div><button class="dg ik" id="vaz" style="width:100%;margin-top:6px">Vazgeç</button>`, true);
    $('vaz').onclick = () => git(i + 1); document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { S.git(U.vaka.olcum[b.dataset.m].kamera ?? [5, 10, 9, 8][i]); kip = { tur: 'olc', i, mod: b.dataset.m, turlar: [], ara: [], bas: null, ilk: simdi() }; olcCiz(); });
  }
  const simdi = () => S.akis.t * OLCEK;
  function olcCiz() {
    const k = kip, m = U.vaka.olcum[k.mod], n = m.nokta[k.i], y = k.mod === 'ara' ? 0 : k.bas === null ? 0 : k.mod === 'adim' ? k.ara.length + 1 : 1;
    const adi = t => k.mod === 'adim' ? t.map(x => Math.round(x)).join(' + ') : Math.round(t) + ' sn';
    kutu(`<div class="saat"><b id="st">0</b><span class="kucuk" style="flex:1">saniye</span><button class="sure" id="hz" style="padding:0 10px">Görüntü ${S.carp}x</button><button class="sure" id="vaz" style="padding:0 4px">Vazgeç</button></div><div class="turlar" aria-label="Turlar">${k.turlar.map((t, j) => `<button data-t="${j}" aria-label="${j + 1}. turu sil">${adi(t)}${im('sil', 13)}</button>`).join('') || `<span class="kucuk">${h(m.acik)}</span>`}</div>${m.atla && k.bas === null ? `<button class="dg ik" id="atla" style="width:100%;margin-bottom:8px">${h(m.atla)}</button>` : ''}<button class="dg" id="tk" style="width:100%;min-height:66px">${h(n[y])}</button><div style="display:grid;margin-top:8px"><button class="dg ik" id="bt" ${k.turlar.length < 3 ? 'disabled' : ''}>${k.turlar.length < 3 ? `En az 3 tur gerekiyor (${k.turlar.length}/3)` : `${k.turlar.length} turla bitir`}</button></div>`, true);
    $('vaz').onclick = () => { S.carp = 1; git(k.i + 1); }; $('hz').onclick = () => { S.carp = S.carp >= (m.enHizli || 4) ? 1 : S.carp * 2; $('hz').textContent = `Görüntü ${S.carp}x`; }; if ($('atla')) $('atla').onclick = () => { const f = OLAY[k.mod]; S.bekle(a => !f(a)); S.bekle(f); S.carp = m.enHizli || 4; olcCiz(); };
    $('tk').onclick = () => { const t = simdi(); if (k.mod === 'ara') { if (k.bas !== null) k.turlar.push(t - k.bas); k.bas = t; } else if (k.bas === null) { k.bas = k.once = t; } else if (k.mod === 'adim') { k.ara.push(t - k.once); k.once = t; if (k.ara.length === 3) { k.turlar.push(k.ara); k.ara = []; k.bas = null; } } else { k.turlar.push(t - k.bas); k.bas = null; } olcCiz(); };
    document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { k.turlar.splice(+b.dataset.t, 1); olcCiz(); });
    $('bt').onclick = () => { S.carp = 1; kip = null; U.o.olcum(k.i, k.mod, k.turlar, k.mod === 'durus' ? (simdi() - k.ilk) / 60 : 0); S.git(k.i + 1); U.ilerle(); }; const s = document.querySelector('.turlar'); s.scrollLeft = 1e4;
  }

  // --- Çetele: kapıdan geçen her jant işaretlenir ---
  function cetBasla(i) {
    S.git(11); S.bekle(a => a.sonKapi === a.a.boya.bidon - 5); S.carp = 2; kip = { tur: 'cet', i, gercek: [], isaret: [] }; cetCiz();
  }
  function cetCiz() {
    const k = kip, m = U.vaka.olcum.cetele, n = k.isaret.length, g = k.gercek, sira = g[n];
    if (n >= m.tam) { S.carp = 1; kutu(`<h2>${h(m.soru)}</h2>${serit()}<div class="liste">${m.secenek.map(s => `<button class="is" data-s="${s.id}"><span class="gen">${h(s.metin)}</span>${im('ileri', 18)}</button>`).join('')}</div>`, true); sonaKay();
      document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { kip = null; U.o.cetele(k.i, k.isaret, g.slice(0, n), b.dataset.s); S.git(k.i + 1); U.ilerle(); }); return; }
    kutu(`<div class="saat"><b>${n}<small>/${m.tam}</small></b><span class="kucuk" style="flex:1" id="cs">${sira ? `Sıradaki: ${n + 1}. jant, ${sira.renk.toLocaleLowerCase('tr')}` : 'Kapıdan geçecek jantı bekle'}</span><button class="sure" id="hz" style="padding:0 10px">Görüntü ${S.carp}x</button><button class="sure" id="vaz" style="padding:0 4px">Vazgeç</button></div>${serit()}<div class="iki"><button class="dg" id="sg" style="min-height:62px" ${sira ? '' : 'disabled'}>Sağlam</button><button class="dg kor" id="rt" style="min-height:62px" ${sira ? '' : 'disabled'}>Ret</button></div><p class="kucuk" style="margin-top:8px">${n ? '<button id="ga" class="sure" style="text-decoration:underline">Son işareti geri al</button>' : 'Kapı lambası kırmızı yanıp jant etiketlenirse rettir.'}</p>`, true); sonaKay();
    const isle = x => { k.isaret.push(x); cetCiz(); }; $('sg').onclick = () => isle(false); $('rt').onclick = () => isle(true); if ($('ga')) $('ga').onclick = () => { k.isaret.pop(); cetCiz(); };
    $('vaz').onclick = () => { S.carp = 1; git(k.i + 1); }; $('hz').onclick = () => { S.carp = S.carp === 4 ? 1 : S.carp * 2; $('hz').textContent = `Görüntü ${S.carp}x`; };
  }
  const serit = () => `<div class="turlar cet" aria-label="Çetele">${kip.gercek.map((x, j) => `${x.sira === 1 ? '<em>yeni bidon</em>' : ''}<span class="${kip.isaret[j] === undefined ? '' : kip.isaret[j] ? 'r' : 's'}"><b>${kip.isaret[j] === undefined ? '?' : kip.isaret[j] ? 'R' : 'S'}</b>${x.renk[0]}</span>`).join('') || '<span class="kucuk" style="border:0;width:auto">İşaretlerin burada sıralanır. Harf jantın rengidir.</span>'}</div>`;
  const sonaKay = () => { const e = document.querySelector('.turlar'); if (e) e.scrollLeft = 1e4; };

  // --- Konuşma ---
  function konusCiz(cevap) {
    const g = kip.g, o = U.o, k = o.kisi(g.kisi), l = g.hak ? o.sorular(g.kisi) : [];
    kutu(`<div class="bas" style="justify-content:flex-start">${portre(k.id, 72)}<div style="flex:1"><h2>${h(k.ad)}</h2><p class="kucuk">${h(k.unvan)}, sana karşı ${o.guvenAd(k.id)}</p></div></div><div class="kayar"><p class="cevap">${h(cevap)}</p>${l.map(s => `<button class="sor" data-q="${s.id}">${h(s.soru)}</button>`).join('')}${!l.length ? `<p class="kucuk">${g.hak ? 'Şimdilik soracak başka bir şeyin yok. Yeni bir şey öğrenince tekrar gel.' : 'İşine dönmesi gerekiyor. Devamı için sonra tekrar uğrayabilirsin.'}</p>` : ''}</div><button class="dg ${l.length ? 'ik' : ''}" id="bt" style="width:100%;margin-top:8px">${l.length ? `Teşekkür et ve ayrıl (${g.hak} soru hakkın var)` : 'Ayrıl'}</button>`, true);
    document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const c = o.sor(g, b.dataset.q); U.yaz(); konusCiz(c.cevap); }); $('bt').onclick = () => { const y = o.kisi(g.kisi); kip = null; if (y.kamera !== undefined) S.git(y.yer); U.ilerle(); };
  }

  addEventListener('resize', () => U.sayfa === 'saha' && yerles());
  const api = {
    ac(i) { if (i !== undefined) { kip = null; S.git(i); } }, birak() { S.carp = 1; if (kip?.i !== undefined) S.git(kip.i + 1); kip = null; $('nav').style.display = ''; },
    ciz() { if (kip?.tur === 'goz') izleCiz(); else if (kip?.tur === 'olc') olcCiz(); else if (kip?.tur === 'cet') cetCiz(); else if (kip?.tur === 'cihaz') cihaz.ciz(); else if (kip?.tur !== 'kon') panel(); }, mesgul: () => !!kip, istasyon: git,
    olay(o, i, j) { if (o === 'kontrol' && kip?.tur === 'cet' && kip.gercek.length < U.vaka.olcum.cetele.tam) { kip.gercek.push({ ret: j.ret, sira: j.sirasi, renk: RENK_AD[j.renk] }); if (U.sayfa === 'saha') cetCiz(); } },
    kisi(id) { const o = U.o, k = o.kisi(id); if (!o.musait(id)) return kisiBekle(id); const g = o.konus(id); if (!g) return; kip = { tur: 'kon', g }; S.git(k.kamera ?? k.yer); U.esle(); U.yaz(); U.ciz(); konusCiz(o.selam(id)); },
    kare(dt) { if (kip?.tur === 'goz') birik(dt); if ((son += dt) > .1) { son = 0; durumYaz(); if (kip?.tur === 'olc' && $('st')) $('st').textContent = kip.bas === null ? 0 : Math.round(simdi() - (kip.mod === 'adim' ? kip.once : kip.bas)); } } };
  return api;
}
