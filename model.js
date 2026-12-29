// Blender'da hazırlanmış modeller ve pişirilmiş ışık verisi. Üreten betikler oyunun dışında durur, burada yalnız okunur.
import * as T from 'three';
const ham = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return u; };
// Sıkıştırılmış veriyi aç. Eski tarayıcılarda açıcı ayrıca indirilir.
const ac = async s => { const u = ham(s); if (typeof DecompressionStream === 'function') return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); const { unzlibSync } = await import('https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js'); return unzlibSync(u); };
// Bağlantı bir an koparsa iki kez daha dener
const al = async (ad, kez = 3) => { try { const r = await fetch(new URL(`./model/${ad}.json`, import.meta.url)); if (!r.ok) throw 0; return await r.json(); } catch { if (kez > 1) { await new Promise(r => setTimeout(r, 700)); return al(ad, kez - 1); } throw Error(ad + (document.documentElement.lang === 'en' ? ': 3D model could not be opened' : ' modeli açılamadı')); } };
// Her sütun kendinden öncekinin farkı olarak yazılı: 3 konum (16 bit), 3 yön, 2 öz (8 bit), 3 sıra numarası (16 bit)
async function geo(e, olc) {
  const b = await ac(e.z), k = e.k, u = e.u, p = new Float32Array(k * 3), n = new Int8Array(k * 3), r = new Uint8Array(k * 2), x = new Uint16Array(u * 3); let y = 0;
  const d16 = (m, yaz) => { let t = 0; for (let i = 0; i < m; i++) { const a = b[y + i] | b[y + m + i] << 8; t += a & 1 ? -((a + 1) >> 1) : a >> 1; yaz(i, t & 65535); } y += m * 2; }, d8 = (o, a, q) => { let t = 0; for (let i = 0; i < k; i++) { t = t + b[y + i] & 255; o[i * a + q] = t; } y += k; };
  for (let q = 0; q < 3; q++) d16(k, (i, t) => { p[i * 3 + q] = (t > 32767 ? t - 65536 : t) / 32767 * olc; }); for (let q = 0; q < 3; q++) d8(n, 3, q); for (let q = 0; q < 2; q++) d8(r, 2, q); for (let q = 0; q < 3; q++) d16(u, (i, t) => { x[i * 3 + q] = t; });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3, true)); g.setAttribute('oz', new T.BufferAttribute(r, 2, true)); g.setIndex(new T.BufferAttribute(x, 1)); return g; // oz: parlak yüz, ortam kapanması
}
export const MODEL = {}; // MODEL.robot.don.turuncu -> geometri
export let isikVeri = null;
const ADLAR = ['jant', 'robot', 'pres', 'ocak', 'tezgah', 'forklift', 'kabin', 'insan', 'agac'];
export async function modelYukle(ilerle = () => {}) {
  let n = 0; const bitti = () => ilerle(++n / (ADLAR.length + 1));
  const isik = al('isik').then(async i => { const hac = {}; await Promise.all(Object.entries(i.hac).map(async ([k, e]) => { hac[k] = { olc: e.olc, v: await ac(e.z) }; })); isikVeri = { ...i, hac }; bitti(); }).catch(() => null);
  await Promise.all([isik, ...ADLAR.map(async ad => { const { doku, ...v } = await al(ad), m = MODEL[ad] = {}; if (doku) MODEL[ad + 'Doku'] = doku; await Promise.all(Object.entries(v).map(async ([k, x]) => { const p = await Promise.all(Object.entries(x.mat).map(async ([a, e]) => [a, await geo(e, e.olc || x.olc)])); m[k] = Object.fromEntries(p); })); bitti(); })]);
}
