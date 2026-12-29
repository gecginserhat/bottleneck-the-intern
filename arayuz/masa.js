// Masa: posta kutusu, mail yazma, kayıt tabloları, hesap.
import { saatYaz, say } from '../oyun/motor.js';
import { kisaGun, suz, grupla } from '../oyun/kayit.js';
import { $, h, im, sec, satirla } from './ortak.js';
import { portre } from './portre.js';
import { CIZIM } from './cizim.js';

export function masaKur(U) {
  let sek = 'posta', kutu = 'gelen', mail = null, tb = null, g = {}, hes = 'parca', hg = {};
  const V = U.vaka, sr = V.sureler, son = () => U.o.d;
  const cer = (ic, ust = '', alt = '') => { const kay = $('mi')?.scrollTop || 0, k = [sek, kutu, mail, tb].join(), ayni = $('mi')?.dataset.k === k; $('nav').style.display = '';
    $('govde').innerHTML = `<section class="ekran"><div class="sek" role="tablist">${[['posta', 'Posta'], ['kayit', 'Kayıtlar'], ['hesap', 'Hesap'], ...(V.siparis ? [['sira', 'Sıra']] : [])].map(([k, a]) => `<button role="tab" data-sek="${k}" aria-selected="${sek === k}">${a}</button>`).join('')}</div>${ust}<div class="ic" id="mi" data-k="${h(k)}">${ic}</div>${alt}</section>`; if (ayni) $('mi').scrollTop = kay;
    document.querySelectorAll('[data-sek]').forEach(b => b.onclick = () => { sek = b.dataset.sek; mail = null; tb = null; api.ciz(); }); if ($('ger')) $('ger').onclick = () => { mail = null; tb = null; api.ciz(); }; };
  const geri = (ad, ek = '') => `<div class="arac"><button id="ger" aria-label="Geri">${im('geri')}</button><h2>${h(ad)}</h2>${ek}</div>`, kisi = id => U.o.kisi(id), zaman = p => (p.gun === son().gun ? '' : kisaGun(V.gunler[p.gun - 1]).replace(/ \S+$/, '') + ' ') + saatYaz(p.dk);

  // --- Posta ---
  function posta() {
    const d = son(), l = d.posta.filter(p => p.kutu === kutu).map((p, i) => [p, i]).sort((a, b) => b[0].gun - a[0].gun || b[0].dk - a[0].dk || b[1] - a[1]).map(x => x[0]), n = d.posta.filter(p => !p.okundu).length;
    cer((l.map(p => { const k = kisi(p.kimden || p.kime); return `<button class="po ${p.okundu ? '' : 'yeni'}" data-m="${h(p.id)}">${portre(k.id, 40)}<span><b>${p.kutu === 'giden' ? 'Kime: ' : ''}${h(k.ad)}</b><span class="k">${h(p.konu)}</span></span><time>${zaman(p)}</time></button>`; }).join('') || '<p class="not">Henüz mail yok.</p>')
      + (kutu === 'gelen' ? `<p class="not">Takıldıysan danışman mühendis Feride Uluğ'a sorabilirsin. Her ipucu teşhis puanından 6 düşürür.</p><div style="padding:0 12px 16px"><button class="dg ik" id="ipu" style="width:100%" ${U.o.sigar(sr.danisman) ? '' : 'disabled'}>Danışmana sor, ${sr.danisman} dk</button></div>` : ''),
      `<div class="arac">${[['gelen', 'Gelen' + (n ? ` (${n})` : '')], ['giden', 'Giden']].map(([k, a]) => `<button data-kutu="${k}" aria-selected="${kutu === k}">${a}</button>`).join('')}<span style="flex:1"></span></div>`, `<div class="ayak"><button class="dg" id="yeni" ${d.kanit.length ? '' : 'disabled'}>${d.taslak ? 'Yarım kalan önerine dön' : 'Yöneticine öneri yaz'}</button></div>`);
    document.querySelectorAll('[data-kutu]').forEach(b => b.onclick = () => { kutu = b.dataset.kutu; api.ciz(); }); document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mail = b.dataset.m; son().posta.find(p => p.id === mail).okundu = true; U.yaz(); U.ciz(); });
    $('yeni').onclick = () => U.git('oner'); if ($('ipu')) $('ipu').onclick = U.ipucu;
  }
  const geriDon = p => { const s = son().sonOneri; return s && p.konu === 'Ynt: ' + s.konu && !['onay', 'deneme'].includes(s.kod); };
  function oku() {
    const p = son().posta.find(x => x.id === mail), k = kisi(p.kimden || p.kime), ben = p.kutu === 'giden';
    cer(`<article class="mail"><h1 style="font-size:21px">${h(p.konu)}</h1><div class="kim">${portre(k.id, 48)}<div style="flex:1"><b>${ben ? 'Kime: ' : ''}${h(k.ad)}</b><br><span class="kucuk">${h(k.unvan)}${p.bilgi?.length ? `<br>Bilgi: ${p.bilgi.map(b => h(kisi(b).ad)).join(', ')}` : ''}</span></div><time class="kucuk">${zaman(p)}</time></div><div class="gov">${satirla(p.metin)}</div>${p.yanit ? `<div style="margin-top:18px;display:grid;gap:8px"><h3>${p.yanitlandi === undefined ? 'Kısa yanıt' : 'Yanıtladın'}</h3>${p.yanit.map((y, i) => { const s = V.postalar.find(q => q.id === p.id)?.yanit[i].sure || 0; return p.yanitlandi === undefined ? `<button class="is" style="border:1px solid #a9afad;border-radius:8px;padding:8px 12px;font-weight:400" data-y="${i}" ${U.o.sigar(s) ? '' : 'disabled'}><span class="gen">${h(y.ad)}</span><span class="sure">${s ? s + ' dk' : ''}</span></button>` : i === p.yanitlandi ? `<p>${h(y.ad)}</p>` : ''; }).join('')}</div>` : ''}${p.id === 'gorev' ? `<div style="margin-top:18px"><h3>Bu hafta neyi çözüyorsun?</h3><p class="kucuk">Birini seç, sahaya in. Sonra defterden değiştirebilirsin.</p>${V.sorun.map(s => `<button class="is sec" data-so="${s.id}" aria-pressed="${son().zincir.sorun === s.id}"><span class="gen">${h(s.metin)}</span></button>`).join('')}</div>` : ''}${!ben && p.kimden === V.yonetici && p.id !== 'gorev' && son().kanit.length && U.o.adim() < 4 ? `<button class="dg ik" id="cvp" style="margin-top:18px;width:100%">${geriDon(p) ? 'Önerini düzelt' : 'Öneri yaz'}</button>` : ''}</article>`, geri(ben ? 'Giden kutusu' : 'Gelen kutusu'));
    document.querySelectorAll('[data-y]').forEach(b => b.onclick = () => { if (U.o.mailYanitla(mail, +b.dataset.y)) U.ilerle(); }); document.querySelectorAll('[data-so]').forEach(b => b.onclick = () => { son().zincir.sorun = b.dataset.so; U.yaz(); mail = null; U.git('saha', 0); }); if ($('cvp')) $('cvp').onclick = () => U.git('oner');
  }

  // --- Kayıtlar ---
  function kayitlar() {
    cer(V.tablolar.filter(t => t.tur !== 'maliyet').map(t => { const a = son().acik.includes(t.id); return `<button class="sat" data-tb="${t.id}" ${a || U.o.sigar(sr.kayit) ? '' : 'disabled'}><span><b>${h(t.ad)}</b><span class="kucuk">${h(t.alt)}</span></span><span class="sure">${a ? 'Açık' : sr.kayit + ' dk'}</span>${im('ileri', 18)}</button>`; }).join('') + '<p class="not">Bir kaydı ilk kez incelemek süre alır. Sonra istediğin kadar açabilirsin.</p>');
    document.querySelectorAll('[data-tb]').forEach(b => b.onclick = () => { const v = son().acik.includes(b.dataset.tb); if (!U.o.tabloAc(b.dataset.tb)) return; tb = b.dataset.tb; g = { suzgec: {}, grup: null, hepsi: false }; v ? api.ciz() : U.ilerle(); });
  }
  function tablo() {
    const t = V.tablolar.find(x => x.id === tb), T = U.o.tablo(tb), sade = t.tur === 'belge', r = suz(T, g.suzgec), boyut = sade ? [] : T.kolon.filter(k => typeof T.satir[0]?.[T.kolon.indexOf(k)] === 'string' && !t.suzmez?.includes(k)), sayi = T.kolon.map((_, i) => typeof T.satir[0]?.[i] === 'number'), sz = Object.values(g.suzgec).filter(Boolean); let ic = ''; g.grup ??= boyut[0] || '';
    if (!sade) ic += `<div class="cips gr_" role="group" aria-label="Neye göre">${[...boyut.map(k => [k, k]), ['', 'Liste']].map(([k, a]) => `<button data-gr="${h(k)}" aria-pressed="${g.grup === k}">${h(a)}</button>`).join('')}</div><details class="szg" id="sD" ${g.sD ? 'open' : ''}><summary>${sz.length ? 'Süzüldü: ' + h(sz.join(', ')) : 'Süz'}</summary><div class="suz">${boyut.map(k => `<label>${k}${sec('s_' + boyut.indexOf(k), [...new Set(T.satir.map(x => x[T.kolon.indexOf(k)]))].map(x => [x, x]), g.suzgec[k] || '', 'Hepsi')}</label>`).join('')}</div></details>`;
    const l = g.grup ? grupla(T, r, g.grup, t.deger) : null, enb = l && Math.max(...l.map(x => x.v), 1), birim = t.birim || (t.deger === 'Dakika' ? 'dakika' : 'sevk edilen jant');
    if (l) ic += `<div class="grafik"><h3>${h(g.grup)} bazında toplam ${birim}</h3>${l.map(x => `<div class="cb" title="${h(x.ad)}: ${say(x.v)}"><span>${h(x.ad)}</span><div><i style="--w:${Math.max(1, x.v / enb * 78)}%"></i><b>${say(x.v)}</b></div></div>`).join('') || '<p>Bu süzgece uyan kayıt yok.</p>'}</div>`;
    else ic += `<table class="${t.tur === 'belge' ? 'blg' : !sade && T.kolon.length > 4 ? 'cok' : ''}"><thead><tr>${T.kolon.map((k, i) => `<th class="${sayi[i] ? 's' : ''}">${h(k)}</th>`).join('')}</tr></thead><tbody>${(g.hepsi || sade ? r : r.slice(0, 60)).map(x => `<tr>${x.map((c, i) => `<td class="${sayi[i] ? 's' : ''}">${h(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>${!g.hepsi && !sade && r.length > 60 ? `<div style="padding:12px"><button class="dg ik" id="hep" style="width:100%">Kalan ${r.length - 60} satırı göster</button></div>` : ''}`;
    ic = (T.notlar.length ? `<div class="not">${T.notlar.map(n => `<span>${h(n)}</span>`).join('')}</div>` : '') + (t.cizim ? CIZIM[t.cizim] : '') + ic + `<p class="not">${h(t.aciklama)}</p>`; const kapali = t.tur === 'belge' && !t.kanit.length, olur = t.tur === 'belge' || (g.grup && l.length);
    cer(ic, geri(t.ad), kapali ? '' : `<div class="ayak"><button class="dg" id="not" ${olur ? '' : 'disabled'}>${olur ? 'Bunu deftere not al' : g.grup ? 'Bu süzgece uyan kayıt yok' : 'Not almak için bir başlık seç'}</button></div>`);
    boyut.forEach((k, i) => $('s_' + i).onchange = e => { g.suzgec[k] = e.target.value; g.sD = true; tablo(); }); document.querySelectorAll('[data-gr]').forEach(b => b.onclick = () => { g.grup = b.dataset.gr; tablo(); }); if ($('sD')) $('sD').ontoggle = e => g.sD = e.target.open; if ($('hep')) $('hep').onclick = () => { g.hepsi = true; tablo(); }; if ($('not')) $('not').onclick = () => { U.o.tabloNot(tb, g); U.yeniNot(); };
  }

  // --- Hesap ---
  const HAZIR = { parca: ['Bir janta kaç saniye düşer?', [['dakika', 'Günlük net çalışma, dakika'], ['adet', 'Günde istenen jant']]], adet: ['Bu süreyle günde kaç jant çıkar?', [['dakika', 'Günlük net çalışma, dakika'], ['saniye', 'Bir jantın süresi, saniye']]] };
  const HES = Object.fromEntries((V.hesapTur || ['parca', 'adet']).filter(k => k !== 'kazanc').map(k => { const o = V.hesaplar?.find(x => x.id === k); return [k, o ? [o.ad, o.alan] : HAZIR[k]]; })); hes = Object.keys(HES)[0];
  function hesap() {
    const [, al] = HES[hes], l = son().hesap, ol = son().kanit.filter(k => k.tur && k.deger);
    cer(`<div class="form"><label>Neyi hesaplıyorsun?${sec('hT', Object.entries(HES).map(([k, x]) => [k, x[0]]), hes)}</label><div class="iki">${al.map(([k, a]) => `<label>${a}<input id="h_${k}" inputmode="decimal" value="${h(hg[k] ?? '')}" autocomplete="off"></label>`).join('')}</div>${al.some(([k]) => k === 'saniye') && ol.length ? `<label>Defterden süre al${sec('hO', ol.map(k => [k.deger, `${k.ad}: ${k.deger} sn`]), '', 'Ölçüm seç')}</label>` : ''}<p class="uyari" id="hS" aria-live="polite"></p><button class="dg" id="hK">Hesabı kaydet, ${sr.hesap} dk</button></div><h3 style="padding:4px 14px 6px">Kayıtlı hesaplar</h3>${l.length ? [...l].reverse().map(x => `<p class="not" style="border-top:1px solid #e4e5e1;color:inherit;font-size:15px">${h(x.metin)}</p>`).join('') : '<p class="not">Hesap yapmak zorunda değilsin. Kazanç hesabı öneriyi yazarken kendiliğinden çıkar.</p>'}`);
    const yaz = () => { const s = U.o.hesapla(hes, hg); $('hS').textContent = s?.metin || 'Alanları doldur, sonuç burada çıkar.'; $('hK').disabled = !s?.metin || !U.o.sigar(sr.hesap); }; al.forEach(([k]) => $('h_' + k).oninput = e => { hg[k] = e.target.value; yaz(); }); if ($('hO')) $('hO').onchange = e => { hg.saniye = $('h_saniye').value = e.target.value; yaz(); };
    $('hT').onchange = e => { hes = e.target.value; hesap(); }; $('hK').onclick = () => { if (U.o.hesapKaydet(hes, hg)) { U.haber('<b>Hesap kaydedildi.</b>'); U.ilerle(); } }; yaz();
  }
  // --- Sıra: siparişleri renk ve araca göre dizme ekranı ---
  const degisim = l => l.reduce((a, x, i) => a + (i && V.siparis[x].renk !== V.siparis[l[i - 1]].renk ? 1 : 0), 0), siraMetin = l => l.map(i => V.siparis[i].no).join(', '), RK = { Siyah: '#23272a', Bronz: '#8a5526', 'Gümüş': '#c4c9cb' };
  function sira() {
    const d = son(), l = d.sira ||= V.siparis.map((_, i) => i), ayni = d.siraK?.join() === l.join();
    cer(`<div class="not"><span>${tut === null ? 'Taşımak istediğin siparişe dokun, sonra gideceği yere dokun.' : `${V.siparis[l[tut]].no} nereye gelsin? Vazgeçmek için aynı siparişe dokun.`}</span></div><div class="sira ${tut === null ? '' : 'tut'}">${l.map((x, i) => { const s = V.siparis[x], yik = i && V.siparis[l[i - 1]].renk !== s.renk; return `${yik ? '<em>Kabin yıkanır</em>' : ''}<button data-i="${i}" aria-pressed="${tut === i}"><b>${i + 1}</b><i style="--r:${RK[s.renk]}"></i><span>${s.no} ${h(s.renk)}<small>${h(s.musteri)}, 10 jant</small></span><span class="ar ${s.arac === 'oglen' ? 'og' : ''}">${h(V.araclar[s.arac].kisa)} aracı</span></button>`; }).join('')}</div><p class="not">Öğle aracı 12.00'de, akşam aracı 18.00'de kalkar. Hat siparişleri bu sırayla boyar. Hangi siparişin yetişeceğini burada görmezsin, sahada belli olur.</p>`, '', `<div class="ayak"><p class="kucuk" style="margin-bottom:6px">Günde <b style="color:var(--murekkep)">${degisim(l)}</b> renk değişimi. Bugünkü sırada ${degisim(V.siparis.map((_, i) => i))}.</p><button class="dg" id="sK" ${ayni || !U.o.sigar(sr.hesap) ? 'disabled' : ''}>${ayni ? 'Kayıtlı, mailde önerine eklenir' : `Sırayı kaydet, ${sr.hesap} dk`}</button></div>`);
    document.querySelectorAll('.sira [data-i]').forEach(b => b.onclick = () => { const i = +b.dataset.i; if (tut === null) tut = i; else { const [x] = l.splice(tut, 1); l.splice(i, 0, x); tut = null; U.yaz(); } sira(); });
    $('sK').onclick = () => { if (!U.o.harca(sr.hesap, 'Sipariş sırası denemesi')) return; d.siraK = [...l]; if (d.taslak) U.git('oner'); U.ilerle(); };
  }
  let tut = null;
  const api = { ac(n) { if (n === 'gelen') { sek = 'posta'; kutu = 'gelen'; mail = null; } if (n?.startsWith('m:')) { sek = 'posta'; kutu = 'gelen'; mail = n.slice(2); const p = son().posta.find(x => x.id === mail); if (p) p.okundu = true; U.yaz(); }
      if (n === 'kayit' || n === 'hesap' || n === 'sira') { sek = n; tb = null; }
    },
    ciz() { if (sek === 'posta') mail ? oku() : posta(); else if (sek === 'kayit') tb ? tablo() : kayitlar(); else if (sek === 'sira') sira(); else hesap(); } };
  return api;
}
