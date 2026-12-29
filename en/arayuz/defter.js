// Defter: sahada, kayıtta ve konuşmada bulunan her şey. Karar vermek öneri ekranının işidir.
import { saatYaz } from '../oyun/motor.js';
import { $, h, sec, KAYNAK } from './ortak.js';
export function defterKur(U) {
  const V = U.vaka, kart = k => `<div class="kan"><small><span>${KAYNAK[k.kaynak]}, ${h(k.ad)}</span><span>${saatYaz(k.dk)}</span></small>${h(k.metin)}</div>`;
  return { ciz() {
    const d = U.o.d, z = d.zincir, kay = $('df')?.scrollTop || 0; $('nav').style.display = '';
    $('govde').innerHTML = `<section class="ekran"><div class="ic defter" id="df"><label class="srn">The problem you are solving this week${sec('zS', V.sorun.map(s => [s.id, s.metin]), z.sorun, 'Choose')}</label>${d.kanit.length ? [...V.gunler.keys()].map(i => i + 1).filter(g => d.kanit.some(k => k.gun === g)).reverse().map(g => `<div class="gunB"><h2>${h(V.gunler[g - 1])}</h2></div>${d.kanit.filter(k => k.gun === g).sort((a, b) => b.dk - a.dk).map(kart).join('')}`).join('') : '<div class="gunB"><h2>Your notebook is empty</h2></div><p class="kan">Everything you watch, measure, hear on the floor and find in the records is written here by itself.</p>'}</div><div class="ayak"><button class="dg" id="zO" ${d.kanit.length ? '' : 'disabled'}>${d.taslak ? 'Back to your unfinished proposal' : 'I found the cause, prepare a proposal'}</button></div></section>`; $('df').scrollTop = kay;
    $('zS').onchange = e => { z.sorun = e.target.value; U.yaz(); U.ciz(); }; $('zO').onclick = () => U.git('oner'); } };
}
