// Çeviriyle değişmeyen dil kuralları: saat, tarih, sayı biçimi. once: Türkçe kaynakta, sonra: çevrilmiş kopyada
export default {
  ozel: { 'ana.js': { 'Açık': 'Clear' }, 'arayuz/final.js': { 'Genel': 'Overall' } },
  once: {
    'arayuz/masa.js': [["t.deger === 'Dakika' ? 'dakika' :", "t.deger === 'Dakika' ? 'minutes' :"]],
    'oyun/motor.js': [["padStart(2, '0') + '.' + String(t % 60)", "padStart(2, '0') + ':' + String(t % 60)"]],
    'oyun/kayit.js': [["SAATLER[s.saat] + '.' +", "SAATLER[s.saat] + ':' +"], ["SAATLER[k.saat] + '.' + String(k.bas)", "SAATLER[k.saat] + ':' + String(k.bas)"],
      ["const [n, a, h] = g.split(' '); return `${n} ${a.slice(0, 3)} ${h === 'Pazartesi' ? 'Pzt' : h.slice(0, 3)}`;", "const [w, n, m] = g.split(' '); return `${w.slice(0, 3)} ${n} ${m.slice(0, 3)}`;"]],
  },
  sonra: {
    'oyun/fabrika.js': [["replace(/ses geliyor/, 'acil tamir')", "replace(/ is making noise$/, ': emergency repair')"]],
    'arayuz/fabrika.js': [['/dağıldı/', '/broke down/']],
    'arayuz/masa.js': [["{ Siyah: '#23272a', Bronz: '#8a5526', 'Gümüş': '#c4c9cb' }", "{ Black: '#23272a', Bronze: '#8a5526', Silver: '#c4c9cb' }"]],
    'oyun/motor.js': [["{ ...f, 'Gün': x.ad }", "{ ...f, Day: x.ad }"]],
  },
};
