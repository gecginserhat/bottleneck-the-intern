// Oynanışı anlatan kısa tanıtım. İlk açılışta sahnenin üstünde gezer, sonra menüden açılır. Her sayfada atlanabilir.
import { $, h } from './ortak.js';
import { ADIM_AD } from '../oyun/motor.js';
const SAYFA = [
  [0, 'Bir jant fabrikasında stajyersin', 'Hat yavaşlıyor, jantlar geri dönüyor, para kayboluyor. Her hafta bir birimde çalışır ve tek bir sorunun sebebini bulursun. Bunu dört adımda yaparsın.'],
  [4, '', 'Yöneticin sorunu mail ile anlatır. Maili masada oku, o hafta neyi çözeceğini seç.'],
  [2, '', 'Sahaya in: hattı izle, süre tut, çalışanlarla konuş, kayıtlara bak. Öğrendiklerin deftere kendiliğinden yazılır. Her iş süre harcar, gün 18.00\'de biter.'],
  [3, '', 'Sebebi, onu gösteren bulguları ve neyin değişeceğini seç. Mail senin yerine yazılır. Yöneticin kanıtına bakar, onaylar ya da geri gönderir.'],
  [1, '', 'Önerin ertesi gün hatta uygulanır, simülasyon sonucu hesaplar. Stajı atlayıp doğrudan fabrikayı da yönetebilirsin: arızayı düzelt, makine ve eleman ekle, kasayı büyüt.'],
];
export function tanitim(U, { giris, ust = '', ustKur, adimlar, bitti }) {
  let i = 0; const son = () => { try { localStorage.setItem('darbogaz.tanitim', '1'); } catch { /* kayıt kapalı */ } bitti(); };
  function ciz() {
    const [kam, ad, metin] = SAYFA[i], bit = i === SAYFA.length - 1, ic = `<div class="tanU">${ust || '<h2>Nasıl oynanır</h2>'}<button type="button" class="sure" id="tS">${bit ? '' : 'Atla'}</button></div>${adimlar(i)}<div class="tanM" aria-live="polite"><h1>${h(ad || ADIM_AD[i - 1])}</h1><p>${h(metin)}</p></div><div class="iki"><button type="button" class="dg ik" id="tG" ${i ? '' : 'disabled'}>Geri</button><button type="button" class="dg" id="tI">${bit ? giris ? 'Başla' : 'Kapat' : 'Devam'}</button></div>`;
    const kur = () => { ustKur?.(); $('tS').hidden = bit; $('tS').onclick = son; $('tG').onclick = () => { i--; ciz(); }; $('tI').onclick = () => { if (bit) return son(); i++; ciz(); }; };
    if (giris) { $('ek').innerHTML = `<section id="tan" role="dialog" aria-label="Nasıl oynanır">${ic}</section>`; U.S.pay(0, $('tan').offsetHeight); U.S.git(kam); kur(); } else U.pencere(`<div class="tan">${ic}</div>`, kur);
    $('tI').focus({ preventScroll: true });
  }
  ciz();
}
