// Koddaki insan diline ait parçaları bulur. parcalar(kaynak) -> [{b,s,ham,ifade:[..]}]
import * as acorn from 'acorn';import * as walk from 'acorn-walk';import fs from 'fs';
const TR=/[ğüşıöçİĞÜŞÖÇâ]/,insan=t=>{const x=t.replace(/\{\d+\}/g,' ').replace(/&[a-z]+;/g,' ').trim();if(!/[A-Za-zğüşıöçİĞÜŞÖÇâ]{2}/.test(x))return false;return true};
export const degil=x=>/^[a-z0-9_.#\-\/:$[\]=*>~,+()"'% ]*$/i.test(x)&&!TR.test(x);
export function parcalar(k){let tirnak='';const ag=acorn.parse(k,{ecmaVersion:'latest',sourceType:'module'}),L=[];
 const ekle=(b,s,ifade,tur)=>{let ham=k.slice(b,s),gor='',i=b;ifade.forEach(([x,y],n)=>{gor+=k.slice(i,x)+`{${n+1}}`;i=y});gor+=k.slice(i,s);if(!insan(gor))return;const on=gor.match(/^\s*/)[0].length,ar=gor.match(/\s*$/)[0].length;L.push({b,s,gor,ifade:ifade.map(([x,y])=>[x,y]),tur,q:tirnak})};
 walk.full(ag,n=>{
  if(n.type==='Literal'&&typeof n.value==='string')ic(n.start+1,n.end-1,[],'dize');
  if(n.type==='TemplateLiteral')ic(n.start+1,n.end-1,n.expressions.map(e=>{let a=e.start,z=e.end;while(k.slice(a-2,a)!=='${')a--;while(k[z]!=='}')z++;return[a-2,z+1]}),'sablon');});
 function ic(b,s,ifade,tur){tirnak=k[b-1]; // etiketlere böl
  let i=b,bas=b,etiket=false;const ara=(x,y)=>ifade.filter(([p,q])=>p>=x&&q<=y);
  while(i<s){const e=ifade.find(([p])=>p===i);if(e){i=e[1];continue}
   if(!etiket&&k[i]==='<'&&/[a-z\/!]/i.test(k[i+1])){ekle(bas,i,ara(bas,i),tur);etiket=true;bas=i;i++;continue}
   if(etiket&&k[i]==='>'){nitelik(bas,i,ara(bas,i),tur);etiket=false;i++;bas=i;continue}i++}
  if(etiket)nitelik(bas,s,ara(bas,s),tur);else ekle(bas,s,ara(bas,s),tur)}
 function nitelik(b,s,ifade,tur){const re=/(aria-label|placeholder|title|alt|data-ad)="/g;re.lastIndex=0;const t=k.slice(b,s);let m;while((m=re.exec(t))){const x=b+m.index+m[0].length;let i=x;while(i<s&&k[i]!=='"'){const e=ifade.find(([p])=>p===i);i=e?e[1]:i+1}ekle(x,i,ifade.filter(([p,q])=>p>=x&&q<=i),tur)}}
 return L.sort((a,b)=>a.b-b.b||b.s-a.s)}
if(process.argv[2]){const kok=new URL('../../',import.meta.url).pathname;for(const f of process.argv.slice(2)){const k=fs.readFileSync(kok+f,'utf8'),g=new Set();console.log('## '+f);for(const p of parcalar(k)){if(g.has(p.gor))continue;g.add(p.gor);if(degil(p.gor.trim())&&!/^[A-Z]/.test(p.gor.trim())&&!(p.tur==='sablon'&&/[a-z]{3,} [a-z]{3,}/.test(p.gor)&&!/[=#]/.test(p.gor)))continue;console.log(p.gor.replace(/\n/g,'\\n')+(p.ifade.length?'   «'+p.ifade.map(([x,y])=>k.slice(x+2,y-1).slice(0,70)).join(' | ')+'»':''))}}}
