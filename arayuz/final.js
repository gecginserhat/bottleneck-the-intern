// Final: sunum hazırlığı, genel müdüre anlatım, sorular, karne, sonuç mektubu ve staj defteri. Kurallar oyun/staj.js içinde.
import { slaytlar, kurgu, sorular, anlatilan, finalPuan, karne, mektupYaz } from '../oyun/staj.js';
import { $, h, im, satirla, KAYNAK } from './ortak.js';
import { portre } from './portre.js';
const dk = s => `${s / 60 | 0}.${String(s % 60).padStart(2, '0')}`;
export function finalKur(U, { F, oz, kay, birimler, bastan }) {
  const { S, staj } = U, f = staj.final, hep = slaytlar(F, oz), bul = id => hep.find(s => s.id === id), GM = F.kisi; f.secim = (f.secim || []).filter(bul);
  const ekran = ic => { S.acik = false; $('ek').innerHTML = `<div class="son"><div>${ic}</div></div>`; };
  const kisi = alt => `<div class="bas" style="justify-content:flex-start">${portre(GM.id, 60)}<div style="flex:1"><h2>${h(GM.ad)}</h2><p class="kucuk">${h(alt || GM.unvan)}</p></div></div>`;
  const panel = ic => { S.acik = true; $('ek').innerHTML = ''; $('govde').innerHTML = `<section id="saha" class="tam sunum">${ic}</section>`; S.pay(0, innerHeight - $('saha').getBoundingClientRect().top); };

  function davet() {
    ekran(`<header><h1>Final sunumu</h1><p>${h(oz.length)} birimin kanıtı elinde.</p></header>${kisi()}<p>${satirla(F.davet)}</p><button class="dg" id="fH">Sunumu hazırla</button><button class="dg ik" id="fP">Birimlere dön</button>`);
    $('fH').onclick = hazirla; $('fP').onclick = () => U.planAc(davet);
  }
  function hazirla() {
    const sec = f.secim.map(bul), t = sec.reduce((a, s) => a + s.sn, 0), kal = hep.filter(s => !f.secim.includes(s.id)), kst = $('ek').querySelector('.son')?.scrollTop || 0, gr = [[null, 'Genel'], ...oz.map(z => [z.id, z.birim])];
    ekran(`<header class="fsure"><div class="bas"><h2>Sunumun</h2><b>${dk(t)} / ${dk(F.toplamSure)}</b></div><i style="--w:${Math.min(100, t / F.toplamSure * 100)}%" class="${t > F.toplamSure ? 'cok' : ''}"></i><p>${t > F.toplamSure ? 'Üç dakikayı aştın. Sığmayan slaytlar dinlenmez.' : 'Slaytlar bu sırayla anlatılır.'}</p></header>
      <section class="slt">${sec.map((s, i) => `<div><span><b>${i + 1}. ${h(s.ad)}</b><small>${h(s.metin)}</small></span><span class="sure">${s.sn} sn</span><button data-yuk="${i}" aria-label="${h(s.ad)} slaytını yukarı al" ${i ? '' : 'disabled'}>${im('yukari', 18)}</button><button data-cik="${i}" aria-label="${h(s.ad)} slaytını çıkar">${im('sil', 18)}</button></div>`).join('') || '<p class="kucuk">Henüz slayt seçmedin. Aşağıdan ekle.</p>'}</section>
      <section><h2>Defterinden eklenebilecekler</h2>${gr.map(([id, ad]) => { const l = kal.filter(s => (s.birim || null) === id); return l.length ? `<h3 style="margin-top:14px">${h(ad)}</h3>${l.map(s => `<button class="is" data-ek="${h(s.id)}"><span class="gen">${h(s.birim ? s.ad.split(': ').pop().replace(/^./, c => c.toLocaleUpperCase('tr')) : s.ad)}<small>${h(s.metin)}</small></span><span class="sure">${s.sn} sn</span>${im('arti', 18)}</button>`).join('')}` : ''; }).join('')}</section>
      <button class="dg" id="fB" ${sec.length ? '' : 'disabled'}>Sunuma başla</button>`); $('ek').querySelector('.son').scrollTop = kst;
    const de = g => { g(); kay(); hazirla(); }; document.querySelectorAll('[data-ek]').forEach(b => b.onclick = () => de(() => f.secim.push(b.dataset.ek))); document.querySelectorAll('[data-cik]').forEach(b => b.onclick = () => de(() => f.secim.splice(+b.dataset.cik, 1)));
    document.querySelectorAll('[data-yuk]').forEach(b => b.onclick = () => de(() => { const i = +b.dataset.yuk; f.secim.splice(i - 1, 0, ...f.secim.splice(i, 1)); })); $('fB').onclick = () => { f.cevap = []; kay(); sunum(0); };
  }
  function sunum(i) {
    const sec = f.secim.map(bul), a = anlatilan(F, sec), s = a.l[i]; if (!s) { if (!a.kesildi) return soru(0); panel(`${kisi('Araya giriyor')}<p class="cevap">Üç dakika doldu, burada durduralım. Sorularım var.</p><button class="dg" id="fD" style="width:100%">Tamam</button>`); return $('fD').onclick = () => soru(0); }
    const t = a.l.slice(0, i + 1).reduce((x, q) => x + q.sn, 0); S.git(s.kam); panel(`<div class="bas"><span class="sure">${i + 1}. slayt</span><span class="sure">${dk(t)} / ${dk(F.toplamSure)}</span></div><i class="ilr" style="--w:${t / F.toplamSure * 100}%"></i><h2 style="margin:8px 0 4px">${h(s.ad)}</h2><p>${h(s.metin)}</p><button class="dg" id="fD" style="width:100%;margin-top:12px">${i + 1 < a.l.length || a.kesildi ? 'Devam et' : 'Sunumu bitir'}</button>`); $('fD').onclick = () => sunum(i + 1);
  }
  function soru(i) {
    const q = sorular(F, oz, f.secim.map(bul)), s = q[i]; if (!s) { f.puan = { ...finalPuan(kurgu(F, oz, f.secim.map(bul)).puan, f.cevap) }; kay(); return sonuc(); }
    S.git(s.kam); panel(`${kisi(`${i + 1}. soru, toplam ${q.length}`)}<p class="cevap">${h(s.soru)}</p><div class="kayar">${s.secenek.map((c, j) => `<button class="sor" data-c="${j}">${h(c.ad)}</button>`).join('')}</div>`);
    document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const c = s.secenek[+b.dataset.c]; f.cevap[i] = c.puan; kay(); panel(`${kisi()}<p class="kucuk">Sen: ${h(c.ad)}</p><p class="cevap">${h(F.cevap[c.c])}</p><button class="dg" id="fD" style="width:100%">${i + 1 < q.length ? 'Sıradaki soru' : 'Sonucu gör'}</button>`); $('fD').onclick = () => soru(i + 1); });
  }
  function sonuc() {
    $('govde').innerHTML = ''; const k = karne(F, birimler, staj.karne, f.puan), m = k.mektup, kg = kurgu(F, oz, f.secim.map(bul)), o = { ad: staj.ad, cozulen: k.cozulen, unvan: F.unvan, bolum: F.bolum };
    ekran(`<header><h1>${h(m.baslik)}</h1><p>${h(staj.ad)}, staj sonu puanı ${k.genel}</p></header><section class="mektup"><p>${satirla(mektupYaz(m.metin, o))}</p><p>${satirla(m.imza)}</p></section>
      <section><h2>Karne</h2><table class="sar"><thead><tr><th>Birim</th><th>Değerlendirme</th><th class="s">Puan</th></tr></thead><tbody>${birimler.map(b => { const x = staj.karne[b.id]; return `<tr><td>${h(b.ad)}</td><td>${x ? h(x.not) : 'Çalışılmadı'}</td><td class="s">${x ? x.genel : 0}</td></tr>`; }).join('')}<tr><td>Final sunumu</td><td>Kurgu ${f.puan.kurgu}, cevaplar ${f.puan.cevap}</td><td class="s">${f.puan.genel}</td></tr></tbody><tfoot><tr><td>Genel</td><td></td><td class="s">${k.genel}</td></tr></tfoot></table><p class="kucuk" style="margin-top:8px">Birimlerin ortalaması yüzde 80, sunum yüzde 20. Çalışılmayan birim sıfır sayılır. İş teklifi için en az ${F.esik.teklif[0]} puan ve ${F.esik.teklif[1]} çözülmüş birim, referans için ${F.esik.referans[0]} puan ve ${F.esik.referans[1]} birim gerekir.</p></section>
      <section><h2>Sunumundan notlar</h2><ul>${kg.notlar.map(([, x]) => `<li>${h(x)}</li>`).join('')}</ul></section>
      ${k.sonuc === 'teklif' ? `<button class="dg" id="fG">${staj.sirket ? 'Görevine dön' : 'Teklifi kabul et, göreve başla'}</button>` : ''}<button class="dg ${k.sonuc === 'teklif' ? 'ik' : ''}" id="fS">Staj defterini aç</button><button class="dg ik" id="fP">Birimlere dön</button><button class="dg ik" id="fY">Sunumu yeniden yap</button><p class="kucuk">Mektup ve karne oyunun parçasıdır, gerçek bir belge değildir.</p>`);
    $('fS').onclick = () => stajDefteri(U, oz, sonuc); $('fP').onclick = () => U.planAc(sonuc); $('fY').onclick = bastan; if ($('fG')) $('fG').onclick = () => U.birimAc('sirket');
  }
  addEventListener('resize', () => { const e = document.querySelector('.sunum'); if (e) S.pay(0, innerHeight - e.getBoundingClientRect().top); });
  f.puan ? sonuc() : f.secim.length ? hazirla() : davet();
}
// Staj defteri: her birime bir sayfa
export function stajDefteri(U, oz, geri) {
  const say = k => (k.d ? 2 : 0) + (k.kaynak === 'olcum' || k.kaynak === 'saha' ? 1 : 0);
  $('ek').innerHTML = `<div class="son sdef"><div><div class="arac" style="position:sticky;top:0;z-index:2;margin:0 -16px"><button id="sG" aria-label="Geri">${im('geri')}</button><h2>Staj defteri</h2></div><section class="kapak"><h1>Staj defteri</h1><p><b>${h(U.staj.ad)}</b><br>${h(U.dalim().ad)} mühendisliği<br>Yeldere Jant</p></section>
  ${oz.map((z, i) => `<article class="sayfa"><header><h2>${i + 1}. ${h(z.birim)}</h2><p class="kucuk">${h(z.gunler[0]?.ad || '')}${z.gunler.length > 1 ? ' ile ' + h(z.gunler.at(-1).ad) + ' arası' : ''}<br>${h(z.yonetici)}, ${h(z.unvan)}</p></header>
    <h3>Konu</h3><p>${h(z.sorun || z.dogruSorun)}</p><h3>Yapılan işler</h3>${z.gunler.map(g => `<p><b>${h(g.ad)}.</b> ${h(g.isler.join(', '))}.</p>`).join('')}
    <h3>Bulgular</h3><ul>${[...z.kanit].filter(k => k.g).sort((a, b) => say(b) - say(a)).slice(0, 5).map(k => `<li>${h(k.metin)} <span class="kucuk">(${KAYNAK[k.kaynak]})</span></li>`).join('') || '<li>Doğrulanmış bulgu yok.</li>'}</ul>
    <h3>Sonuç</h3><p>${z.cozuldu ? `Kök neden: ${h(z.kok)}. Uygulanan: ${h(z.oneri.at(-1) || '')}. Günde ${z.once} ${h(z.olcu)} iken ${z.sonra} ${h(z.olcu)} oldu.` : `Bu hafta sorun çözülemedi. ${z.neden && !z.dogruNeden ? `Neden olarak "${h(z.neden)}" düşünüldü. ` : ''}Asıl neden: ${h(z.kok)}.`}</p>
    <h3>Öğrenilen yöntem</h3><p><b>${h(z.yontem.ad)}.</b> ${h(z.yontem.f.ad)}: ${h(z.yontem.f.f)}. ${h(z.yontem.f.o)}.</p><p class="imza">Değerlendirme: ${h(z.not)}<br><b>${h(z.yonetici)}</b></p></article>`).join('')}
  <p class="kucuk">Bu defter oyundaki çalışmandan oluştu. Sayılar kurgudur, gerçek staj belgesi olarak kullanılamaz.</p></div></div>`; $('sG').onclick = geri;
}
