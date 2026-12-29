// Arka plan işçisi: vardiya hesabı burada yapılır, ekran akmaya devam eder. Kurallar akis.js içinde, burada yalnız çağrılır.
import { vardiya } from './akis.js';
onmessage = ({ data: [no, ayar, tohum] }) => { let v = null; try { v = vardiya(ayar, tohum); } catch { /* boş dönerse sayfa kendi hesaplar */ } postMessage([no, v]); };
postMessage(['hazir']);
