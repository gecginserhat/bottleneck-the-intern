// Külçe stoğu: gün gün rafta gerçekten olan ile sistemde yazan. Sipariş kararı sistemdeki sayıya bakılarak verilir.
import { rastgele } from '../../yerlesim.js';
// t: vaka.stok (palet, gunluk, parti, sure, acil, ilk). p: { nokta, cift, sayim, bas }. bas: yeni kuralın başladığı gün.
export function stokAkis(t, eski, yeni, tohum, son) {
  const r = rastgele(tohum * 31 + 7), gun = new Map(); let fiili = t.ilk.fiili, sistem = t.ilk.sistem, yol = null, no = t.ilk.irsaliye;
  for (let g = -12; g <= son; g++) {
    const p = yeni && g >= yeni.bas ? { ...eski, ...yeni } : eski, har = []; let gelen = 0;
    const gir = (n, tur) => { const i = 'DN-' + no++; gelen += n; har.push({ i, n, tur, kim: 'Receiving' }); sistem += n; if (p.cift) { har.push({ i, n, tur, kim: 'E-delivery note' }); sistem += n; } };
    const bas = fiili; if (yeni && g === yeni.bas) { if (p.sayim) sistem = bas; if (sistem <= p.nokta) { yol = null; gir(t.parti, 'Normal'); fiili += gelen; } }
    const sabah = fiili; if (yol === g) { yol = null; gir(t.parti, 'Normal'); } else if (!gelen && sabah < t.gunluk) gir(p.acil ?? t.acil, 'Emergency');
    const gec = gelen && sabah === bas ? gelen : 0, plan = t.gunluk + (r() < .5 ? 0 : 1), har2 = Math.min(plan, sabah + gec); fiili = sabah + gec - har2; sistem -= har2;
    if (sistem <= p.nokta && yol === null) yol = g + t.sure;
    gun.set(g, { bas: sabah, gelen: gec, cikan: har2, fiili, sistem, har, kalan: fiili });
  }
  return gun;
}
export const kulceGun = (t, x) => ({ bas: x.bas * t.palet, gelis: x.gelen ? { dk: t.saat, adet: x.gelen * t.palet } : null });
