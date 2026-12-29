// Oyunun kuralları. Ekranı bilmez: bütün durum "d" nesnesindedir, telefona o yazılır.
import { sureler, ayarBirlestir, AD } from '../akis.js';
import { Kayit, suz, grupla, formul } from './kayit.js';
import { HAL, OZET } from './cihaz.js';
import { cogul } from './soz.js';

const GUN_SONU = 540, MOLA = { dk: 180, sure: 60, ad: 'Lunch break' };
export const saatYaz = dk => { const t = 540 + Math.round(dk); return String(t / 60 | 0).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
const doldur = (m, o) => cogul(m.replace(/\{([^}]+)\}/g, (_, k) => o[k] ?? '{' + k + '}'));
const ort = l => l.reduce((a, b) => a + b, 0) / (l.length || 1), sinir = (x, a, b) => Math.min(b, Math.max(a, x));
export const say = x => Math.round(x).toLocaleString('en-US');

const ADET = { alan: 'adet', ad: 'wheels', yon: 1, enUcuk: 1.6, konu: 'Yesterday\'s result: {adet} wheels', gunSonu: 'Yesterday the line closed at {adet} wheels.', esik: [4, 3, 1] };
const DAL_AD = { endustri: 'Industrial engineering intern', makine: 'Mechanical engineering intern', elektrik: 'Electrical and electronics engineering intern' };
export const ADIM_AD = ['Get the job', 'Investigate', 'Propose', 'See the result'];
export class Oyun {
  constructor(vaka, durum) { this.v = vaka; this.ol = { ...ADET, ...vaka.olcut }; this.dinle = () => {}; this.d = durum; this.kayit = new Kayit(vaka, durum.tohum);
    const z = durum.zincir; if (!z.isaret) { z.isaret = {}; z.bakildi = []; for (const k of z.kanit || []) if (z.neden) this.isaretle(k, { [z.neden]: 1 }); for (const n in z.eleme || {}) if (z.eleme[n]) this.isaretle(z.eleme[n], { [n]: -1 }); delete z.kanit; delete z.eleme; } }
  // guven: önceki birimlerde kazanılan güven (kişi -> puan). gecmis: bitirilen birimler (birim -> çözüldü mü).
  static yeni(vaka, { ad, dal = 'endustri', tohum, guven = {}, gecmis = {} }) {
    const o = new Oyun(vaka, { surum: 1, vaka: vaka.id, ad, dal, tohum: tohum ?? vaka.tohum, gun: 1, dk: vaka.ilkDakika, guven: Object.fromEntries(vaka.kisiler.map(k => [k.id, k.id in guven ? Math.round((k.guven + guven[k.id]) / 2) : k.guven])), birimler: gecmis, kanit: [], soruldu: [], posta: [], gelecek: [], gonderilen: {}, taslak: null, zincir: { sorun: '', neden: '', isaret: {}, bakildi: [] }, hesap: [], uygulama: [], biten: [], acik: [], ipucu: [], iletisim: 0, iade: 0, onay: 0, rapor: [], bitti: false, gunce: [] });
    o.postaBak(); return o;
  }
  // --- Zaman ---
  bloklar(g = this.d.gun) { return [MOLA, ...this.v.takvim.filter(t => t.gun === g)].sort((a, b) => a.dk - b.dk); }
  bitis(sure, bas = this.d.dk) { let t = bas, k = sure; for (const b of this.bloklar()) { if (t >= b.dk && t < b.dk + b.sure) t = b.dk + b.sure; else if (t < b.dk && t + k > b.dk) { k -= b.dk - t; t = b.dk + b.sure; } } return t + k; }
  sigar(sure) { return !this.d.bitti && this.bitis(sure) <= GUN_SONU; }
  kalan() { let t = GUN_SONU - this.d.dk; for (const b of this.bloklar()) if (b.dk + b.sure > this.d.dk) t -= b.dk + b.sure - Math.max(b.dk, this.d.dk); return Math.max(0, t); }
  harca(sure, ne) {
    if (!this.sigar(sure)) return false; const e = this.d.dk, y = this.bitis(sure);
    for (const b of this.bloklar()) if (b.dk >= e && b.dk < y) this.dinle('blok', b);
    this.d.dk = y; if (ne) this.d.gunce.push({ gun: this.d.gun, dk: e, ne, sure }); this.oturt(); this.postaBak(); return true;
  }
  oturt() { for (const b of this.bloklar()) if (this.d.dk >= b.dk && this.d.dk < b.dk + b.sure) { this.d.dk = b.dk + b.sure; this.dinle('blok', b); } }

  // --- Hattın o günkü ayarı ---
  // Oyuncunun kendi verdiği değer (sıra ya da sipariş noktası) önerinin etkisine yazılır. Stok kuralı uygulandığı gün başlar.
  etkiler(g = this.d.gun) { return this.d.uygulama.filter(u => u.gun <= g && (!u.son || g <= u.son)).map(u => { const o = this.oneri(u.oneri), e = structuredClone(o.etki); if (o.girdi === 'sira') e.plan = u.girdi; if (o.girdi === 'nokta') e.stok.nokta = +u.girdi; if (o.girdi === 'sayi') { const [a, b] = o.sayi.yol; (e[a] ||= {})[b] = u.girdi * (o.sayi.carpan || 1); } if (e.stok) e.stok.bas = u.gun; return e; }); }
  ayar(g = this.d.gun) { const e = this.etkiler(g); return e.length ? ayarBirlestir(...[this.v.ayar, ...e]) : null; }
  tamAyar(g = this.d.gun) { return this.kayit.gunAyar(g, this.ayar(g)); }
  oneri(id) { return this.v.oneriler.find(o => o.id === id); }
  neden(id) { return this.v.nedenler.find(o => o.id === id); }
  kisi(id) { return this.v.kisiler.find(k => k.id === id) || this.v.digerKisiler.find(k => k.id === id); }
  bazOrt() { return this.kayit.ort(); }
  // Dünkü sonuç ile hedef arasındaki açık, günlük TL olarak
  dunAcik() { const g = this.d.gun > 1 ? this.d.gun - 1 : -1, x = this.deger(g, g > 0 ? this.ayar(g) : this.v.gecmis.at(-1)?.ayar); return { deger: x, tl: Math.max(0, (this.v.hedef - x) * this.ol.yon * this.v.katki) }; }
  deger(gun, ayar) { return this.kayit.deger(this.kayit.kos(gun, ayar)); }

