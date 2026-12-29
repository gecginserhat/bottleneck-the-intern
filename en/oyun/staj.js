// Stajın bütünü: final sunumunun kuralları, karne ve sonuç. Ekranı bilmez. Metinler vakalar/final.json içindedir.
import { rastgele } from '../../yerlesim.js';
import { cogul } from './soz.js';
const doldur = (m, o) => cogul(m.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '')), kucuk = s => s.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase()), sinir = (x, a, b) => Math.min(b, Math.max(a, x));
const alan = z => ({ ...z, konu: z.sorun || z.dogruSorun, nedenK: kucuk(z.neden || ''), kokK: kucuk(z.kok), oneriK: z.oneri.length ? kucuk(z.oneri.at(-1)) : '', tlGun: Math.max(0, z.tl).toLocaleString('en-US') });
const guc = k => (k.g ? 4 : 0) + (k.d ? 3 : 0) + (k.kaynak === 'olcum' ? 2 : k.kaynak === 'insan' ? 0 : 1);

// Bitmiş birimlerin özetinden seçilebilecek slaytlar
export function slaytlar(F, oz) {
  const l = [{ id: 'giris', tur: 'giris', sn: F.sure.giris, ad: F.slayt.giris.ad, metin: F.slayt.giris.metin, kam: 0 }];
  for (const z of oz) { const o = alan(z), k = [...z.kanit].sort((a, b) => guc(b) - guc(a))[0]; o.kanit = k?.metin; const ek = tur => l.push({ id: z.id + '.' + tur, birim: z.id, tur, sn: F.sure[tur], ad: `${z.birim}: ${F.slayt[tur].ad}`, metin: doldur(F.slayt[tur].metin, o), kam: z.istasyon + 1 });
    ek('sorun'); if (z.neden) ek('neden'); if (k) ek('kanit'); if (z.oneri.length) ek('sonuc'); if (!z.cozuldu) ek('ders'); }
  for (const e of F.ek || []) l.push({ ...e, tur: 'ek', kam: 0 }); // süre yiyen, soruya cevap vermeyen slaytlar
  const c = oz.filter(z => z.cozuldu); if (c.length) l.push({ id: 'toplam', tur: 'toplam', sn: F.sure.toplam, ad: F.slayt.toplam.ad, metin: doldur(F.slayt.toplam.metin, { sayi: c.length, birimler: c.map(z => z.birim.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())).join(', '), tl: c.reduce((a, z) => a + z.tl, 0).toLocaleString('en-US') }), kam: 0 });
  return l;
}
// Üç dakika dolunca genel müdür araya girer: kalan slaytlar anlatılmamış sayılır
export function anlatilan(F, sec) { let t = 0; const l = []; for (const s of sec) { if (t + s.sn > F.toplamSure) return { l, sure: t, kesildi: true }; t += s.sn; l.push(s); } return { l, sure: t, kesildi: false }; }
const HIK = ['sorun', 'neden', 'kanit', 'sonuc'];
export function kurgu(F, oz, sec) {
  const { l, sure, kesildi } = anlatilan(F, sec), notlar = [], yer = id => l.findIndex(s => s.id === id); let p = 0;
  if (kesildi) { p += 5; notlar.push([0, F.not.kesildi]); } else if (sure >= F.enAz) { p += 25; notlar.push([1, F.not.sure]); } else { p += 10; notlar.push([0, F.not.kisa]); }
  const tam = oz.filter(z => HIK.every((t, i) => { const y = yer(z.id + '.' + t); return y >= 0 && (!i || y > yer(z.id + '.' + HIK[i - 1])); })), yar = oz.filter(z => !tam.includes(z) && l.some(s => s.birim === z.id && s.tur !== 'ders'));
  p += [0, 28, 45][Math.min(2, tam.length)]; if (tam.length) notlar.push([1, doldur(F.not.tam, { birimler: tam.map(z => z.birim.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())).join(', ') })]); if (yar.length) { p -= Math.min(15, yar.length * 5); notlar.push([0, doldur(F.not.yarim, { birimler: yar.map(z => z.birim.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())).join(', ') })]); }
  const bos = oz.filter(z => !z.dogruNeden && yer(z.id + '.neden') >= 0); if (bos.length) { p -= bos.length * 12; notlar.push([0, doldur(F.not.dayanaksiz, { birimler: bos.map(z => z.birim.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())).join(', ') })]); }
  const ek = l.filter(s => s.tur === 'ek'); if (ek.length) { p -= ek.length * 15; notlar.push([0, doldur(F.not.ek, { ad: ek.map(s => s.ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())).join(', ') })]); }
  if (l[0]?.tur === 'giris') p += 10; if (l.some(s => s.tur === 'toplam')) { p += 10; if (l.at(-1).tur === 'toplam') p += 10; } else if (oz.some(z => z.cozuldu)) notlar.push([0, F.not.toplamYok]); if (l.some(s => s.tur === 'ders')) { p += 10; notlar.push([1, F.not.ders]); }
  return { puan: sinir(p, 0, 100), notlar, tam: tam.map(z => z.id), sure, kesildi };
}
// Genel müdürün üç sorusu anlatılanlardan çıkar. Aynı sunum aynı soruları getirir.
export function sorular(F, oz, sec, tohum = 1) {
  const r = rastgele(tohum * 17 + sec.length), kar = l => l.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), { l } = anlatilan(F, sec), an = [...new Set(l.map(s => s.birim).filter(Boolean))].map(id => oz.find(z => z.id === id)), havuz = [...an, ...oz.filter(z => !an.includes(z))], S = [];
  const kart = (z, dogru) => { const iyi = kar(z.kanit.filter(dogru)).sort((a, b) => guc(b) - guc(a)).slice(0, 2), yan = kar([...z.kanit, ...oz.filter(x => x !== z).flatMap(x => x.kanit)].filter(k => !dogru(k) && !iyi.includes(k))).sort((a, b) => (b.id.startsWith(z.id) ? 1 : 0) - (a.id.startsWith(z.id) ? 1 : 0)).slice(0, 4 - iyi.length); return [...kar([...iyi.map(k => ({ ad: k.metin, puan: k.g ? k.kaynak === 'insan' ? 2 : 3 : 1, c: k.g ? k.kaynak === 'insan' ? 'insan' : 'iyi' : 'olcumsuz' })), ...yan.map(k => ({ ad: k.metin, puan: 0, c: 'alakasiz' }))]), { ad: F.yok, puan: iyi.length ? 0 : 2, c: iyi.length ? 'yokAma' : 'durust' }]; };
  const z1 = havuz.find(z => z.neden && z.kanit.length); if (z1) S.push({ soru: doldur(F.soru.emin, alan(z1)), kam: z1.istasyon + 1, secenek: kart(z1, k => z1.dogruNeden && k.d) });
  const z2 = havuz.find(z => z !== z1 && z.dogruNeden && z.kanit.length > 1) || (z1?.dogruNeden ? z1 : null); if (z2) { const say = n => z2.kanit.filter(k => k.g && k.c.includes(n)).length, y = z2.nedenler.filter(([id]) => id !== z2.kokId).sort((a, b) => say(b[0]) - say(a[0]))[0]; S.push({ soru: doldur(F.soru.degil, { ...alan(z2), diger: kucuk(y[1]) }), kam: z2.istasyon + 1, secenek: kart(z2, k => k.c.includes(y[0])) }); }
  const z3 = oz.find(z => !z.cozuldu); if (z3) S.push({ soru: doldur(F.soru.cozulmedi, alan(z3)), kam: z3.istasyon + 1, secenek: kar(F.cozulmediSec.map(x => ({ ...x, ad: doldur(x.ad, alan(z3)) }))) });
  for (const g of F.genel) if (S.length < 3) S.push({ soru: g.soru, kam: 0, secenek: kar(g.secenek) }); return S.slice(0, 3);
}
export const finalPuan = (k, cevap) => { const c = Math.round(cevap.reduce((a, x) => a + x, 0) / (cevap.length * 3) * 100); return { kurgu: k, cevap: c, genel: Math.round(k * .4 + c * .6) }; };
// Karne: oynanmayan birim sıfır sayılır
export function karne(F, birimler, kr, final) {
  const n = birimler.length, ort = birimler.reduce((a, b) => a + (kr[b.id]?.genel || 0), 0) / n, cozulen = birimler.filter(b => kr[b.id]?.cozuldu).length, genel = Math.round(ort * .8 + (final?.genel || 0) * .2);
  const s = genel >= F.esik.teklif[0] && cozulen >= F.esik.teklif[1] ? 'teklif' : genel >= F.esik.referans[0] && cozulen >= F.esik.referans[1] ? 'referans' : 'tekrar'; return { genel, cozulen, birim: Math.round(ort), sonuc: s, mektup: F.sonuc[s] };
}
export const mektupYaz = (m, o) => doldur(m, o);
