// @ts-nocheck
// Motor 3D próprio em WebGL (sem bibliotecas): boca com arcada superior, mandíbula,
// gengiva, língua e dentes com as marcações do odontograma.
import { GEO, UP, LO } from './dentes'

export const CAMS: Record<string, [number, number, number, number, number]> = {
  frente: [0, .1, 20, 0, 1], lado: [-1.25, .08, 18, 0, 1], oclusal: [0, 1.12, 26, 1, 1.2], cima: [0, -1.12, 26, 2, 1.2],
}

export interface Boca3DApi {
  ok: boolean
  dados(te: Record<string, unknown>, chave: string): void
  selecionar(n: number): void
  camera(nome: string): void
  abrir(graus: number): void
  zoom(fator: number): void
  destruir(): void
}

export function criarBoca3D(cv3: HTMLCanvasElement, opts: { onPick(n: number): void; dica(n: number): string; tip(): HTMLElement | null }): Boca3DApi {
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const hasBr = t => t && t.br && t.s !== 'extraido'
let sel = 0
/* ---------- boca 3D (WebGL próprio, sem biblioteca) ---------- */
const V3={yaw:-.42,pitch:.14,zoom:1,open:20,hide:0};
const CAMS_={frente:[0,.1,20,0,1],lado:[-1.25,.08,18,0,1],oclusal:[0,1.12,26,1,1.2],cima:[0,-1.12,26,2,1.2]};
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const nrm=a=>{const l=Math.hypot(a[0],a[1],a[2]);return l?[a[0]/l,a[1]/l,a[2]/l]:[0,1,0]};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const C3={tooth:[.97,.95,.89],gum:[.92,.5,.56],gumD:[.62,.24,.32],bone:[.91,.86,.76],gold:[.95,.74,.32],metal:[.74,.78,.82],amal:[.5,.57,.63],carie:[.33,.18,.07],canal:[.75,.1,.2],coral:[1,.33,.27],tongue:[.86,.43,.47],sel:[.05,.5,.68]};
const MT={enamel:[.6,70],gum:[.35,30],bone:[.06,8],metal:[1.1,110],gold:[1,80],amal:[.9,90],tongue:[.3,26]};
function archP(a,b,phi,y){const r=phi*Math.PI/180;return[-a*Math.cos(r),y,b*Math.sin(r)]}
function archT(a,b,phi){const r=phi*Math.PI/180;return nrm([a*Math.sin(r),0,b*Math.cos(r)])}
function archO(a,b,phi){const r=phi*Math.PI/180;return nrm([-Math.cos(r)/a,0,Math.sin(r)/b])}

let B;
function nb(){B={p:[],n:[],c:[],m:[],i:[],x:[]}}
function vtx(p,n,c,m,id,g){B.p.push(p[0],p[1],p[2]);B.n.push(n[0],n[1],n[2]);B.c.push(c[0],c[1],c[2]);B.m.push(m[0],m[1]);B.i.push(id,g);return B.p.length/3-1}
function grid(R,Cn,fn,wrap,id,g,ref){
  const base=B.p.length/3,V=[];
  for(let i=0;i<R;i++)for(let j=0;j<Cn;j++)V.push(fn(i,j));
  const N=V.map(()=>[0,0,0]),T=[],J=wrap?Cn:Cn-1;
  for(let i=0;i<R-1;i++)for(let j=0;j<J;j++){const a=i*Cn+j,b=i*Cn+(j+1)%Cn,c=(i+1)*Cn+(j+1)%Cn,d=(i+1)*Cn+j;T.push([a,b,c],[a,c,d])}
  T.forEach(t=>{const f=crs(sub(V[t[1]].p,V[t[0]].p),sub(V[t[2]].p,V[t[0]].p));t.forEach(k=>{N[k]=add(N[k],f)})});
  V.forEach((v,k)=>{let n=nrm(N[k]);const r=typeof ref==='function'?ref(Math.floor(k/Cn)):ref;if(dot(n,sub(v.p,r))<0)n=mul(n,-1);vtx(v.p,n,v.c,v.m,id,g)});
  T.forEach(t=>B.x.push(base+t[0],base+t[1],base+t[2]));
}
function tube(path,rx,ry,sides,col,mat,id,g,closed){
  const L=path.length,base=B.p.length/3,fr=[];
  for(let i=0;i<L;i++){const t=closed?nrm(sub(path[(i+1)%L],path[(i-1+L)%L])):nrm(sub(path[Math.min(i+1,L-1)],path[Math.max(i-1,0)]));
    const up=Math.abs(t[1])>.9?[0,0,1]:[0,1,0],n=nrm(crs(t,up)),b=crs(n,t);fr.push([t,n,b]);
    for(let k=0;k<sides;k++){const a=k/sides*Math.PI*2,c=Math.cos(a),s=Math.sin(a);vtx(add(path[i],add(mul(n,c*rx),mul(b,s*ry))),nrm(add(mul(n,c/rx),mul(b,s/ry))),col,mat,id,g)}}
  const S=closed?L:L-1;
  for(let i=0;i<S;i++)for(let k=0;k<sides;k++){const i2=(i+1)%L,k2=(k+1)%sides,a=base+i*sides+k,b=base+i*sides+k2,c=base+i2*sides+k2,d=base+i2*sides+k;B.x.push(a,b,c,a,c,d)}
  if(!closed)[[0,-1],[L-1,1]].forEach(([i,sg])=>{const[t,n,b]=fr[i],cn=vtx(path[i],mul(t,sg),col,mat,id,g),st=B.p.length/3;
    for(let k=0;k<sides;k++){const a=k/sides*Math.PI*2;vtx(add(path[i],add(mul(n,Math.cos(a)*rx),mul(b,Math.sin(a)*ry))),mul(t,sg),col,mat,id,g)}
    for(let k=0;k<sides;k++)B.x.push(cn,st+k,st+(k+1)%sides)});
}
function ellip(c,r,col,mat,id,g,la,lo){
  la=la||12;lo=lo||20;const base=B.p.length/3;
  for(let i=0;i<=la;i++)for(let j=0;j<=lo;j++){const t=i/la*Math.PI,f=j/lo*Math.PI*2,u=[Math.sin(t)*Math.cos(f),Math.cos(t),Math.sin(t)*Math.sin(f)];
    vtx([c[0]+u[0]*r[0],c[1]+u[1]*r[1],c[2]+u[2]*r[2]],nrm([u[0]/r[0],u[1]/r[1],u[2]/r[2]]),col,mat,id,g)}
  for(let i=0;i<la;i++)for(let j=0;j<lo;j++){const a=base+i*(lo+1)+j,b=a+1,c2=a+lo+2,d=a+lo+1;B.x.push(a,b,c2,a,c2,d)}
}
function box(c,T,O,w,h,d,col,mat,id,g){
  const Y=[0,1,0],ax=[[T,Y,O,w,h,d],[Y,O,T,h,d,w],[O,T,Y,d,w,h]];
  ax.forEach(([A,U,W,la,lu,lw])=>[1,-1].forEach(sg=>{const n=mul(A,sg),ce=add(c,mul(A,sg*la/2)),base=B.p.length/3;
    [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([u,v])=>vtx(add(ce,add(mul(U,u*lu/2),mul(W,v*lw/2))),n,col,mat,id,g));B.x.push(base,base+1,base+2,base,base+2,base+3)}));
}
const D3={1:[.34,.2,.46],2:[.28,.18,.42],3:[.3,.27,.5],4:[.3,.32,.4],5:[.3,.32,.4],6:[.44,.42,.37],7:[.42,.4,.35],8:[.38,.38,.33]};
const PROF=[[.8,-.25],[.86,.04],[.94,.24],[1,.44],[.99,.6],[.94,.74],[.86,.85]];
function crownPt(cn,T,O,w,d,ex,s,a){const c=Math.cos(a),q=Math.sin(a);return add(cn,add(mul(T,w/2*s*Math.sign(c)*Math.pow(Math.abs(c),2/ex)),mul(O,d/2*s*Math.sign(q)*Math.pow(Math.abs(q),2/ex))))}
function toothMesh(n,cn,T,O,yg,dir,t,g){
  const k=n%10,[w,d,h]=D3[k].map(v=>v*1.12),s=t.s||'saudavel',ex=k<=3?2.3:2.9,CN=22;
  if(s==='extraido'){ellip([cn[0],yg+dir*.2,cn[2]],[w*.36,.035,d*.36],C3.gumD,MT.gum,n,g,6,14);return}
  const K=k>=6?4:k>=4?2:0,cH=h*(k>=6?.1:k>=4?.12:k===3?.1:.05);
  let base=s==='coroa'?C3.gold:s==='implante'?C3.metal:C3.tooth,mat=s==='coroa'?MT.gold:s==='implante'?MT.metal:MT.enamel;
  if(t.sens)base=mix(base,C3.coral,.22);
  const rings=PROF.map(([sc,e])=>({sc,e,o:0}));for(let q=1;q<=6;q++)rings.push({sc:.86*(1-q/6),e:.85,o:q/6});
  const axisY=yg+dir*h*.45;
  grid(rings.length,CN,(i,j)=>{
    const r=rings[i],a=(j/CN)*Math.PI*2,sp=r.sc/.86;let dy=0;
    if(r.o>0){if(K)dy=cH*Math.pow(Math.sin(Math.PI*Math.min(sp,1)),1.2)*(.5+.5*Math.cos(K*a+(K===4?Math.PI/4:0)));else if(k===3)dy=cH*(1-sp)*1.4;else dy=cH*(1-sp*sp)*.6;dy+=r.o*h*.02}
    const pp=crownPt(cn,T,O,w,d,ex,r.sc,a);pp[1]=yg+dir*(r.e*h+dy);
    let c=base,m=mat;
    if(i<2)c=mul(c,.72+.14*i);
    if(r.o>0){if(s==='obturado'&&sp<.66){c=C3.amal;m=MT.amal}
      if(s==='canal'&&sp<.4){c=C3.canal;m=MT.amal}
      if(s==='carie'&&sp>.15&&sp<.8&&Math.abs(Math.atan2(Math.sin(a-.9),Math.cos(a-.9)))<.9){c=C3.carie;m=MT.bone}}
    return{p:pp,c,m};
  },true,n,g,()=>[cn[0],axisY,cn[2]]);
  if(t.sens){const ring=[];for(let j=0;j<24;j++){const p=crownPt(cn,T,O,w,d,ex,.97,j/24*Math.PI*2);p[1]=yg+dir*h*.1;ring.push(p)}tube(ring,.024,.024,8,C3.coral,MT.gum,n,g,true)}
  return {w,d,h};
}
function build3(p){
  nb();const te=(p&&p.te)||{};
  // maxila: osso, palato e gengiva superior
  const mx=[];for(let f=4;f<=176;f+=5)mx.push(archP(2.1,2.62,f,.84));tube(mx,.3,.2,16,C3.bone,MT.bone,0,1);
  grid(9,35,(i,j)=>{const f=8+j/34*164,t=i/8,e=archP(1.78,2.22,f,.6),c=[0,.6,.25],pp=add(mul(e,1-t),mul(c,t));pp[1]=.6+.24*Math.sin(t*Math.PI/2);return{p:pp,c:mix(C3.gum,[1,.8,.8],.12),m:MT.gum}},false,0,1,[0,-1,.3]);
  const gu=[];for(let f=5;f<=175;f+=3)gu.push(archP(2.05,2.55,f,.52));tube(gu,.3,.24,18,C3.gum,MT.gum,0,1);
  // mandíbula: corpo, ramos, côndilos, gengiva inferior e língua
  const mb=[];for(let f=-14;f<=194;f+=5)mb.push(archP(2.02,2.45,f,-.92));tube(mb,.24,.32,16,C3.bone,MT.bone,0,2);
  [[-14,-1],[194,1]].forEach(([f,sg])=>{const a=archP(2.02,2.45,f,-.92),c=[sg*2.2,.72,-1.1],path=[];for(let i=0;i<=10;i++){const t=i/10;path.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t,a[2]+(c[2]-a[2])*t-Math.sin(t*Math.PI)*.2])}
    tube(path,.15,.26,14,C3.bone,MT.bone,0,2);ellip(c,[.2,.17,.28],C3.bone,MT.bone,0,2,10,16)});
  const gl2=[];for(let f=5;f<=175;f+=3)gl2.push(archP(1.95,2.4,f,-.52));tube(gl2,.3,.24,18,C3.gum,MT.gum,0,2);
  ellip([0,-.8,.3],[1,.2,1.2],C3.tongue,MT.tongue,0,2,14,24);
  // dentes, brackets e fio
  [[UP,2.05,2.55,.5,-1,1],[LO,1.95,2.4,-.5,1,2]].forEach(([arr,a,b,yg,dir,g])=>{
    const wire=[];
    arr.forEach((n,i)=>{const phi=14+(i+.5)/16*152,cn=archP(a,b,phi,yg),T=archT(a,b,phi),O=archO(a,b,phi),t=te[n]||{};
      const r=toothMesh(n,cn,T,O,yg,dir,t,g);
      if(r&&hasBr(t)){const bc=add([cn[0],yg+dir*r.h*.56,cn[2]],mul(O,r.d/2*.93+.03));box(bc,T,O,.12,.1,.06,C3.metal,MT.metal,n,g);wire.push(add(bc,mul(O,.035)))}});
    if(wire.length>1)tube(wire,.017,.017,8,C3.metal,MT.metal,0,g);
  });
}
const M4={
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o},
  per(f,as,n,fa){const t=1/Math.tan(f/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0])},
  tr(x,y,z){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1])},
  rx(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])},
  ry(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])}
};
const VS=`attribute vec3 aP,aN,aC;attribute vec2 aM,aI;uniform mat4 uPr,uVw,uJw;varying vec3 vN,vV,vC;varying vec2 vM;varying float vId,vG;
void main(){vec4 p=vec4(aP,1.);vec3 n=aN;if(aI.y>1.5){p=uJw*p;n=(uJw*vec4(n,0.)).xyz;}vec4 q=uVw*p;vV=q.xyz;vN=(uVw*vec4(n,0.)).xyz;vC=aC;vM=aM;vId=aI.x;vG=aI.y;gl_Position=uPr*q;}`;
const FS=`precision mediump float;varying vec3 vN,vV,vC;varying vec2 vM;varying float vId,vG;uniform float uSel,uHov,uHide,uPick;
void main(){if(uHide>.5&&abs(vG-uHide)<.5)discard;
if(uPick>.5){gl_FragColor=vec4(vId/255.,0.,0.,1.);return;}
vec3 N=normalize(vN),V=normalize(-vV);if(dot(N,V)<0.)N=-N;
vec3 c=pow(vC,vec3(2.2));
if(vId>.5&&abs(vId-uSel)<.5)c=mix(c,vec3(.0,.32,.62),.6);else if(vId>.5&&abs(vId-uHov)<.5)c=mix(c,vec3(1.),.18);
vec3 L1=normalize(vec3(-.45,.65,.65)),L2=normalize(vec3(.7,-.1,.45)),L3=normalize(vec3(.1,.5,-1.));
vec3 hemi=mix(vec3(.30,.24,.22),vec3(.55,.6,.68),N.y*.5+.5);
vec3 dif=vec3(1.,.97,.92)*max(dot(N,L1),0.)*.95+vec3(.75,.85,1.)*max(dot(N,L2),0.)*.35;
float sp=pow(max(dot(N,normalize(L1+V)),0.),vM.y)*vM.x+pow(max(dot(N,normalize(L2+V)),0.),vM.y)*vM.x*.3;
float rim=pow(1.-max(dot(N,V),0.),3.)*.35+max(dot(N,L3),0.)*.15;
vec3 col=c*(hemi*.7+dif)+sp*mix(vec3(1.),c*1.6,step(.95,vM.x))+rim*vec3(.85,.9,1.)*c;
col=col/(col+vec3(.85))*1.75;
gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.);}`;
let gl=null,glOK=null,PR=null,LOC={},BUF={},NI=0,IT=0,FB=null,fbW=0,fbH=0,dataKey='',raf3=0,hov=0;
function initGL(){
  gl=cv3.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false})||cv3.getContext('experimental-webgl');
  if(!gl)return false;
  IT=gl.getExtension('OES_element_index_uint')?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  PR=gl.createProgram();gl.attachShader(PR,sh(gl.VERTEX_SHADER,VS));gl.attachShader(PR,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(PR);
  if(!gl.getProgramParameter(PR,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(PR));
  gl.useProgram(PR);
  ['aP','aN','aC','aM','aI'].forEach(a=>LOC[a]=gl.getAttribLocation(PR,a));
  ['uPr','uVw','uJw','uSel','uHov','uHide','uPick'].forEach(u=>LOC[u]=gl.getUniformLocation(PR,u));
  gl.enable(gl.DEPTH_TEST);dataKey='';FB=null;fbW=fbH=0;
  return true;
}
function upload(){
  const set=(k,arr,sz)=>{if(!BUF[k])BUF[k]=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,BUF[k]);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);gl.enableVertexAttribArray(LOC[k]);gl.vertexAttribPointer(LOC[k],sz,gl.FLOAT,false,0,0)};
  set('aP',B.p,3);set('aN',B.n,3);set('aC',B.c,3);set('aM',B.m,2);set('aI',B.i,2);
  if(!BUF.x)BUF.x=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,BUF.x);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,IT===gl.UNSIGNED_INT?new Uint32Array(B.x):new Uint16Array(B.x),gl.STATIC_DRAW);NI=B.x.length;
}
function mats(){
  const W=cv3.clientWidth||1,H=cv3.clientHeight||1,as=W/H,D=Math.max(10.8,12.5/as)/V3.zoom;
  const vw=M4.mul(M4.tr(0,.3,-D),M4.mul(M4.rx(V3.pitch),M4.mul(M4.ry(V3.yaw),M4.tr(0,.1,-.35))));
  const a=V3.open*Math.PI/180,jw=M4.mul(M4.tr(0,.72,-1.1),M4.mul(M4.rx(a),M4.tr(0,-.72,1.1)));
  return{pr:M4.per(30*Math.PI/180,as,.5,40),vw,jw};
}
function pass(pick){
  const m=mats();
  gl.uniformMatrix4fv(LOC.uPr,false,m.pr);gl.uniformMatrix4fv(LOC.uVw,false,m.vw);gl.uniformMatrix4fv(LOC.uJw,false,m.jw);
  gl.uniform1f(LOC.uSel,sel||0);gl.uniform1f(LOC.uHov,pick?0:hov);gl.uniform1f(LOC.uHide,V3.hide);gl.uniform1f(LOC.uPick,pick?1:0);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(NI)gl.drawElements(gl.TRIANGLES,NI,IT,0);
}
function draw3(){
  if(!gl||!cv3.isConnected||gl.isContextLost())return;
  const dpr=Math.min(devicePixelRatio||1,2),W=Math.round(cv3.clientWidth*dpr),H=Math.round(cv3.clientHeight*dpr);if(!W||!H)return;
  if(cv3.width!==W||cv3.height!==H){cv3.width=W;cv3.height=H}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);pass(false);
}
const req3=()=>{if(!raf3)raf3=requestAnimationFrame(()=>{raf3=0;draw3()})};
function pick3(x,y){
  if(!gl)return 0;const W=Math.max(1,Math.round(cv3.clientWidth/2)),H=Math.max(1,Math.round(cv3.clientHeight/2));
  if(!FB||fbW!==W||fbH!==H){
    if(FB){gl.deleteFramebuffer(FB.f);gl.deleteTexture(FB.t);gl.deleteRenderbuffer(FB.d)}
    const f=gl.createFramebuffer(),t=gl.createTexture(),d=gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,W,H);
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);
    FB={f,t,d};fbW=W;fbH=H;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,FB.f);gl.viewport(0,0,W,H);pass(true);
  const px=new Uint8Array(4);gl.readPixels(Math.min(W-1,Math.max(0,Math.floor(x/2))),Math.min(H-1,Math.max(0,H-1-Math.floor(y/2))),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  const n=px[0];return GEO.some(g=>g.n===n)?n:0;
}
function tween(to,ms){
  if(reduce||!ms){Object.assign(V3,to);req3();return}
  const from={...V3},t0=performance.now();
  const step=now=>{const k=Math.min(1,(now-t0)/ms),e=1-Math.pow(1-k,3);for(const key in to){if(key==='hide')continue;V3[key]=from[key]+(to[key]-from[key])*e}draw3();if(k<1)requestAnimationFrame(step)};
  V3.hide=to.hide;requestAnimationFrame(step);
}