  // --- Kanıt ---
  kanitEkle(k) {
    const i = this.d.kanit.findIndex(x => x.id === k.id), y = { destek: [], curutur: [], guvenilir: true, ...k, gun: this.d.gun, dk: this.d.dk };
    if (i >= 0) this.d.kanit[i] = y; else this.d.kanit.push(y); this.dinle('kanit', y); return y;
  }
  kanit(id) { return this.d.kanit.find(k => k.id === id); }
  // Öneride söylenen: isaret[neden][bulgu] = 1 (destekler) ya da -1 (eler). Oyun işaretin doğru olup olmadığını söylemez.
  isaretle(kanit, isaret) { const z = this.d.zincir; if (!z.bakildi.includes(kanit)) z.bakildi.push(kanit); for (const n in isaret) { const y = z.isaret[n] ||= {}; if (isaret[n]) y[kanit] = isaret[n]; else delete y[kanit]; } }
  isaretler(n, yon) { return Object.entries(this.d.zincir.isaret[n] || {}).filter(([k, y]) => y === yon && this.kanit(k)).map(([k]) => this.kanit(k)); }

  // --- Yol: hangi adımdasın, açık işlerin neler. Yalnız durumu okur, nedeni ele vermez. ---
  sonUygulama() { return this.d.uygulama.at(-1); }
  adim() {
    const d = this.d, z = d.zincir, u = this.sonUygulama(); if (u && u.sonuc !== 'yok') return 4; if (!z.sorun || d.posta.some(p => p.id === 'gorev' && !p.okundu)) return 1;
    const l = d.kanit.filter(k => !k.id.includes('.not.')); return l.length < 4 || new Set(l.map(k => k.kaynak)).size < 2 ? 2 : 3;
  }
  cevapBekle() { return this.d.gelecek.find(p => p.gun === this.d.gun && p.dk > this.d.dk && p.konu.startsWith('Re:')); }
  yeniSoru(id) { return this.sorular(id).filter(s => s.kosul).length; }
  gelis(id) { const l = this.kisi(id).musait.map(x => x[0]).filter(a => a > this.d.dk); return l.length ? Math.min(...l) : null; }
  gundem() {
    const d = this.d, z = d.zincir, a = this.adim(), l = [], ek = (metin, sayfa, arg) => l.push({ metin, sayfa, arg }), u = this.sonUygulama(), ok = d.posta.filter(p => !p.okundu), okunmadi = ok.length, onemli = ok.findLast(p => p.kimden === this.v.yonetici || p.konu.startsWith('Re:')), c = this.cevapBekle();
    if (onemli) ek(`${this.kisi(onemli.kimden).hitap} wrote: ${onemli.konu}`, 'masa', 'm:' + onemli.id); if (c) ek(`${this.kisi(c.kimden).hitap} will reply around ${saatYaz(c.dk)}.`, 'bekle', c.dk);
    if (this.kapatOlur()) ek('You have your result. You can write the closing report and finish the unit.', 'kapanis'); else if (u && !u.sonuc) ek(u.gun > d.gun ? 'Your proposal was approved. It starts tomorrow morning.' : 'Your proposal is being tried today. End the day to see the result.', 'gun');
    if (u?.sonuc === 'yok') ek('Your last proposal didn\'t change the result. Read your findings again.', 'defter'); if (!z.sorun && !onemli) ek('Choose what you are solving this week.', 'defter'); if (d.taslak && a < 4) ek('You have an unfinished proposal. Complete it.', 'oner');
    if (a < 4 && z.sorun && !d.kanit.some(k => k.kaynak === 'saha')) { const i = this.v.ilkIstasyon ?? this.v.gozlem.findIndex(Boolean); ek(`Go to the floor and watch the ${AD[i].replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())} station with your own eyes.`, 'saha', i + 1); }
    if (a < 4) for (const k of this.v.kisiler) { const n = this.yeniSoru(k.id); if (n) ek(`Your findings gave you a new question for ${k.hitap}${this.musait(k.id) ? '' : this.gelis(k.id) ? `, who is back around ${saatYaz(this.gelis(k.id))}` : ', who is out today'}.`, 'kisi', k.id); }
    if (a === 3 && !d.taslak) ek('You have plenty of findings. If you know the cause, write your proposal.', 'oner');
    if (a < 4 && a > 1) { const t = this.v.tablolar.filter(x => !d.acik.includes(x.id) && x.tur !== 'maliyet'); if (t.length) ek(`Records you haven't opened: ${t.slice(0, 2).map(x => x.ad).join(', ')}${t.length > 2 ? ` and ${t.length - 2} more` : ''}.`, 'masa', 'kayit'); }
    if (okunmadi > (onemli ? 1 : 0)) ek(okunmadi === 1 ? 'You have an unread mail.' : `You have ${okunmadi} unread ${/^\D?1$/.test(okunmadi) ? 'mail' : 'mails'}.`, 'masa', 'gelen');
    return l;
  }
  // Verilen saate kadar beklemek: aradaki çalışma dakikası harcanır, o sırada gelen mailler düşer
  bekle(dk, ne) { let s = dk - this.d.dk; for (const b of this.bloklar()) s -= Math.max(0, Math.min(dk, b.dk + b.sure) - Math.max(this.d.dk, b.dk)); return s > 0 ? this.harca(s, ne) : false; }
  gozlemDogrusu(i, pay) { const p = { her: 1, ...pay }; return this.v.gozlem[i].secenek.find(s => (p[s.dogru[0]] || 0) >= s.dogru[1]); } // "her": sahnede her zaman doğru olan
  // pay: izlenen sürede durumların oranı. enAz, enCok: izlenen sürede görülen kuyruk.
  gozlem(i, { sayi = 0, durum }, { pay, enAz = 0, enCok = 0 }) {
    const g = this.v.gozlem[i], s = g.secenek.find(x => x.id === durum); if (!s || !this.harca(this.v.sureler.gozlem, g.ad)) return null;
    const dogru = this.gozlemDogrusu(i, pay) === s && (!g.say || (sayi >= enAz - 1 && sayi <= enCok + 1)), yeter = !(s.enAz > sayi);
    return this.kanitEkle({ id: 'goz.' + i, kaynak: 'saha', istasyon: i, ad: g.ad, metin: doldur(s.not, { sayi }), destek: yeter ? s.destek || [] : [], curutur: yeter ? s.curutur || [] : [], guvenilir: dogru });
  }
  // turlar: saniye listesi; adım adım ölçümde her tur üç sayıdır
  // gecen: ölçümün sürdüğü fabrika dakikası
  olcum(i, mod, turlar, gecen = 0) {
    const m = this.v.olcum[mod]; if (!turlar.length || !this.harca(this.v.sureler.olcum, `${AD[i]}: ${m.ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())}`)) return null;
    const g = sureler(this.tamAyar()), n = turlar.length; let o = { n }, dogru;
    if (mod === 'adim') { const a = [0, 1, 2].map(k => ort(turlar.map(t => t[k]))); a.forEach((x, k) => o['a' + k] = Math.round(x)); dogru = a.every((x, k) => Math.abs(x - g.adim[k]) < Math.max(14, g.adim[k] * .25)); }
    else { const a = ort(turlar); if (gecen) Object.assign(o, { gecen: Math.round(gecen), dk: (a / 60).toFixed(1), gunluk: say(n * a / 60 / gecen * this.v.netDakika / 10) + '0', uyari: gecen < 60 ? ' You watched for less than an hour, so the whole day may differ.' : '' }); o = { dk: (a / 60).toFixed(1).replace('.0', ''), ...o, n, ort: Math.round(a), enaz: Math.round(Math.min(...turlar)), encok: Math.round(Math.max(...turlar)) }; dogru = Math.abs(a - g[mod][i]) <= Math.max(10, g[mod][i] * .13); }
    return this.kanitEkle({ id: `olc.${mod}.${i}`, kaynak: 'olcum', istasyon: i, ad: `${AD[i]} measurement`, metin: doldur(m.not[i], o), destek: m.destek[i], curutur: m.curutur[i], guvenilir: dogru && n >= 3, ayrinti: m.ayrinti, tur: n, deger: o.ort ?? o.a0 + o.a1 + o.a2 });
  }
  // Cihazla ölçüm: okuma oyuncunun aldığı değerler, cevap onları nasıl yorumladığı. Kaynak yine "ölçüm" sayılır.
  cihaz(i, mod, okuma, cevap) {
    const m = this.v.olcum[mod], s = m.secenek.find(x => x.id === cevap), a = this.tamAyar(); if (!s || !okuma.length || !this.harca(m.sure || this.v.sureler.olcum, `${AD[i]}: ${m.ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())}`)) return null;
    const { tamam, ...o } = OZET[m.cihaz](a, okuma), dogru = tamam && HAL[m.cihaz](a, okuma) === cevap;
    return this.kanitEkle({ id: `cih.${mod}.${i}`, kaynak: 'olcum', istasyon: i, ad: m.ad, metin: doldur(s.not, o), destek: s.destek || [], curutur: s.curutur || [], guvenilir: dogru, tur: 5, ayrinti: true });
  }
  // Çetele: oyuncunun işaretleri (true = ret) sahada geçen jantlarla karşılaştırılır. gercek: { ret, sira, renk }
  cetele(i, isaret, gercek, cevap) {
    const m = this.v.olcum.cetele, n = isaret.length, s = m.secenek.find(x => x.id === cevap); if (!s || n < m.enAz || !this.harca(this.v.sureler.olcum, `${AD[i]}: ${m.ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())}`)) return null;
    const hata = isaret.filter((x, k) => x !== !!gercek[k].ret).length, ret = isaret.filter(Boolean).length, ilkS = this.tamAyar().boya.ilk, ilk = isaret.filter((x, k) => x && gercek[k].sira <= ilkS).length;
    return this.kanitEkle({ id: 'cet.' + i, kaynak: 'olcum', istasyon: i, ad: m.ad, metin: doldur(s.not, { n, ret, ilk, ilkS }), destek: s.destek || [], curutur: s.curutur || [], guvenilir: hata <= 1 && !!s.dogru && ret >= 2, tur: n, ayrinti: true });
  }

