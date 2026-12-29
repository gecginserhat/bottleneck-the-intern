// Türkçe kaynaktan İngilizce kopyayı üretir: node uret.mjs  -> en/
import fs from 'fs';import path from 'path';import {parcalar,degil} from './cikar.mjs';
const K=process.env.KAYNAK||new URL('../../',import.meta.url).pathname,C=K+'en/',D=path.dirname(new URL(import.meta.url).pathname)+'/',TR=/[ğüşıöçİĞÜŞÖÇâ]/,ayrinti=!!process.env.DETAY;
const SOZ=JSON.parse(fs.readFileSync(D+'sozluk.json','utf8')),KOD=new Map(),hata=[],kullan=new Set();
for(const f of ['kod1.txt','kod2.txt','kod3.txt'])for(const l of fs.readFileSync(D+f,'utf8').split('\n')){if(!l.trim())continue;const m=l.match(/^(.*?) ⇒ ?(.*)$/);if(!m){hata.push('satır okunamadı: '+l);continue}if(KOD.has(m[1])&&KOD.get(m[1])!==m[2]&&ayrinti)console.log('ikinci çeviri',m[1],KOD.get(m[1]),'→',m[2]);KOD.set(m[1],m[2])}
// Kısa, kod kimliği de olabilen sözcükler yalnız bu dosyalarda metindir
const KISA=JSON.parse(fs.readFileSync(D+'kisa.json','utf8')),YAMA=(await import('./yama.mjs')).default;
const DOSYA=['akis.js','sahne.js','ana.js','isci.js',...['oyun','arayuz'].flatMap(d=>fs.readdirSync(K+d).filter(x=>x.endsWith('.js')).map(x=>d+'/'+x))],EN=new Set(DOSYA);
const ADLAR='wheels|minutes|units|days|mails|times|cycles|questions|rows|findings|problems|pallets|seconds|rejects|orders|batches|changes|stops|trips|amps|inserts|degrees|microns|starts|points|intervals|drums|proposals|sources',COK=new RegExp('\\{(\\d)\\} ((?:[a-z]+ )?)('+ADLAR+')\\b','g'),tek=a=>a==='batches'?'batch':a.slice(0,-1);
const esc=(s,tur,k)=>s.replace(/␣/g,' ');
function jsCevir(f,k){const L=parcalar(k).filter(p=>p.gor.trim()),yer=KISA[f]||[];
 const bul=p=>{const g=p.gor.trim(),basit=/^[a-z0-9_.]+$/.test(g);if(YAMA.ozel?.[f]?.[g]!==undefined)return YAMA.ozel[f][g];if(basit)return yer.includes(g)?KOD.get(g):null;if(KOD.has(g)){kullan.add(g);return KOD.get(g)}const n=g.replace(/\\n/g,'\n');if(SOZ[n]!==undefined)return SOZ[n].replace(/\n/g,'\\n');if(degil(g)&&!/^[A-Z][a-z]/.test(g)&&!(p.tur==='sablon'&&/[a-z]{3,} [a-z]{3,}/.test(g)&&!/[=#]/.test(g)))return null;if(TR.test(g)||/^[A-Z][a-z]/.test(g))hata.push(f+': çevrilmedi: '+g);return null};
 const R=[];for(const p of L){const c=bul(p);if(c===null||c===undefined)continue;R.push({...p,c})}
 function yaz(b,s,haric){let o='',i=b;for(;;){const p=R.filter(p=>p!==haric&&p.b>=i&&p.s<=s&&!(haric&&p.b===haric.b&&p.s===haric.s)).sort((x,y)=>x.b-y.b||y.s-x.s)[0];if(!p)return o+k.slice(i,s);o+=k.slice(i,p.b);let c=p.c,on='',ar='';if(c.startsWith('='))c=c.slice(1);else{on=p.gor.match(/^\s*/)[0];ar=p.gor.match(/\s*$/)[0]}
   c=esc(c);if(p.tur==='dize'){if(p.q==="'")c=c.replace(/(?<!\\)'/g,"\\'")}
   if(p.tur==='sablon')c=c.replace(COK,(m,n,ara,ad)=>{const e=p.ifade[n-1];return e?`{${n}} ${ara||''}\u0003${n}|${tek(ad)}|${ad}\u0004`:m});
   const var_=new Set();c=c.replace(/\{(\d)\}/g,(_,n)=>{var_.add(+n);const e=p.ifade[n-1];if(!e){hata.push(f+': fazla yer tutucu: '+p.gor);return''}return '\u0001'+n+'\u0002'});if(var_.size<p.ifade.length)if(ayrinti)console.log('eksik yer tutucu',f,p.gor,'→',c);
   c=c.replace(/\u0003(\d)\|(\w+)\|(\w+)\u0004/g,(_,n,t,co)=>{const e=p.ifade[n-1];return '${/^\\D?1$/.test('+yaz(e[0]+2,e[1]-1,p)+") ? '"+t+"' : '"+co+"'}"});
   c=c.replace(/\u0001(\d)\u0002/g,(_,n)=>{const e=p.ifade[n-1];return yaz(e[0],e[1],p)});o+=on+c+ar;i=p.s}}
 return yaz(0,k.length)}
const bicim=k=>k.replace(/(\w+)\.charAt\(0\)\.toLocaleLowerCase\('tr'\) \+ \1\.slice\(1\)/g,'kck($1)').replace(/(\w+(?:\.\w+)*)\.charAt\(0\)\.toLocaleLowerCase\('tr'\) \+ \1\.slice\(1\)/g,'kck($1)').replace(/\.toLocaleLowerCase\('tr'\)/g,".replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())").replace(/kck\(([\w.]+)\)/g,'$1.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())').replace(/toLocaleUpperCase\('tr'\)/g,"toLocaleUpperCase('en')").replace(/'tr-TR'/g,"'en-US'").replace(/\.replace\('\.', ','\)/g,'').replace(/\.replace\(',', '\.'\)/g,".replace(/,(?=\\d{3}(\\D|$))/g, '').replace(',', '.')");
fs.rmSync(C,{recursive:true,force:true});
for(const f of DOSYA){let k=fs.readFileSync(K+f,'utf8');for(const [a,b] of YAMA.once?.[f]||[]){if(k.split(a).length!==2)hata.push(f+': yama yeri '+(k.split(a).length-1)+' kez: '+a.slice(0,60));k=k.replace(a,()=>b)}
 k=bicim(jsCevir(f,k.replaceAll("+ '.00'","+ ':00'")));
 k=k.replace(/(from |new URL\()'(\.\.?\/[^']+\.js)'/g,(m,x,y)=>{const h=path.normalize(path.join(path.dirname(f),y));if(EN.has(h))return m;return `${x}'${path.relative(path.dirname('en/'+f),h)}'`});
 if(f==='arayuz/cizim.js')k=k.replace(/>([^<>]*\d),(\d[^<>]*)</g,'>$1.$2<');
 for(const [a,b] of YAMA.sonra?.[f]||[]){if(k.split(a).length!==2)hata.push(f+': son yama yeri '+(k.split(a).length-1)+' kez: '+a.slice(0,60));k=k.replace(a,()=>b)}
 fs.mkdirSync(path.dirname(C+f),{recursive:true});fs.writeFileSync(C+f,k)}
fs.writeFileSync(C+'oyun/soz.js',`// Generated. English plural rules: 1 wheels -> 1 wheel.
export const DIL = 'en', cogul = s => s.replace(/(?<![\\d.,:\\-#])1 ((?:[a-z]+ )?)(${ADLAR})\\b/g, (_, a, b) => '1 ' + a + (b === 'batches' ? 'batch' : b.slice(0, -1)));
`);
// Vakalar
const GOR=/^(\.tablolar\.birim|\.sonYazi\.birim|\.olcut\.ad|\.slayt\.\w+\.ad|\.postalar\.konu)$/,KISASOZ={jant:'wheels',dakika:'minutes',ret:'rejects',palet:'pallets',alarm:'alarms',sorun:'problem',neden:'cause'};
function veri(o,p,f){if(Array.isArray(o))return o.map(x=>veri(x,p,f));if(o&&typeof o==='object'){const y={};for(const [a,b] of Object.entries(o)){let n=a;if(SOZ[a]!==undefined&&!/^[a-z0-9_.]+$/.test(a))n=SOZ[a];else if(TR.test(a))hata.push(f+' anahtar: '+p+'.'+a);y[n]=veri(b,p+'.'+a,f)}return y}
 if(typeof o!=='string'||!o)return o;if(p==='.hesaplar.adim')return o;
 if(!/[A-Za-zğüşıöçİĞÜŞÖÇ]/.test(o))return o.replace(/^(\d\d)\.(\d\d)$/,'$1:$2').replace(/^%(\d+)$/,'$1%').replace(/(\d),(\d)/g,'$1.$2');
 if(/^[a-z][A-Za-z0-9_.]*$/.test(o)){if(GOR.test(p)){if(KISASOZ[o])return KISASOZ[o];if(p!=='.postalar.konu')hata.push(f+' kısa söz: '+p+' '+o)}return o}
 if(SOZ[o]===undefined){hata.push(f+' '+p+': '+o);return o}return YAMA.veri?.[o]??SOZ[o]}
fs.mkdirSync(C+'vakalar');for(const f of fs.readdirSync(K+'vakalar'))fs.writeFileSync(C+'vakalar/'+f,JSON.stringify(veri(JSON.parse(fs.readFileSync(K+'vakalar/'+f,'utf8')),'',f)));
const boş=[...KOD.keys()].filter(k=>!kullan.has(k)&&!/^[a-z0-9_.]+$/.test(k));if(ayrinti)console.log('kullanılmayan:',boş.join(' ¦ '));
console.log(hata.length?hata.join('\n')+'\n'+hata.length+' sorun':'tamam');process.exit(hata.length?1:0);
