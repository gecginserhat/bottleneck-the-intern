// Oynanışı anlatan kısa tanıtım. İlk açılışta sahnenin üstünde gezer, sonra menüden açılır. Her sayfada atlanabilir.
import { $, h } from './ortak.js';
import { ADIM_AD } from '../oyun/motor.js';
const SAYFA = [
  [0, 'You are an intern in a wheel factory', 'The line slows down, wheels come back, money is lost. Each week you work in one unit and find the cause of one problem. You do it in four steps.'],
  [4, '', 'Your manager describes the problem in a mail. Read it at your desk and choose what you are solving that week.'],
  [2, '', 'Go to the floor: watch the line, time the machines, talk to people, check the records. What you learn goes into your notebook by itself. Everything takes time, and the day ends at 18:00.'],
  [3, '', 'Choose the cause, the findings that show it and what should change. The mail is written for you. Your manager looks at your evidence, then approves it or sends it back.'],
  [1, '', 'Your proposal runs on the line the next day and the simulation works out the result. You can also skip the internship and manage the factory yourself: fix breakdowns, add machines and people, grow the cash.'],
];
export function tanitim(U, { giris, ust = '', ustKur, adimlar, bitti }) {
  let i = 0; const son = () => { try { localStorage.setItem('darbogaz.tanitim', '1'); } catch { /* kayıt kapalı */ } bitti(); };
  function ciz() {
    const [kam, ad, metin] = SAYFA[i], bit = i === SAYFA.length - 1, ic = `<div class="tanU">${ust || '<h2>How to play</h2>'}<button type="button" class="sure" id="tS">${bit ? '' : 'Skip'}</button></div>${adimlar(i)}<div class="tanM" aria-live="polite"><h1>${h(ad || ADIM_AD[i - 1])}</h1><p>${h(metin)}</p></div><div class="iki"><button type="button" class="dg ik" id="tG" ${i ? '' : 'disabled'}>Back</button><button type="button" class="dg" id="tI">${bit ? giris ? 'Start' : 'Close' : 'Next'}</button></div>`;
    const kur = () => { ustKur?.(); $('tS').hidden = bit; $('tS').onclick = son; $('tG').onclick = () => { i--; ciz(); }; $('tI').onclick = () => { if (bit) return son(); i++; ciz(); }; };
    if (giris) { $('ek').innerHTML = `<section id="tan" role="dialog" aria-label="How to play">${ic}</section>`; U.S.pay(0, $('tan').offsetHeight); U.S.git(kam); kur(); } else U.pencere(`<div class="tan">${ic}</div>`, kur);
    $('tI').focus({ preventScroll: true });
  }
  ciz();
}
