// Hacimli ışık: havadaki tozda görünen güneş ve ocak ışığı. Güneşin gölge haritası boyunca ışın adımlanır, yarı çözünürlükte.
import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
export class Hacim {
  constructor(kam, gunes, kutu, KABA) {
    this.kam = kam; this.gunes = gunes; this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false });
    this.u = { tD: { value: null }, gK: { value: null }, gM: { value: new T.Matrix4() }, I: { value: new T.Matrix4() }, W: { value: new T.Matrix4() }, A: { value: kutu.min }, B: { value: kutu.max }, L: { value: new T.Vector3() }, gR: { value: new T.Color() }, ates: { value: new T.Vector4(-8.6, 2.3, -5, 1) }, gt: { value: new T.Color() }, z: { value: 0 }, dT: { value: KABA } };
    this.q = new FullScreenQuad(new T.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D tD,dT;uniform highp sampler2DShadow gK;uniform mat4 gM,I,W;uniform vec3 A,B,L,gR,gt;uniform vec4 ates;uniform float z;
      void main(){vec4 p=I*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);p.xyz/=p.w;vec3 o=W[3].xyz,s=(W*vec4(p.xyz,1.)).xyz,d=s-o;float uz=length(d);d/=uz;
      vec3 a=(A-o)/d,b=(B-o)/d,mi=min(a,b),ma=max(a,b);float t0=max(0.,max(mi.x,max(mi.y,mi.z))),t1=min(uz,min(ma.x,min(ma.y,ma.z)));vec3 c=vec3(0.);
      if(t1>t0){vec2 h=mod(floor(gl_FragCoord.xy),4.);float j=fract((h.x*5.+h.y*4.*2.75+mod(h.x*h.y,3.)*3.)/16.+.03),n=(t1-t0)/18.,f=dot(d,L),faz=.35+.9*pow(max(0.,.5+.5*f),4.),t=0.;
        for(int i=0;i<18;i++){vec3 q=o+d*(t0+(float(i)+j)*n);vec4 g=gM*vec4(q,1.);float v=texture(gK,g.xyz/g.w);float y=texture2D(dT,q.xz*.045+vec2(z*.004,-z*.003)+q.y*.03).a;t+=v*(.35+1.3*y)*exp(-q.y*.12);}
        c+=gR*t*n*faz*.034;
        vec3 k=ates.xyz-o;float w=dot(k,d),e=sqrt(max(.02,dot(k,k)-w*w));c+=gt*ates.w*(atan((t1-w)/e)-atan((t0-w)/e))/e*.02;}
      gl_FragColor=vec4(c,1.);}` }));
  }
  boyut(w, h) { this.rt.setSize(Math.max(2, w / 2 | 0), Math.max(2, h / 2 | 0)); }
  ciz(c, derin, z) {
    const s = this.gunes.shadow, u = this.u; if (!s.map) return; u.tD.value = derin; u.gK.value = s.map.depthTexture; u.gM.value.copy(s.matrix); u.I.value.copy(this.kam.projectionMatrixInverse); u.W.value.copy(this.kam.matrixWorld); u.L.value.copy(this.gunes.position).sub(this.gunes.target.position).normalize(); u.z.value = z;
    const e = c.getRenderTarget(); c.setRenderTarget(this.rt); this.q.render(c); c.setRenderTarget(e);
  }
}