  // --- İnsanlar ---
  musait(id) { const k = this.kisi(id); return k.musait.some(([a, b]) => this.d.dk >= a && this.d.dk < b); }
  guvenAd(id) { const g = this.d.guven[id]; return g < 35 ? 'distant' : g < 50 ? 'cautious' : g < 65 ? 'open' : 'trusting'; }
  selam(id) { const g = this.d.guven[id]; return this.kisi(id).selam[g < 45 ? 0 : g < 62 ? 1 : 2]; }
  kosul(k) { return !k || ((!k.kanit || k.kanit.some(x => this.kanit(x))) && (!k.soruldu || k.soruldu.every(x => this.d.soruldu.includes(x)))); }
  konus(id) { if (!this.musait(id) || !this.harca(this.v.sureler.konusma, this.kisi(id).hitap + ': conversation')) return null; return { kisi: id, hak: 3 }; }
  sorular(id) { return this.kisi(id).sorular.filter(s => !this.d.soruldu.includes(id + '.' + s.id) && this.kosul(s.kosul) && !(s.kosul?.guven > this.d.guven[id])); }
  sor(gorusme, soru) {
    const { kisi } = gorusme, s = this.sorular(kisi).find(x => x.id === soru); if (!s || gorusme.hak < 1) return null; gorusme.hak--; this.d.soruldu.push(kisi + '.' + soru);
    this.d.guven[kisi] = sinir(this.d.guven[kisi] + s.guven, 0, 100); const k = s.kanit && this.kanitEkle({ kaynak: 'insan', ad: this.kisi(kisi).hitap, ...s.kanit }); return { cevap: s.cevap, guven: s.guven, kanit: k };
  }

