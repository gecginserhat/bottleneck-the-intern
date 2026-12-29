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
    ekran(`<header><h1>Final presentation</h1><p>You have evidence from ${h(oz.length)} ${/^\D?1$/.test(h(oz.length)) ? 'unit' : 'units'}.</p></header>${kisi()}<p>${satirla(F.davet)}</p><button class="dg" id="fH">Prepare the presentation</button><button class="dg ik" id="fP">Back to the units</button>`);
    $('fH').onclick = hazirla; $('fP').onclick = () => U.planAc(davet);
  }
  function hazirla() {
    const sec = f.secim.map(bul), t = sec.reduce((a, s) => a + s.sn, 0), kal = hep.filter(s => !f.secim.includes(s.id)), kst = $('ek').querySelector('.son')?.scrollTop || 0, gr = [[null, 'Overall'], ...oz.map(z => [z.id, z.birim])];
    ekran(`<header class="fsure"><div class="bas"><h2>Your presentation</h2><b>${dk(t)} / ${dk(F.toplamSure)}</b></div><i style="--w:${Math.min(100, t / F.toplamSure * 100)}%" class="${t > F.toplamSure ? 'cok' : ''}"></i><p>${t > F.toplamSure ? 'You are over three minutes. Slides that don\'t fit won\'t be heard.' : 'The slides are presented in this order.'}</p></header>
      <section class="slt">${sec.map((s, i) => `<div><span><b>${i + 1}. ${h(s.ad)}</b><small>${h(s.metin)}</small></span><span class="sure">${s.sn} s</span><button data-yuk="${i}" aria-label="Move the slide ${h(s.ad)} up" ${i ? '' : 'disabled'}>${im('yukari', 18)}</button><button data-cik="${i}" aria-label="Remove the slide ${h(s.ad)}">${im('sil', 18)}</button></div>`).join('') || '<p class="kucuk">You haven\'t picked a slide yet. Add from below.</p>'}</section>
      <section><h2>What you can add from your notebook</h2>${gr.map(([id, ad]) => { const l = kal.filter(s => (s.birim || null) === id); return l.length ? `<h3 style="margin-top:14px">${h(ad)}</h3>${l.map(s => `<button class="is" data-ek="${h(s.id)}"><span class="gen">${h(s.birim ? s.ad.split(': ').pop().replace(/^./, c => c.toLocaleUpperCase('en')) : s.ad)}<small>${h(s.metin)}</small></span><span class="sure">${s.sn} s</span>${im('arti', 18)}</button>`).join('')}` : ''; }).join('')}</section>
      <button class="dg" id="fB" ${sec.length ? '' : 'disabled'}>Start presenting</button>`); $('ek').querySelector('.son').scrollTop = kst;
    const de = g => { g(); kay(); hazirla(); }; document.querySelectorAll('[data-ek]').forEach(b => b.onclick = () => de(() => f.secim.push(b.dataset.ek))); document.querySelectorAll('[data-cik]').forEach(b => b.onclick = () => de(() => f.secim.splice(+b.dataset.cik, 1)));
    document.querySelectorAll('[data-yuk]').forEach(b => b.onclick = () => de(() => { const i = +b.dataset.yuk; f.secim.splice(i - 1, 0, ...f.secim.splice(i, 1)); })); $('fB').onclick = () => { f.cevap = []; kay(); sunum(0); };
  }
  function sunum(i) {
    const sec = f.secim.map(bul), a = anlatilan(F, sec), s = a.l[i]; if (!s) { if (!a.kesildi) return soru(0); panel(`${kisi('Interrupting you')}<p class="cevap">Three minutes are up, let's stop here. I have questions.</p><button class="dg" id="fD" style="width:100%">OK</button>`); return $('fD').onclick = () => soru(0); }
    const t = a.l.slice(0, i + 1).reduce((x, q) => x + q.sn, 0); S.git(s.kam); panel(`<div class="bas"><span class="sure">Slide ${i + 1}</span><span class="sure">${dk(t)} / ${dk(F.toplamSure)}</span></div><i class="ilr" style="--w:${t / F.toplamSure * 100}%"></i><h2 style="margin:8px 0 4px">${h(s.ad)}</h2><p>${h(s.metin)}</p><button class="dg" id="fD" style="width:100%;margin-top:12px">${i + 1 < a.l.length || a.kesildi ? 'Continue' : 'Finish the presentation'}</button>`); $('fD').onclick = () => sunum(i + 1);
  }
  function soru(i) {
    const q = sorular(F, oz, f.secim.map(bul)), s = q[i]; if (!s) { f.puan = { ...finalPuan(kurgu(F, oz, f.secim.map(bul)).puan, f.cevap) }; kay(); return sonuc(); }
    S.git(s.kam); panel(`${kisi(`Question ${i + 1} of ${q.length}`)}<p class="cevap">${h(s.soru)}</p><div class="kayar">${s.secenek.map((c, j) => `<button class="sor" data-c="${j}">${h(c.ad)}</button>`).join('')}</div>`);
    document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const c = s.secenek[+b.dataset.c]; f.cevap[i] = c.puan; kay(); panel(`${kisi()}<p class="kucuk">You: ${h(c.ad)}</p><p class="cevap">${h(F.cevap[c.c])}</p><button class="dg" id="fD" style="width:100%">${i + 1 < q.length ? 'Next question' : 'See the result'}</button>`); $('fD').onclick = () => soru(i + 1); });
  }
  function sonuc() {
    $('govde').innerHTML = ''; const k = karne(F, birimler, staj.karne, f.puan), m = k.mektup, kg = kurgu(F, oz, f.secim.map(bul)), o = { ad: staj.ad, cozulen: k.cozulen, unvan: F.unvan, bolum: F.bolum };
    ekran(`<header><h1>${h(m.baslik)}</h1><p>${h(staj.ad)}, final internship score ${k.genel}</p></header><section class="mektup"><p>${satirla(mektupYaz(m.metin, o))}</p><p>${satirla(m.imza)}</p></section>
      <section><h2>Report card</h2><table class="sar"><thead><tr><th>Unit</th><th>Review</th><th class="s">Score</th></tr></thead><tbody>${birimler.map(b => { const x = staj.karne[b.id]; return `<tr><td>${h(b.ad)}</td><td>${x ? h(x.not) : 'Not done'}</td><td class="s">${x ? x.genel : 0}</td></tr>`; }).join('')}<tr><td>Final presentation</td><td>Structure ${f.puan.kurgu}, answers ${f.puan.cevap}</td><td class="s">${f.puan.genel}</td></tr></tbody><tfoot><tr><td>Overall</td><td></td><td class="s">${k.genel}</td></tr></tfoot></table><p class="kucuk" style="margin-top:8px">The unit average counts 80 percent, the presentation 20. Units not done count as zero. A job offer needs at least ${F.esik.teklif[0]} ${/^\D?1$/.test(F.esik.teklif[0]) ? 'point' : 'points'} and ${F.esik.teklif[1]} solved ${/^\D?1$/.test(F.esik.teklif[1]) ? 'unit' : 'units'}, a reference needs ${F.esik.referans[0]} ${/^\D?1$/.test(F.esik.referans[0]) ? 'point' : 'points'} and ${F.esik.referans[1]} ${/^\D?1$/.test(F.esik.referans[1]) ? 'unit' : 'units'}.</p></section>
      <section><h2>Notes on your presentation</h2><ul>${kg.notlar.map(([, x]) => `<li>${h(x)}</li>`).join('')}</ul></section>
      ${k.sonuc === 'teklif' ? `<button class="dg" id="fG">${staj.sirket ? 'Back to your job' : 'Accept the offer and start'}</button>` : ''}<button class="dg ${k.sonuc === 'teklif' ? 'ik' : ''}" id="fS">Open the internship logbook</button><button class="dg ik" id="fP">Back to the units</button><button class="dg ik" id="fY">Present again</button><p class="kucuk">The letter and the report card are part of the game, not real documents.</p>`);
    $('fS').onclick = () => stajDefteri(U, oz, sonuc); $('fP').onclick = () => U.planAc(sonuc); $('fY').onclick = bastan; if ($('fG')) $('fG').onclick = () => U.birimAc('sirket');
  }
  addEventListener('resize', () => { const e = document.querySelector('.sunum'); if (e) S.pay(0, innerHeight - e.getBoundingClientRect().top); });
  f.puan ? sonuc() : f.secim.length ? hazirla() : davet();
}
// Staj defteri: her birime bir sayfa
export function stajDefteri(U, oz, geri) {
  const say = k => (k.d ? 2 : 0) + (k.kaynak === 'olcum' || k.kaynak === 'saha' ? 1 : 0);
  $('ek').innerHTML = `<div class="son sdef"><div><div class="arac" style="position:sticky;top:0;z-index:2;margin:0 -16px"><button id="sG" aria-label="Back">${im('geri')}</button><h2>Internship logbook</h2></div><section class="kapak"><h1>Internship logbook</h1><p><b>${h(U.staj.ad)}</b><br>${h(U.dalim().ad)} engineering<br>Yeldere Wheels</p></section>
  ${oz.map((z, i) => `<article class="sayfa"><header><h2>${i + 1}. ${h(z.birim)}</h2><p class="kucuk">${h(z.gunler[0]?.ad || '')}${z.gunler.length > 1 ? ' to ' + h(z.gunler.at(-1).ad) + '' : ''}<br>${h(z.yonetici)}, ${h(z.unvan)}</p></header>
    <h3>Subject</h3><p>${h(z.sorun || z.dogruSorun)}</p><h3>Work done</h3>${z.gunler.map(g => `<p><b>${h(g.ad)}.</b> ${h(g.isler.join(', '))}.</p>`).join('')}
    <h3>Findings</h3><ul>${[...z.kanit].filter(k => k.g).sort((a, b) => say(b) - say(a)).slice(0, 5).map(k => `<li>${h(k.metin)} <span class="kucuk">(${KAYNAK[k.kaynak]})</span></li>`).join('') || '<li>No verified findings.</li>'}</ul>
    <h3>Result</h3><p>${z.cozuldu ? `Root cause: ${h(z.kok)}. What was done: ${h(z.oneri.at(-1) || '')}. It went from ${z.once} ${h(z.olcu)} a day to ${z.sonra} ${h(z.olcu)}.` : `The problem wasn't solved this week. ${z.neden && !z.dogruNeden ? `The cause was thought to be "${h(z.neden)}". ` : ''}The real cause: ${h(z.kok)}.`}</p>
    <h3>Method learned</h3><p><b>${h(z.yontem.ad)}.</b> ${h(z.yontem.f.ad)}: ${h(z.yontem.f.f)}. ${h(z.yontem.f.o)}.</p><p class="imza">Review: ${h(z.not)}<br><b>${h(z.yonetici)}</b></p></article>`).join('')}
  <p class="kucuk">This logbook was made from your work in the game. The numbers are fictional and it can't be used as a real internship document.</p></div></div>`; $('sG').onclick = geri;
}
