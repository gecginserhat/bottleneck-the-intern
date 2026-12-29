// Ölçüm cihazlarının okumaları: titreşim ölçer, ısıl kamera, kumpas, sinyal kaydedici, akım kaydedici.
// Hepsi hattın o günkü ayarından çıkar. Arıza giderilince cihaz da farklı okur. Burada çizim yoktur.
import { Akis, ADIM, OLCEK } from '../akis.js';
import { rastgele } from '../../yerlesim.js';
const yuv = (x, b = 1) => Math.round(x * 10 ** b) / 10 ** b, vir = x => String(x);

// İzlenecek olay: vaka dosyasındaki "hazirla" bunlardan birini seçer
export const OLAY = { kisa: a => a.is[1].kisa > 0, bidon: a => a.bidonT > 0, renk: a => a.renkT > 0, malzeme: a => a.is[0].malzeme, uc: a => a.is[1].uc > 0, ariza0: a => a.is[0].ariza > 0, ariza1: a => a.is[1].ariza > 0 };

// Motor ile iğ arasındaki dört yatak. "yakin": kapline ne kadar yakın.
export const YATAK = [{ id: 'motorArka', ad: 'motor rear housing', yakin: .3 }, { id: 'motorOn', ad: 'motor front housing', yakin: .9 }, { id: 'igArka', ad: 'spindle rear housing', yakin: 1 }, { id: 'igOn', ad: 'spindle front housing', yakin: .35 }];
export const SPEKTRUM = ['1×', '2×', '3×', 'Bearing'], TITRESIM_SINIR = 4.5, SICAK_SINIR = 60;
const pay = (tohum, i, j) => rastgele(tohum * 131 + i * 17 + j)() - .5;
export function titresim(ayar, i, tohum) { const h = ayar.mil.hiza, y = YATAK[i].yakin; return [1.1 + h * 1.6 * y, .4 + h * 21 * y, .3 + h * 6 * y, .35 + h * 2.6 * y].map((x, j) => yuv(x * (1 + pay(tohum, i, j) * .12))); }
export function sicaklik(ayar, i, tohum) { return Math.round(37 + i % 2 * 2 + ayar.mil.hiza * 98 * YATAK[i].yakin + pay(tohum, i, 9) * 3); }
// Paletlerde bekleyen son 48 jantın göbek deliği sapması (mikron)
export function jantSerisi(ayar, tohum, n = 48) { const k = new Akis(ayar, tohum); while (k.olculer.length < 60 && k.t < 2200) k.adim(ADIM); return k.olculer.slice(-n); }
// Beş dakikalık sinyal kaydı: robotun bir çevrimi baştan sona görünür
export const KAYIT_SN = 300;
export function sinyalKaydi(akis) {
  let i = 0; while (i++ < 90 / ADIM && !(akis.cnc === 'isle')) akis.adim(ADIM); while (i++ < 120 / ADIM && akis.cnc === 'isle') akis.adim(ADIM); const l = [], n = KAYIT_SN / OLCEK / ADIM; for (let j = 0; j < n; j++) { akis.adim(ADIM); l.push(akis.sinyal().map(Number)); } return l;
}
// Akım kaydı: şalter atana kadar sürer, son 15 dakikası gösterilir
export const AKIM_DK = 15, AKIM_ADIM = .2;
export function akimKaydi(akis) {
  const l = []; let b = 0, at = false, i = 0; while (akis.is[0].ariza > 0 && i++ < 400 / ADIM) akis.adim(ADIM); for (i = 0; i < 700 / ADIM && !at; i++) { akis.adim(ADIM); at = akis.is[0].ariza > 0; if ((b += ADIM) >= AKIM_ADIM || at) { b = 0; l.push(at ? [...akis.tepe] : [...akis.el.A]); } }
  if (at) { for (let j = 0; j < 3; j++) l.push([...akis.tepe]); for (let j = 0; j < 14; j++) l.push([0, 0, 0]); } return { l: l.slice(-AKIM_DK * 60 / OLCEK / AKIM_ADIM), at };
}

// Cihazın karşısında gerçekte ne var? Oyuncunun yorumu bununla karşılaştırılır.
export const HAL = {
  titresim: a => a.mil.hiza > .1 ? 'hiza' : 'normal', sicaklik: a => a.mil.hiza > .1 ? 'hiza' : 'normal',
  kumpas: (a, o) => o.some(x => x.sapma > a.takim.tol) ? 'asinma' : 'normal', sinyal: a => a.plc.gecikme > a.plc.titrek * 2.2 ? 'gecikme' : 'normal', akim: a => a.akim.kilit || a.akim.kalkis < 1.6 ? 'normal' : 'cakisma',
};
// okuma: oyuncunun aldığı değerler. Bulgu cümlesindeki sayılar ve okumanın yeterli olup olmadığı buradan çıkar.
export const OZET = {
  titresim: (a, o) => { const e = o.reduce((x, y) => y.v[1] > x.v[1] ? y : x), z = o.reduce((x, y) => y.v[1] < x.v[1] ? y : x); return { tamam: o.length >= 3 && o.some(x => YATAK[x.i].yakin > .8), yer: YATAK[e.i].ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase()), iki: vir(e.v[1]), bir: vir(e.v[0]), rul: vir(e.v[3]), uzak: vir(z.v[1]) }; },
  sicaklik: (a, o) => { const e = o.reduce((x, y) => y.v > x.v ? y : x), z = o.reduce((x, y) => y.v < x.v ? y : x); return { tamam: o.length >= 3 && o.some(x => YATAK[x.i].yakin > .8), yer: YATAK[e.i].ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase()), enc: e.v, uzakYer: YATAK[z.i].ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase()), enaz: z.v }; },
  kumpas: (a, o) => { const d = o.filter(x => x.sapma > a.takim.tol), i = o.filter(x => x.sapma <= a.takim.tol); return { tamam: o.length >= 10 && (!d.length || d.length >= 2 && i.length >= 3), n: o.length, dis: d.length, enaz: Math.min(...o.map(x => x.sapma)), enc: Math.max(...o.map(x => x.sapma)), ilkDis: d.length ? Math.min(...d.map(x => x.n)) : '' }; },
  sinyal: (a, o) => { const s = Math.round(o[0].b - o[0].a), g = a.plc.gecikme * OLCEK; return { tamam: Math.abs(s - g) <= Math.max(5, g * .12), sn: s }; },
  akim: (a, o) => { const x = o[0].A.map(Math.round), t = x[0] + x[1] + x[2]; return { tamam: a.akim.kilit || a.akim.kalkis < 1.6 || t > Math.min(a.akim.sinir, a.akim.ana), top: t, ocak: x[0], komp: x[1], pres: x[2], sinir: a.akim.sinir }; },
};