  // --- Masa: kayıt ve hesap ---
  tabloAc(id) { if (this.d.acik.includes(id)) return true; if (!this.harca(this.v.sureler.kayit, this.v.tablolar.find(t => t.id === id).ad + ' reviewed')) return false; this.d.acik.push(id); return true; }
  tablo(id) { return this.kayit.tablo(id, this.d.biten); }
  // Görünümü deftere not al. Vaka dosyasındaki bir görünümle eşleşirse kanıt olur, eşleşmezse düz not kalır.
  tabloNot(id, { suzgec = {}, grup = '' } = {}) {
    const t = this.v.tablolar.find(x => x.id === id), tb = this.tablo(id), f = Object.fromEntries(Object.entries(suzgec).filter(([, x]) => x)), sade = Object.fromEntries(Object.entries(f).filter(([k]) => k !== 'Day' && k !== 'Hour'));
    const k = t.kanit.find(x => t.tur === 'belge' || (x.grup === grup && !f['Day'] && !f['Hour'] && JSON.stringify(sade) === JSON.stringify(x.suz)));
    const l = grup ? grupla(tb, suz(tb, f), grup, t.deger) : [], o = { toplam: say(l.reduce((a, x) => a + x.v, 0)), ilk: say(l[0]?.v ?? 0), ilkAd: l[0]?.ad ?? '' }; l.forEach(x => o[x.ad] = say(x.v));
    if (grup) [...l, ...[...new Set(tb.satir.map(r => r[tb.kolon.indexOf(grup)]))].filter(a => !l.some(x => x.ad === a)).map(ad => ({ ad, v: 0 }))].slice(0, 3).forEach((x, i) => { o['sira' + (i + 1)] = x.ad; o['deger' + (i + 1)] = say(x.v); }); const top = l.reduce((a, x) => a + x.v, 0); if (k?.oran) o.oran = say(100 * (l.find(x => x.ad === k.oran)?.v || 0) / (top || 1)); if (k?.saatler) o.saatler = l.slice().sort((a, b) => b.v - a.v).slice(0, k.saatler).map(x => x.ad).sort().join(', ');
    if (k?.saatler && l.length) o.saatPay = say(100 * l.slice().sort((a, b) => b.v - a.v).slice(0, k.saatler).reduce((a, x) => a + x.v, 0) / top); if (grup === 'Day') o.gunOrt = (top / (l.length || 1)).toFixed(1).replace('.0', '');
    if (k?.hedefGun) o.digerOrt = say(ort(this.kayit.gecmis().filter(x => x.ad !== k.hedefGun).map(x => t.deger === 'Shipped' ? x.s.adet : grupla(tb, suz(tb, { ...f, Day: x.ad }), grup, t.deger)[0]?.v || 0)));
    for (const a of ['Breakdown', 'Blocked', 'Starved', 'Tripped', 'Lasted', 'Maintenance', 'Porosity', 'Reject', ...Object.values(t.alarm || {})]) o[a] ??= '0'; const en = l.reduce((a, x) => x.v > (a?.v ?? -1) ? x : a, null); o.enAd = en?.ad; o.enV = say(en?.v ?? 0); if (k?.oran) { const h = grupla(tb, tb.satir, grup, t.deger); o.oranGenel = say(100 * (h.find(x => x.ad === k.oran)?.v || 0) / h.reduce((a, x) => a + x.v, 0)); }
    if (k?.tuketim) { const j = suz(tb, f).reduce((a, x) => a + x[2], 0); o.jant = say(j); o.pay = say(j / (top || 1)); }
    if (k) return this.kanitEkle({ id: k.id, kaynak: 'kayit', ad: t.ad, metin: doldur(k.metin, o), destek: k.destek, curutur: k.curutur });
    if (!l.length) return null; const s = Object.values(f).join(', ');
    return this.kanitEkle({ id: `kay.${id}.not.${grup}.${s}`, kaynak: 'kayit', ad: t.ad, metin: `${t.ad}${s ? ' (' + s + ')' : ''}, by ${grup.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())}: ${l.slice(0, 3).map(x => x.ad + ' ' + say(x.v)).join(', ')}.` });
  }
  // Hesap türleri: üçü her birimde var, diğerlerini vaka dosyası formülüyle ekler
  hesapla(tip, g) {
    const n = x => +String(x).replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.'), oz = this.v.hesaplar?.find(x => x.id === tip); let h;
    if (oz) { const a = {}; for (const [k] of oz.alan) { if (g[k] === undefined || g[k] === '') return null; a[k] = n(g[k]); if (!isFinite(a[k])) return null; } for (const [k, f] of oz.adim) a[k] = formul(f, a); if (Object.values(a).some(x => !isFinite(x) || x < 0)) return null; h = { deger: a[oz.adim.at(-1)[0]], girdi: a, metin: doldur(oz.metin, Object.fromEntries(Object.entries(a).map(([k, x]) => [k, say(x)]))) }; }
    if (tip === 'parca') { const s = n(g.dakika) * 60 / n(g.adet); if (!(s > 0 && isFinite(s))) return null; h = { deger: s, metin: `For ${say(n(g.adet))} ${/^\D?1$/.test(say(n(g.adet))) ? 'wheel' : 'wheels'} a day, each wheel gets ${say(s)} ${/^\D?1$/.test(say(s)) ? 'second' : 'seconds'}.` }; }
    if (tip === 'adet') { const s = n(g.dakika) * 60 / n(g.saniye); if (!(s > 0 && isFinite(s))) return null; h = { deger: s, metin: `If one wheel takes ${say(n(g.saniye))} ${/^\D?1$/.test(say(n(g.saniye))) ? 'second' : 'seconds'}, at most ${say(Math.floor(s))} ${/^\D?1$/.test(say(Math.floor(s))) ? 'wheel' : 'wheels'} come out per day.` }; }
    if (tip === 'kazanc') { const a = n(g.simdi), b = n(g.sonra), k = n(g.katki), m = n(g.maliyet) || 0, O = this.ol, f = (b - a) * O.yon; if (![a, b, k].every(isFinite) || !a || (!b && O.yon > 0) || b < 0 || g.sonra === '' || g.sonra === undefined) return null; const tl = f * k, gun = g.odeme !== 'gun' && m && tl > 0 ? m * 1000 / tl : 0, net = g.odeme === 'gun' ? tl - m * 1000 : tl;
      h = { simdi: a, sonra: b, deger: net, metin: cogul(`${say(b)} ${O.ad} a day instead of ${say(a)}: ${say(Math.abs(b - a))} ${b < a ? 'fewer' : 'more'}, worth ${say(net)} TL a day${g.odeme === 'gun' && m ? ' (after the daily cost)' : ''}.${gun ? ` The spending pays back in ${Math.ceil(gun)} working ${/^\D?1$/.test(Math.ceil(gun)) ? 'day' : 'days'}.` : ''}`) }; }
    return { tip, ...h };
  }
  hesapKaydet(tip, g) { const h = this.hesapla(tip, g); if (!h || !this.harca(this.v.sureler.hesap, 'Math: ' + ({ parca: 'time per wheel', adet: 'daily capacity', kazanc: 'gain and payback' }[tip] || this.v.hesaplar.find(x => x.id === tip).ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase()).replace(/\?$/, '')))) return null; h.id = 'h' + (this.d.hesap.length + 1) + '.' + this.d.gun; h.gun = this.d.gun; this.d.hesap.push(h); this.hesapKanit(h); return h; }
  // Bir hesabın girdileri ölçülen ve kayıtlı gerçekle uyuşuyorsa sonuç bulguya döner
  hesapKanit(h) { const o = this.v.hesaplar?.find(x => x.id === h.tip); if (!o?.kanit) return; const g = sureler(this.tamAyar()), b = this.bazOrt(), ger = x => typeof x === 'number' ? x : x === 'baz' ? b : g[x.split('.')[0]][+x.split('.')[1]]; const tam = Object.entries(o.denetim).every(([k, [x, pay]]) => Math.abs(h.girdi[k] - ger(x)) <= ger(x) * pay); this.kanitEkle({ kaynak: 'hesap', ad: o.ad, ...o.kanit, metin: h.metin, guvenilir: tam }); }

  // --- Posta ---
  postaBak() {
    const d = this.d, yeni = [];
    for (const p of this.v.postalar) if (!d.gonderilen[p.id] && (p.gun < d.gun || (p.gun === d.gun && p.dk <= d.dk))) { d.gonderilen[p.id] = 1; if (p.kosul?.oneriYok && (d.uygulama.length || d.gelecek.length)) continue; if (p.kosul?.birim && d.birimler?.[p.kosul.birim[0]] !== p.kosul.birim[1]) continue; const dun = d.biten.at(-1); yeni.push({ id: p.id, kutu: 'gelen', kimden: p.kimden, konu: p.konu, metin: doldur(p.metin, { ad: d.ad.split(' ')[0], dun: dun ? this.deger(dun.gun, dun.ayar) : '' }), gun: p.gun, dk: p.dk, yanit: p.yanit?.map(y => ({ ad: doldur(y.ad, { ort: say(this.bazOrt()) }) })) }); }
    d.gelecek = d.gelecek.filter(p => { if (p.gun < d.gun || (p.gun === d.gun && p.dk <= d.dk)) { yeni.push(p); return false; } return true; });
    for (const p of yeni.sort((a, b) => a.gun - b.gun || a.dk - b.dk)) { d.posta.push({ okundu: false, ...p }); this.dinle('posta', p); }
  }
  cevapYolla(kimden, konu, metin, gecikme, ek = {}) { const d = this.d; let gun = d.gun, dk = gecikme === 'yarin' ? GUN_SONU + 1 : this.bitis(gecikme); if (dk > GUN_SONU) { gun++; dk = this.v.takvim.find(t => t.gun === gun && t.dk === 0)?.sure || 0; } d.gelecek.push({ id: 'c' + d.gun + '.' + d.dk + '.' + d.gelecek.length + '.' + d.posta.length, kutu: 'gelen', kimden, konu, metin, gun, dk, ...ek }); d.gelecek.sort((a, b) => a.gun - b.gun || a.dk - b.dk); return gun; }
  mailYanitla(id, i) {
    const m = this.d.posta.find(p => p.id === id), y = this.v.postalar.find(p => p.id === id)?.yanit?.[i]; if (!y || m.yanitlandi !== undefined) return false; if (y.sure && !this.harca(y.sure, m.konu)) return false;
    m.yanitlandi = i; this.d.iletisim += y.puan; if (y.kanit) { const o = y.olcu, s = o ? this.kayit.kos(this.d.gun, this.ayar()).istasyon[o.istasyon].sure : {}; this.kanitEkle({ ad: this.kisi(m.kimden).hitap + ': the count you did', ...y.kanit, metin: doldur(y.kanit.metin, { olcu: Math.round((s[o?.durum] || 0) / 8) }) }); }
    this.d.posta.push({ id: 'y' + id, kutu: 'giden', kime: m.kimden, konu: 'Re: ' + m.konu, metin: m.yanit[i].ad, gun: this.d.gun, dk: this.d.dk, okundu: true }); this.cevapYolla(m.kimden, 'Re: ' + m.konu, y.cevap, 30); return true;
  }
  mailMetni(a) {
    const d = this.d, k = this.kisi(a.kime), s = [], n = this.neden(d.zincir.neden), o = this.oneri(a.oneri), h = d.hesap.find(x => x.id === a.rakam), kr = this.v.kararlar.find(x => x.id === a.karar), bul = (a.bulgu || []).map(x => this.kanit(x)).filter(Boolean);
    s.push(k ? `Hello ${k.hitap},` : 'Hello,'); const so = this.v.sorun.find(x => x.id === d.zincir.sorun); if (so || n) s.push([so?.metin, n && `The cause, from what I found: ${n.ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())}.`].filter(Boolean).join(' '));
    if (bul.length) s.push('My findings:\n' + bul.map(x => '- ' + x.metin).join('\n')); if (h) s.push(h.metin); if (o) s.push(`My proposal: ${o.ad}.` + (o.girdi && String(a.girdi ?? '').length ? ' ' + this.girdiMetni(o, a.girdi) : '') + (a.maliyet ? ` It costs ${a.maliyet}k TL${a.odeme === 'gun' ? ' a day' : ''}.` : '')); if (kr) s.push(kr.cumle);
    s.push(`Best regards,\n${d.ad}\n${DAL_AD[d.dal] || 'Engineering intern'}`); return s.join('\n\n');
  }
  girdiMetni(o, g) { return o.girdi === 'sayi' ? doldur(o.sayi.metin, { g: String(g) }) : o.girdi === 'nokta' ? `New reorder point: ${g} ${/^\D?1$/.test(g) ? 'pallet' : 'pallets'}.` : 'The sequence I propose: ' + g.map(i => this.v.siparis[i].no).join(', ') + '.'; }
  // Yöneticinin karar kuralları. Yalnız seçilen alanlara bakar, serbest metni okumaz.
  degerlendir(a) {
    const K = this.v.kurallar, d = this.d, n = d.zincir.neden, o = this.oneri(a.oneri), bul = (a.bulgu || []).map(x => this.kanit(x)).filter(Boolean), h = d.hesap.find(x => x.id === a.rakam), red = (kod, x = {}) => ({ karar: 'red', kod, metin: doldur(K[kod], x) });
    if (a.kime !== this.v.yonetici) return { karar: 'yonlendir', kod: 'yanlisKisi', metin: this.v.yanlisKisi[a.kime] };
    const bozuk = bul.find(k => !k.guvenilir);
    if (!o || a.karar === 'bilgi') { if (!bul.length) return { karar: 'bilgi', kod: 'bilgi', metin: K.bilgi }; if (bozuk) return red('guvenilmez', { kanit: bozuk.metin }); return { karar: 'bilgi', kod: 'bilgiKanitli', metin: K.bilgiKanitli }; }
    if (d.uygulama.some(u => u.oneri === o.id && !u.son && JSON.stringify(u.girdi) === JSON.stringify(o.girdi === 'nokta' || o.girdi === 'sayi' ? +a.girdi : a.girdi?.length ? a.girdi : undefined))) return red('tekrar');
    if (!bul.length) return red('kanitYok'); if (!n) return red('nedenYok');
    if (!o.neden.includes(n)) return red('nedenUymuyor', { neden: this.neden(n).ad, oneri: o.ad });
    const des = bul.filter(k => k.destek.includes(n)); if (!des.length) return red('kanitUymuyor', { neden: this.neden(n).ad });
    const cel = bul.find(k => k.curutur.includes(n)); if (cel) return red('kanitCelisiyor', { kanit: cel.metin });
    if (bozuk) return red('guvenilmez', { kanit: bozuk.metin });
    if (o.girdi) { const g = a.girdi; if (!String(g ?? '').length || (o.girdi !== 'sira' && !(+g > 0))) return red('girdiYok'); if (o.girdi === 'sayi') { if (+g < o.sayi.enAz || +g > o.sayi.enCok) return red('girdiUcuk', { yazilan: g }); if (+g === o.sayi.simdi) return red('girdiAyni'); } if (o.girdi === 'nokta' && +g > this.v.stok.raf - this.v.stok.parti) return red('girdiUcuk', { yazilan: g }); if (o.girdi === 'sira' && g.every((x, i) => x === i)) return red('girdiAyni'); }
    if (a.karar === 'deneme' && !o.denenir) return red('denenmez');
    if (a.karar !== 'deneme') {
      if (des.length < 2) return red('tekKanit'); if (new Set(des.map(k => k.kaynak)).size < 2) return red('tekKaynak');
      if (!h) return red('rakamYok'); if (h.tip !== 'kazanc') return red('rakamYanlisTur'); const b = this.sonOrt();
      const O = this.ol; if (Math.abs(h.simdi - b) > Math.max(b * .08, O.pay || 0)) return red('rakamBaz', { yazilan: say(h.simdi), gercek: say(b) }); if ((h.sonra - h.simdi) * O.yon <= 0) return red('rakamEksi'); if (O.yon > 0 ? h.sonra > b * O.enUcuk : h.sonra < O.enUcuk) return red('rakamUcuk', { yazilan: say(h.sonra) });
    }
    const m = +String(a.maliyet || '').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.'); if (!m) return red('maliyetYok'); if (Math.abs(m - o.maliyet) > o.maliyet * .15 || (a.odeme || 'tek') !== o.odeme) return red('maliyetYanlis', { yazilan: `${m}k${a.odeme === 'gun' ? ' a day' : ''}` });
    const bilgisiz = !(a.bilgi || []).includes(o.ilgili), onay = o.onay; let t = a.karar === 'deneme' ? doldur(K.denemeOnay, { onay }) : onay; if (bilgisiz) t += '\n\n' + doldur(K.bilgisiz, { kisi: this.kisi(o.ilgili).hitap.replace(/ (Hanım|Bey)$/, ' $1') }); else t += '\n\n' + K.onayKapanis;
    return { karar: 'onay', kod: a.karar === 'deneme' ? 'deneme' : 'onay', metin: t, bilgisiz, oneri: o.id };
  }
  sonOrt() { const b = this.d.biten.filter(x => JSON.stringify(x.ayar) === JSON.stringify(this.ayar())); return b.length && this.ayar() ? ort(b.map(x => this.deger(x.gun, x.ayar))) : this.bazOrt(); }
  gonder(a, metin) {
    const d = this.d; if (!a.kime || !a.konu?.trim() || !a.karar) return null; if (!this.harca(this.v.sureler.mail, 'Mail: ' + a.konu)) return null;
    const c = this.degerlendir(a), ilk = this.kisi(a.kime), im = '\n\n' + ilk.ad;
    d.posta.push({ id: 'g' + d.gun + '.' + d.dk + '.' + d.posta.length, kutu: 'giden', kime: a.kime, bilgi: a.bilgi, konu: a.konu, metin, gun: d.gun, dk: d.dk, okundu: true, sonuc: c.kod, neden: d.zincir.neden }); d.taslak = null;
    if (c.karar === 'yonlendir') { d.iade++; this.cevapYolla(a.kime, 'Re: ' + a.konu, c.metin + im, 'yarin'); }
    else {
      const g = this.cevapYolla(this.v.yonetici, 'Re: ' + a.konu, c.metin + im, 30), gec = g > this.v.gunler.length; // son gün mesai bitimine kalan mail okunmaz
      if (gec) { d.gec = true; return { ...c, gec }; }
      if (c.karar === 'bilgi') { if (c.kod === 'bilgiKanitli' && !d.rapor.includes(d.gun)) { d.rapor.push(d.gun); d.guven[this.v.yonetici] = sinir(d.guven[this.v.yonetici] + 5, 0, 100); } }
      else if (c.karar === 'red') { if (a.karar !== 'bilgi') d.iade++; }
      else { d.onay++; if (c.bilgisiz) { const i = this.oneri(c.oneri).ilgili; d.guven[i] = sinir(d.guven[i] - 6, 0, 100); } d.uygulama.push({ oneri: c.oneri, gun: g + 1, ...(this.oneri(c.oneri).girdi ? { girdi: this.oneri(c.oneri).girdi !== 'sira' ? +a.girdi : [...a.girdi] } : {}), ...(a.karar === 'deneme' ? { son: g + 1, deneme: true } : {}) }); }
    }
    return c;
  }
  ipucuIste() { if (!this.harca(this.v.sureler.danisman, 'Question to the mentor engineer')) return null; const i = this.v.ipuclari.findIndex((x, j) => !this.d.ipucu.includes(j) && !x.kosulYok.some(k => this.kanit(k))), j = i < 0 ? this.v.ipuclari.length - 1 : i; if (!this.d.ipucu.includes(j)) this.d.ipucu.push(j); else this.d.ipucu.push(j + '+'); return this.v.ipuclari[j].metin; }

  // --- Gün sonu ---
  sinif(adet, once) { const f = (adet - once) * this.ol.yon; const [t, a, pay] = this.ol.esik; return (adet - this.v.hedef) * this.ol.yon >= -pay && f > t ? 'tuttu' : f >= a ? 'az' : 'yok'; }
  // Sonuç görüldüyse hafta beklenmeden kapatılabilir
  kapatOlur() { const u = this.sonUygulama(); return !this.d.bitti && !!u?.sonuc && u.sonuc !== 'yok'; }
  birimKapat(i) { if (!this.kapatOlur()) return false; const s = this.v.kapanis.secenek[i]; this.d.kapanis = i; this.d.iletisim += s.puan; this.d.bitti = true; this.d.gelecek = []; return true; }
  gunBitir() {
    const d = this.d, s = { adet: this.deger(d.gun, this.ayar()) }; d.biten.push({ gun: d.gun, ayar: this.ayar() });
    const yeni = d.uygulama.filter(u => u.gun === d.gun); let sonuc = null; // etki, aynı günün değişiklik olmadan nasıl geçeceğiyle karşılaştırılır
    if (yeni.length) { const u = yeni.at(-1), o = this.oneri(u.oneri), onceG = d.biten.filter(b => b.gun < u.gun && JSON.stringify(b.ayar) === JSON.stringify(this.ayar(u.gun - 1))), once = this.ayar(u.gun - 1) && onceG.length ? ort(onceG.map(x => this.deger(x.gun, x.ayar))) : this.bazOrt(), c = this.sinif(s.adet, this.deger(d.gun, this.ayar(u.gun - 1))); let m = doldur(o.sonuc[c] || o.sonuc.yok || o.sonuc.az, { adet: s.adet, once: say(once) });
      if (u.deneme) { if (c === 'yok' || (o.odeme === 'gun' && (s.adet - this.deger(d.gun, this.ayar(u.gun - 1))) * this.ol.yon < o.maliyet * 1000 / this.v.katki)) m += '\n\n' + this.v.kurallar.denemeGeri; else { delete u.son; m += '\n\n' + this.v.kurallar.denemeKalici; } }
      if (c === 'yok') d.guven[this.v.yonetici] = sinir(d.guven[this.v.yonetici] - 6, 0, 100); if (c === 'tuttu') d.guven[this.v.yonetici] = sinir(d.guven[this.v.yonetici] + 12, 0, 100); sonuc = { oneri: o.id, sinif: c, adet: s.adet, once, metin: m }; u.sonuc = c;
      if (d.gun < this.v.gunler.length) d.gelecek.push({ id: 's' + d.gun, kutu: 'gelen', kimden: this.v.yonetici, konu: doldur(this.ol.konu, { adet: s.adet }), metin: m + '\n\n' + this.kisi(this.v.yonetici).ad, gun: d.gun + 1, dk: 0 }); }
    if (d.gun >= this.v.gunler.length) { d.bitti = true; d.gelecek = []; return { son: true, adet: s.adet, sonuc }; }
    d.gun++; d.dk = 0; this.oturt(); this.postaBak(); return { son: false, adet: s.adet, sonuc };
  }

  // --- Değerlendirme ---
  gelecekHafta(ayarli) { return ort([1, 2, 3, 4, 5].map(i => this.deger(20 + i, ayarli ? this.ayar(99) : null))); }
  puan() {
    const d = this.d, v = this.v, z = d.zincir, kok = v.kok, kD = d.kanit.filter(k => k.guvenilir && k.destek.includes(kok)), kay = new Set(kD.map(k => k.kaynak)), bagli = this.isaretler(z.neden, 1).filter(k => k.guvenilir && k.destek.includes(z.neden));
    const dogruNeden = z.neden === kok, elenen = v.nedenler.filter(({ id: n }) => n !== kok && n !== z.neden && this.isaretler(n, -1).some(k => k.guvenilir && k.curutur.includes(n))).length, ters = this.tersIsaret().length;
    const teshis = sinir((dogruNeden ? (bagli.length ? 60 : 25) : 0) + (dogruNeden || elenen > 1 ? elenen * 10 : 0) + (z.sorun === v.dogruSorun ? 5 : 0) - d.ipucu.length * 6 - Math.min(10, ters * 2), 0, 100) | 0;
    const tur = kD.some(k => k.tur >= 5), gonKotu = d.posta.filter(p => p.sonuc === 'guvenilmez').length;
    const kanitP = sinir(Math.min(4, kD.length) * 15 + (kay.size > 1 ? 15 : 0) + (kay.size > 2 ? 10 : 0) + (tur ? 10 : 0) + (kD.some(k => k.ayrinti) ? 5 : 0) - gonKotu * 8, 0, 100) | 0;
    const guv = ort(Object.values(d.guven)), basG = ort(v.kisiler.map(k => k.guven)), iletisim = sinir((d.onay ? 40 : 0) + sinir((guv - basG) * 1.6, -15, 25) + sinir(d.iletisim * 4, -10, 20) + d.rapor.length * 5 - d.iade * 5, 0, 100) | 0;
    const once = this.gelecekHafta(false), sonra = this.ayar(99) ? this.gelecekHafta(true) : once, akt = d.uygulama.filter(u => !u.son || u.gun > v.gunler.length), tek = d.uygulama.reduce((a, u) => a + (this.oneri(u.oneri).odeme === 'tek' ? this.oneri(u.oneri).maliyet : 0), 0), gunluk = akt.reduce((a, u) => a + (this.oneri(u.oneri).odeme === 'gun' ? this.oneri(u.oneri).maliyet : 0), 0);
    const artis = (sonra - once) * this.ol.yon, netGun = artis * v.katki / 1000 - gunluk, geri = netGun > 0 ? Math.ceil(tek / netGun) : null, kazanc = netGun <= 0 ? 0 : sinir(sinir(artis / Math.abs(v.hedef - once), 0, 1) * 80 + (geri <= 5 ? 20 : geri <= 15 ? 10 : 0), 0, 100) | 0;
    const cozuldu = dogruNeden && kD.length >= 3 && kay.size >= 2 && (sonra - v.hedef) * this.ol.yon >= 0 && netGun > 0 && d.onay > 0; let genel = Math.round((teshis + kanitP + iletisim + kazanc) / 4); if (!cozuldu) genel = Math.min(genel, 49);
    return { teshis, kanit: kanitP, iletisim, kazanc, genel, cozuldu, not: !cozuldu ? 'Case not solved' : genel >= 85 ? 'Very good' : genel >= 70 ? 'Good' : 'Sufficient', once, sonra, artis, tek, gunluk, netGun, geri, tuttu: (sonra - v.hedef) * this.ol.yon >= 0, dogruNeden, elenen, kaynak: kay.size, saglam: kD.length, ters };
  }
  // Bulgunun söylemediği bir şeyi söylediği sanılan işaretler
  tersIsaret() { return this.v.nedenler.flatMap(n => [...this.isaretler(n.id, 1).filter(k => !k.destek.includes(n.id)).map(k => [k, n, 1]), ...this.isaretler(n.id, -1).filter(k => !k.curutur.includes(n.id)).map(k => [k, n, -1])]); }
  yorum() {
    const d = this.d, p = this.puan(), iyi = [], kacan = [], v = this.v, var_ = (...l) => l.some(k => this.kanit(k)?.guvenilir), kD = d.kanit.filter(k => k.guvenilir && k.destek.includes(v.kok));
    if (p.dogruNeden) iyi.push('You found the right cause: ' + this.neden(v.kok).ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase()) + '.'); else kacan.push(d.zincir.neden ? `You gave the cause as "${this.neden(d.zincir.neden).ad}". The real cause: ${this.neden(v.kok).ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())}.` : 'You didn\'t name a cause. The real cause: ' + this.neden(v.kok).ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase()) + '.');
    if (p.kaynak >= 2) iyi.push(`You confirmed the same result from ${p.kaynak} different ${/^\D?1$/.test(p.kaynak) ? 'source' : 'sources'}.`); else kacan.push('Your findings rest on a single source. The floor, records, measurements and people should confirm each other.');
    if (p.elenen >= 2) iyi.push(`You ruled out ${p.elenen} wrong causes with evidence.`); else kacan.push('You didn\'t rule out the other causes with evidence. Showing what isn\'t the cause matters as much as finding the cause.');
    if (p.ters) { const [k, n, y] = this.tersIsaret()[0]; kacan.push(`You read more into ${p.ters} of your findings than they show. For example, "${k.metin}" on its own ${y > 0 ? 'doesn\'t support' : 'doesn\'t rule out'} the cause "${n.ad}".`); }
    if (d.kapanis !== undefined) (v.kapanis.secenek[d.kapanis].puan > 1 ? iyi : kacan).push(v.kapanis.secenek[d.kapanis].yorum);
    if (!p.tuttu && d.uygulama.some(u => u.sonuc === 'tuttu')) kacan.push(`Your proposal worked on the first day but didn't last. Next week averages ${say(p.sonra)} ${v.sonYazi?.birim || 'wheels'}, the target is ${v.hedef}.`);
    for (const y of v.yorumlar) if (!var_(...y.yoksa)) kacan.push(y.metin);
    const yanlis = d.kanit.filter(k => !k.guvenilir); if (yanlis.length) kacan.push(`Measurements or counts that don't match the floor (${yanlis.length}): ${yanlis.map(k => k.ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())).join(', ')}.`);
    if (d.onay) iyi.push(d.iade ? `You got approval after ${d.iade} returned ${/^\D?1$/.test(d.iade) ? 'mail' : 'mails'}.` : 'Your proposal was approved the first time.'); else if (d.gec) kacan.push('Your last mail went out at the end of the last day, and the day closed before your manager could read it.'); else kacan.push(d.iade ? `None of your proposals was approved, ${d.iade} came back.` : 'You didn\'t send your manager a proposal to approve.');
    for (const u of d.uygulama) if (u.sonuc === 'yok') kacan.push(`"${this.oneri(u.oneri).ad}" was tried but didn't change the result.`);
    const gy = v.guvenYorumu; if (d.guven[gy.kisi] >= gy.esik) iyi.push(gy.metin); if (d.rapor.length >= 2) iyi.push(`You sent an end-of-day note on ${d.rapor.length} ${/^\D?1$/.test(d.rapor.length) ? 'day' : 'days'}.`); const acik = d.posta.filter(x => x.yanit && x.yanitlandi === undefined).length; if (acik) kacan.push(`You left ${acik} coworker ${/^\D?1$/.test(acik) ? 'mail' : 'mails'} unanswered. Even a short "I can't make it" would have been enough.`); if (d.rapor.length < 2) kacan.push('You skipped the end-of-day notes. Your manager wants to hear from you what you did.'); if (d.ipucu.length) kacan.push(`You asked the mentor for help ${d.ipucu.length} ${/^\D?1$/.test(d.ipucu.length) ? 'time' : 'times'}, and each time cost 6 points of your diagnosis score.`);
    return { iyi, kacan, dayanak: kD.map(k => k.metin) };
  }
  // Birim bitince staj defterine ve final sunumuna giden özet
  ozet() {
    const d = this.d, v = this.v, p = this.puan(), m = this.yontem(), kisa = (a, n) => a.length > n ? a.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : a;
    return { id: v.id, birim: v.birim, yonetici: this.kisi(v.yonetici).ad, unvan: this.kisi(v.yonetici).unvan, gunler: v.gunler.map((ad, i) => ({ ad, isler: [...new Set(d.gunce.filter(x => x.gun === i + 1).map(x => kisa(x.ne, 70)))] })).filter(g => g.isler.length),
      sorun: v.sorun.find(x => x.id === d.zincir.sorun)?.metin || '', dogruSorun: v.sorun.find(x => x.id === v.dogruSorun).metin, neden: this.neden(d.zincir.neden)?.ad || '', kok: this.neden(v.kok).ad, kokId: v.kok, dogruNeden: p.dogruNeden, nedenler: v.nedenler.map(n => [n.id, n.ad]),
      kanit: d.kanit.filter(k => !k.id.includes('.not.')).map(k => ({ id: v.id + ':' + k.id, metin: k.metin, kaynak: k.kaynak, g: k.guvenilir, d: k.destek.includes(v.kok), c: k.curutur })), oneri: d.uygulama.map(u => this.oneri(u.oneri).ad), istasyon: this.oneri(this.sonUygulama()?.oneri)?.istasyon ?? 1,
      once: say(p.once), sonra: say(p.sonra), hedef: v.hedef, olcu: this.ol.ad, tl: Math.round(p.netGun), cozuldu: p.cozuldu, genel: p.genel, not: p.not, yontem: { ad: m.ad, f: m.formul[0] }, kacan: this.yorum().kacan[0] || '' };
  }
  yontem() { // formüllerdeki sayılar simülasyondan gelir
    const v = this.v, g = sureler(ayarBirlestir(v.ayar)), c = g.ara[1], b = this.bazOrt(), G = this.kayit.gecmis().map(x => x.s), ko = G.flatMap(x => x.kontrol), re = ko.filter(x => x.ret), ilk = v.ayar.boya?.ilk || 0, ki = G.flatMap(x => x.kisa), yuz = (a, b) => say(100 * a / (b || 1)), ad = ort(G.map(x => x.adet)), kDk = ki.reduce((a, x) => a + x.sn, 0) / 60;
    const o = { takt: say(v.netDakika * 60 / v.hedef), cevrim: say(c), kapasite: say(Math.floor(v.netDakika * 60 / c)), baz: say(b), adet: say(ad), oran: yuz(re.length, ko.length), ilkPay: yuz(re.filter(x => x.sira <= ilk).length, re.length), ilkJant: yuz(ko.filter(x => x.sira <= ilk).length, ko.length), is: say(g.is[1]), renkSayi: say(ort(G.map(x => x.renkDeg.length))), renkDk: say(ort(G.map(x => x.renkDeg.reduce((a, k) => a + k.sure, 0)))), renkSure: say((v.ayar.boya?.renkSure || 0) / 3), etkinlik: yuz(ad * g.is[1] / 60, v.netDakika), kisaGun: say(kDk / G.length), kisaSayi: say(ki.length / G.length), kisaOrt: (kDk / (ki.length || 1)).toFixed(1) };
    const T = v.ayar.takim, E = v.ayar.akim, vr = x => String(Math.round(x * 100) / 100); Object.assign(o, { arizaGun: say(ort(G.map(x => x.ariza.length))), arizaDk: say(ort(G.map(x => x.ariza.reduce((a, k) => a + k.dk, 0)))), retGun: say(ort(G.map(x => x.ret))) });
    if (T?.aralik) { const t = ayarBirlestir(v.ayar).takim; let n = 1; while (t.bas + t.egim * n + t.hiz * n * n + t.gurultu <= t.tol) n++; Object.assign(o, { aralik: t.aralik, omur: n - 1, tol: vr(t.tol / 1000), emniyetli: Math.floor((n - 1) * .85) }); }
    if (v.ayar.mil) Object.assign(o, { hiza: vr(v.ayar.mil.hiza) }); if (v.ayar.plc) Object.assign(o, { gecikme: say(v.ayar.plc.gecikme * 20), titrek: say(v.ayar.plc.titrek * 20), gecikmeGun: say(v.ayar.plc.gecikme * 20 * b / 60) });
    if (E) Object.assign(o, { ocakA: E.ocak, kompA: E.komp, kalkisA: say(E.komp * E.kalkis), presA: E.pres, tepeA: say(E.ocak + E.komp * E.kalkis + E.pres), sinirA: E.sinir, surekliA: E.ocak + E.komp + E.pres });
    if (v.stok) { const s = G.at(-1).stok; Object.assign(o, { stokSaha: s.fiili, stokSistem: s.sistem, stokOran: yuz(s.fiili, s.sistem) }); }
    return { ...v.yontem, formul: v.yontem.formul.map(f => ({ ...f, o: doldur(f.o, o) })) };
  }
}
