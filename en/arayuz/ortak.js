// Arayüzün ortak parçaları: güvenli metin, simgeler, küçük yardımcılar.
export const $ = i => document.getElementById(i);
export const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const satirla = s => h(s).replace(/\n/g, '<br>');
const YOL = {
  saha: 'M3 20V10l6 4v-4l6 4V5h6v15zM8 17h2M14 17h2', masa: 'M4 5h16v11H4zM2 20h20M9 16v4M15 16v4', defter: 'M6 3h13v18H6zM6 7H4M6 12H4M6 17H4M10 8h5M10 12h5',
  para: 'M3 6h18v12H3zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M6.500 9v0M17.500 15v0', ekip: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.200M18 14.300c2.200.8 3.500 2.900 3.500 5.700', tamam: 'M5 13l4 4L19 7',
  ses: 'M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11', sessiz: 'M4 9v6h4l5 4V5L8 9zM17 10l4 4M21 10l-4 4', menu: 'M4 7h16M4 12h16M4 17h16', geri: 'M15 5l-7 7 7 7', kapat: 'M6 6l12 12M18 6L6 18', ileri: 'M9 5l7 7-7 7', genis: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', asagi: 'M5 9l7 7 7-7', yukari: 'M5 15l7-7 7 7', arti: 'M12 5v14M5 12h14', eksi: 'M5 12h14', sil: 'M7 7l10 10M17 7L7 17' };
export const im = (k, b = 22) => `<svg class="im" width="${b}" height="${b}" viewBox="0 0 24 24" aria-hidden="true"><path d="${YOL[k]}"/></svg>`;
export const KAYNAK = { saha: 'Floor observation', olcum: 'Measurement', kayit: 'Record', insan: 'Conversation', hesap: 'Math' };
export const sec = (id, l, deger, bos, ek = '') => `<select id="${id}" ${ek}>${bos !== undefined ? `<option value="">${h(bos)}</option>` : ''}${l.map(([v, a]) => `<option value="${h(v)}" ${v === deger ? 'selected' : ''}>${h(a)}</option>`).join('')}</select>`;
