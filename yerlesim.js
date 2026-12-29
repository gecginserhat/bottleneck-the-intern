// Fabrikanın yerleşimi ve robotların hareket mantığı. Burada çizim yok: test de telefon da aynı dosyayı kullanır.
const PI = Math.PI, H2 = PI / 2;

export class Nokta {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(o) { return this.set(o.x, o.y, o.z); }
  clone() { return new Nokta(this.x, this.y, this.z); }
  toArray() { return [this.x, this.y, this.z]; }
}

// Aynı tohum aynı sayıları verir (mulberry32)
export function rastgele(tohum) {
  let a = tohum >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Konveyör yolu: U biçimi, köşeler yay
export const R = 1.3, A = [-4.4, -3.1], KX = 6.6, KZ = 4.1, SON = -3.2;
export const L1 = KX - R - A[0], Y = R * H2, L2 = KZ - R - (A[1] + R), L3 = KX - R - SON;
export const YOL = L1 + Y + L2 + Y + L3, BANT = .88;
export function yol(s, o) {
  let a = 0; if (s < L1) o.set(A[0] + s, BANT, A[1]);
  else if ((s -= L1) < Y) { a = s / R; o.set(KX - R + Math.sin(a) * R, BANT, A[1] + R - Math.cos(a) * R); }
  else if ((s -= Y) < L2) { a = H2; o.set(KX, BANT, A[1] + R + s); }
  else if ((s -= L2) < Y) { a = H2 + s / R; o.set(KX - R + Math.sin(a) * R, BANT, KZ - R - Math.cos(a) * R); }
  else { s -= Y; a = PI; o.set(KX - R - s, BANT, KZ); }
  return a;
}
export const S = { al2: 1.06, koy2: 2.76, al: 6.05, koy: 7.75, boya0: L1 + Y + .15, boya1: L1 + Y + L2 - .1, kapi: L1 + Y + L2 + Y + KX - R - 2.2 };
export const KALIP = new Nokta(-7.7, 1.12, -3.1), AYNA = new Nokta(4.55, 1.18, -6.55), AYNA2 = new Nokta(-.45, 1.18, -6.45), PALET = new Nokta(-7.45, 0, 3.6);
export const yuva = i => [(i % 2 ? .47 : -.47), .73 + (i >> 2) * .4, (i % 4 > 1 ? .47 : -.47)];
export const ROBOTLAR = [[-5, -4.4, .6], [2.3, -4.75, .1], [-5.2, 2.5, .4]], ROBOT2 = [-2.7, -4.75, .1]; // sonradan eklenebilen ikinci tezgâh hücresi

// Robotun beyni: hedefler sırayla işlenir. Kolun çizimi makineler.js içinde.
export class RobotIsi {
  constructor(x, z, bakis) { this.x = x; this.z = z; this.h = new Nokta(x + Math.sin(bakis) * 1.6, 2.4, z + Math.cos(bakis) * 1.6); this.bekle = this.h.clone(); this.ac = 1; this.is = []; this.tasi = null; this.yon = bakis; }
  git(x, y, z, sure, son, ac) { this.is.push({ x, y, z, sure, son, ac }); return this; }
  adim(dt) {
    const j = this.is[0]; if (!j || (j.bekle && !j.bekle())) return;
    if (j.t === undefined) { j.t = 0; j.y0 = this.h.y; const f = (a, b) => [Math.atan2(a - this.x, b - this.z), Math.hypot(a - this.x, b - this.z)]; [j.a0, j.r0] = f(this.h.x, this.h.z); [j.a1, j.r1] = f(j.x, j.z); if (j.a1 - j.a0 > PI) j.a1 -= 2 * PI; if (j.a0 - j.a1 > PI) j.a1 += 2 * PI; j.ac0 = this.ac; }
    j.t = Math.min(1, j.t + dt / j.sure); const e = j.t * j.t * j.t * (j.t * (j.t * 6 - 15) + 10), a = j.a0 + (j.a1 - j.a0) * e, r = j.r0 + (j.r1 - j.r0) * e;
    this.h.set(this.x + Math.sin(a) * r, j.y0 + (j.y - j.y0) * e, this.z + Math.cos(a) * r); if (j.ac !== undefined) this.ac = j.ac0 + (j.ac - j.ac0) * e; this.yon = a;
    if (this.tasi) { this.tasi.p.set(this.h.x, this.h.y - .6, this.h.z); this.tasi.a = this.yon; }
    if (j.t >= 1) { this.is.shift(); j.son?.(); }
  }
}