const ac = new AbortController(), sig = { signal: ac.signal }
{
  const pts=new Map();let st=null,vel=[0,0],inert=0;
  const xy=e=>{const r=cv3.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  const tipEl=opts.tip;
  cv3.addEventListener('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);cv3.setPointerCapture(e.pointerId);cancelAnimationFrame(inert);
    if(pts.size===1)st={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,m:0};else st=Object.assign(st||{},{m:99,pd:null});
    const t=tipEl();if(t)t.style.display='none'},sig);
  cv3.addEventListener('pointermove',e=>{
    if(pts.has(e.pointerId)){pts.set(e.pointerId,[e.clientX,e.clientY]);
      if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(st.pd)V3.zoom=Math.max(.6,Math.min(2.4,V3.zoom*d/st.pd));st.pd=d;req3();return}
      if(st){const dx=e.clientX-st.lx,dy=e.clientY-st.ly;st.m+=Math.abs(dx)+Math.abs(dy);st.lx=e.clientX;st.ly=e.clientY;vel=[dx,dy];
        V3.yaw+=dx*.009;V3.pitch=Math.max(-1.35,Math.min(1.35,V3.pitch+dy*.009));req3()}return}
    if(e.pointerType!=='mouse')return;
    const[x,y]=xy(e),n=pick3(x,y),t=tipEl();
    if(n!==hov){hov=n;req3()}
    if(t){if(n){t.textContent=opts.dica(n);t.style.display='block';t.style.left=Math.min(x+14,cv3.clientWidth-t.offsetWidth-6)+'px';t.style.top=Math.max(4,y-36)+'px';cv3.style.cursor='pointer'}else{t.style.display='none';cv3.style.cursor=''}}
  },sig);
  const end=e=>{const was=pts.has(e.pointerId);pts.delete(e.pointerId);if(!was||pts.size)return;
    if(st&&st.m<6){const[x,y]=xy(e),n=pick3(x,y);draw3();if(n)opts.onPick(n)}
    else if(st&&!reduce&&Math.abs(vel[0])+Math.abs(vel[1])>2){let[vx,vy]=vel;const go=()=>{vx*=.92;vy*=.92;V3.yaw+=vx*.009;V3.pitch=Math.max(-1.35,Math.min(1.35,V3.pitch+vy*.009));draw3();if(Math.abs(vx)+Math.abs(vy)>.3)inert=requestAnimationFrame(go)};inert=requestAnimationFrame(go)}
    st=null};
  cv3.addEventListener('pointerup',end,sig);cv3.addEventListener('pointercancel',end,sig);
  cv3.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){const t=tipEl();if(t)t.style.display='none';if(hov){hov=0;req3()}}},sig);
  cv3.addEventListener('wheel',e=>{e.preventDefault();V3.zoom=Math.max(.6,Math.min(2.4,V3.zoom*(e.deltaY>0?.92:1.08)));req3()},{passive:false,signal:ac.signal});
  cv3.addEventListener('webglcontextlost',e=>e.preventDefault(),sig);
  cv3.addEventListener('webglcontextrestored',()=>{BUF={};try{glOK=initGL()}catch{glOK=false}dataKey='';req3()},sig);
}
const ro3=new ResizeObserver(req3);ro3.observe(cv3);
try{glOK=initGL()}catch(e){glOK=false;console.error(e)}
let ultimoTe={};
return {
  ok:!!glOK,
  dados(te,chave){ultimoTe=te;if(!glOK)return;if(chave!==dataKey){build3({te:ultimoTe});upload();dataKey=chave}req3()},
  selecionar(n){sel=n||0;req3()},
  camera(nome){const c=CAMS[nome];if(c)tween({yaw:c[0],pitch:c[1],open:c[2],hide:c[3],zoom:c[4]},420)},
  abrir(g){V3.open=g;req3()},
  zoom(f){tween({zoom:Math.max(.6,Math.min(2.4,V3.zoom*f)),hide:V3.hide},200)},
  destruir(){ac.abort();ro3.disconnect();cancelAnimationFrame(raf3);try{gl&&gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}},
}
}
