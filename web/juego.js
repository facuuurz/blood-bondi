// La página: carga, controles, sonido, frases y boleto. Las reglas están en los archivos .blood; el dibujo, en motor.js.
import { bajar } from './bajar.js';
import { Motor, CALIDADES } from './motor.js';
import { armarGente } from './gente.js';
window.armarGente = armarGente;
const $=i=>document.getElementById(i);
// Orden y tamaño (elementos, palabras por elemento) de los arreglos del mapa al comienzo de `G` en base.blood.
const MAPA=[['nodes',4000,5],['edges',8000,10],['epts',60000,3],['out0',4001,1],['outs',16000,1],['segs',200000,5],['posts',30000,3],['cell0',120001,1],['items',700000,1],['curb0',6001,1],['cpts',120000,3],['slots',12000,4],['lights',4000,2],['route',4000,3],['halts',16,4],['crosses',120,3],['houses',20000,8],['corners',220000,3],['roofs',700000,1],['skins',48,8]];
const OF={};{let p=64;MAPA.forEach(([n,c,w],i)=>{OF[n]={p,w,i,c};p+=c*w});for(const[n,c]of[['hud',256],['inst',1900],['cars',96*32],['parts',160*10],['lamp',4000]]){OF[n]={p};p+=c}OF.v={p}}
// Los cuatro recorridos: en qué mapa están y cuál es adentro de ese mapa.
let RAMALES=[];const MAPAS={};
const FRASES={
  0:['¡Pará, animal, que no llevás vacas!','¡Eh, chofer, más despacio!','¡La puta madre, me partí la rodilla!','¡Se me volcó el mate, boludo!','¿Dónde te dieron el registro, en una rifa?','¡Aflojá, Fangio!','¡Casi me rompo los dientes, pelotudo!','¡Nos vas a matar a todos, salame!','¡Frená como la gente, che!','¡Mi vieja maneja mejor y no tiene auto!'],
  1:['¡La puta que te parió!','¡Pelotudo, mirá lo que me hiciste!','¡La concha de tu madre, recién lo pagué!','¿Qué hacés, boludo? ¿Estás ciego?','¡Andá a manejar un triciclo, forro!','¡Bajate si sos guapo!','¡Me hiciste mierda el auto!','¡Largá el celular, gil!','¡La reputísima madre que te re mil parió!','¡Aprendé a manejar, salame!','¡Animal! ¡Bestia! ¡Colectivero tenías que ser!','¿Y ahora quién me paga esto, pelotudo?'],
  2:['¡Eh, la vereda es para caminar, pelotudo!','¡Casi me pisás, hijo de mil!','¡Estás del tomate, flaco!','¡Fijate por dónde vas, boludo!','¡La concha de la lora, qué susto!','¡Asesino!'],
  3:['¡Parada!','¡En la próxima, chofer!','¡Permiso, permiso, que bajo!','¿Me deja en la esquina, maestro?','¡Atrás, por favor!'],
  4:['¡Gracias, maestro!','¡Gracias, capo!','¡Chau, suerte!','¡Un fenómeno, chofer!','Al fin, la puta madre.'],
  5:['Buenas, ¿va por el centro?','Uno hasta el final, jefe.','¿Me lleva? Me quedé sin carga.','¡Buenas! Un frío bárbaro, ¿no?','Hola, ¿para en la avenida?','¡Corransé al fondo, che!'],
  6:['¡Eh, la parada, pelotudo!','¡Te la pasaste, boludo!','¡Pará que me quedo arriba!','¡Me bajaba ahí, la puta madre!','¡Abrí la puerta, forro!','¡Me dejaste de garpe!'],
  7:['¡Al fondo hay lugar!','Un pasito para atrás, por favor.','¿Alguien le da el asiento a la señora?','Este viene siempre lleno.','¿Subiste el pan? Está carísimo.','Dicen que el domingo llueve.','¿Vio el partido anoche? Un robo.','Poné la radio, chofer.','Perdón, ¿ese codo es suyo?','Avisame cuando lleguemos, que me duermo.'],
  8:['¡Estaba en rojo, animal!','¡Rojo, boludo, rojo!','¡Te comiste el semáforo!','¡Eh, daltónico!'],
  9:['Llego tarde al laburo por tu culpa.','¡Metele, que no llego!','A pie iba más rápido.','Mi jefe no me lo cree más.'],
  10:['¡Dale, que es para hoy!','¡Mové esa heladera!','¡Movete, la concha de la lora!','¡Correte, tortuga!','¿Te dormiste, boludo?'],
  11:['¿A dónde vas, flaco? ¡No es por acá!','¡Te equivocaste de recorrido, maestro!','¿Nos estás secuestrando?','Este no es el ramal, eh.']};
const GRITA=new Set([0,1,2,6,8,10]);
let E,mem,G,F,U,mot,ramal=0,cam=1,jugando=false,son=true,listo=false,pausa=false,acc=0,antes=0,vistos={},kbd={},toque={s:0,g:0,f:0},vp=null,ult={},lento=0,bocina=false,puesto='',rec=null,salto=true;
const cv=$('c');
const vistas=()=>{if(!F||F.buffer!==mem.buffer){F=new Float32Array(mem.buffer,G);U=new Uint32Array(mem.buffer,G)}};
const hud=()=>{vistas();return F.subarray(OF.hud.p,OF.hud.p+256)};

// ── Sonido, todo sintetizado ──
let ac,master,motor,mg,mf,rueda,rg,pique=0;
function audio(){
  if(ac){ac.resume();return}
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A;master=ac.createGain();master.gain.value=son?.8:0;const cp=ac.createDynamicsCompressor();master.connect(cp);cp.connect(ac.destination);
  motor=[ac.createOscillator(),ac.createOscillator()];motor[0].type='sawtooth';motor[1].type='square';mg=ac.createGain();mg.gain.value=0;mf=ac.createBiquadFilter();mf.type='lowpass';mf.frequency.value=220;motor.forEach(o=>{o.connect(mf);o.start()});mf.connect(mg);mg.connect(master);
  const b=ruido(1);rueda=ac.createBufferSource();rueda.buffer=b;rueda.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=420;rg=ac.createGain();rg.gain.value=0;rueda.connect(f);f.connect(rg);rg.connect(master);rueda.start();
  pique=ac.currentTime+.3;
}
function ruido(s){const b=ac.createBuffer(1,ac.sampleRate*s,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
function nota(f,t,d,v,tipo='triangle',f2){const o=ac.createOscillator(),g=ac.createGain();o.type=tipo;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.02)}
function soplo(t,d,v,fr,q=1,tipo='bandpass'){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=soplo.b||=ruido(1.5);f.type=tipo;f.frequency.value=fr;f.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random()*.3);s.stop(t+d)}
const bocinazo=(f,v,d=.35)=>{if(ac){const t=ac.currentTime;nota(f,t,d,v,'sawtooth');nota(f*1.26,t,d,v,'sawtooth')}};
// Una cumbia propia para la radio: güiro, bajo y teclado.
const BAJO=[45,52,57,52,43,50,55,50,41,48,53,48,40,47,52,56],MEL=[69,0,72,76,0,74,72,0,71,0,74,79,0,77,74,0,69,0,72,77,0,76,72,0,71,68,71,76,0,74,71,0];
let paso=0;
function radio(){if(!ac||!jugando)return;const d=.158;if(pique<ac.currentTime-1)pique=ac.currentTime+.05;while(pique<ac.currentTime+.25){const s=paso%64,m=n=>440*2**((n-69)/12);
  soplo(pique,s%4===0?.11:.045,s%4===0?.05:.028,5200,3);if(s%4===2)nota(m(BAJO[(s>>2)%16]),pique,.24,.13);if(s%8===0)nota(105,pique,.16,.16,'sine',48);if(s%8===6)soplo(pique,.08,.05,1700,2);
  if(s%4>1){const r=[57,55,53,52][(s>>4)%4];for(const k of[12,(r===57||r===52)&&r!==52?15:16,19])nota(m(r+k),pique,.09,.018,'square')}
  const n=MEL[(s>>1)%32];if(n&&s%2===0&&(paso>>6)%2)nota(m(n),pique,.2,.035,'square');paso++;pique+=d}}
let voz=null;const elegirVoz=()=>{try{const v=speechSynthesis.getVoices();voz=v.find(x=>/es[-_]AR/i.test(x.lang))||v.find(x=>/es[-_](419|UY|MX|US|CO|CL)/i.test(x.lang))||v.find(x=>/^es/i.test(x.lang))||null}catch{}};
try{elegirVoz();speechSynthesis.onvoiceschanged=elegirVoz}catch{}
function decir(txt,grita){if(!son||!voz)return;try{if(speechSynthesis.speaking){if(!grita)return;speechSynthesis.cancel()}const u=new SpeechSynthesisUtterance(txt.replace(/[¡¿]/g,''));u.voice=voz;u.lang=voz.lang;u.rate=grita?1.22:1.05;u.pitch=.7+Math.random()*.75;u.volume=grita?1:.7;speechSynthesis.speak(u)}catch{}}

// ── Controles ──
const TEC={ArrowUp:'g',w:'g',W:'g',ArrowDown:'f',s:'f',S:'f',' ':'f',ArrowLeft:'l',a:'l',A:'l',ArrowRight:'r',d:'r',D:'r'};
addEventListener('keydown',e=>{if(!jugando){return}const k=TEC[e.key];if(k){kbd[k]=1;e.preventDefault()}if(e.repeat)return;if(e.key==='c'||e.key==='C')cambiarCam();if(e.key==='h'||e.key==='H'){bocina=true;bocinazo(185,.12,.5)}if(e.key==='m'||e.key==='M')sonido()});
addEventListener('keyup',e=>{const k=TEC[e.key];if(k)kbd[k]=0;if(e.key==='h'||e.key==='H')bocina=false});
addEventListener('blur',()=>{kbd={};toque={s:0,g:0,f:0}});
const vol=$('volante');let vid=null,vx=0;
const tactil=()=>document.body.classList.add('touch');
if(matchMedia('(pointer:coarse)').matches)tactil();addEventListener('pointerdown',e=>{if(e.pointerType==='touch')tactil()},true);
vol.addEventListener('pointerdown',e=>{vid=e.pointerId;vx=e.clientX;vol.setPointerCapture(vid);e.preventDefault()});
vol.addEventListener('pointermove',e=>{if(e.pointerId===vid)toque.s=Math.max(-1,Math.min(1,(e.clientX-vx)/62))});
for(const t of['pointerup','pointercancel'])vol.addEventListener(t,e=>{if(e.pointerId===vid){vid=null;toque.s=0}});
for(const[id,k]of[['gas','g'],['freno','f']]){const b=$(id);b.addEventListener('pointerdown',e=>{toque[k]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch{}e.preventDefault()});for(const t of['pointerup','pointercancel'])b.addEventListener(t,()=>{toque[k]=0;b.classList.remove('on')})}
addEventListener('contextmenu',e=>e.preventDefault());
const cambiarCam=()=>{cam=(cam+1)%3;salto=true;avisar(['Cabina','Tercera persona','Desde arriba, sin techo'][cam])};
const sonido=()=>{son=!son;$('tacha').setAttribute('visibility',son?'hidden':'visible');if(master)master.gain.value=son?.8:0;if(!son)try{speechSynthesis.cancel()}catch{}};
$('bCam').onclick=e=>{cambiarCam();e.currentTarget.blur()};$('bSon').onclick=e=>{sonido();e.currentTarget.blur()};$('bBoc').onpointerdown=()=>{bocina=true;bocinazo(185,.12,.5);setTimeout(()=>bocina=false,500)};

// ── Pantalla ──
let avT;function avisar(t,ms=1700){const a=$('aviso');a.textContent=t;a.style.opacity=1;clearTimeout(avT);avT=setTimeout(()=>a.style.opacity=0,ms)}
const globos=[...Array(6)].map(()=>{const d=document.createElement('div');d.hidden=true;$('globos').append(d);return d});
function dibujarGlobos(h,W,Hh){let adentro=0;for(let k=0;k<6;k++){const b=40+k*8,d=globos[k],vida=h[b+3];if(!jugando||vida<=0){d.hidden=true;continue}
  if(vistos[k]!==h[b+7]){vistos[k]=h[b+7];const l=FRASES[h[b+4]]||FRASES[7];let i=h[b+5]%l.length;for(let q=0;q<l.length&&globos.some(g=>g.textContent===l[i]);q++)i=(i+1)%l.length;d.textContent=l[i];d.className=h[b+6]?'adentro':h[b+4]===4||h[b+4]===3?'':'calle';decir(l[i],GRITA.has(h[b+4]));if(h[b+4]===1)navigator.vibrate?.(60)}
  let x,y;if(h[b+6]){x=W/2+(k%2?1:-1)*W*.13;y=Hh*(cam===0?.25:.2)+adentro*46;adentro++}else{const p=[h[b],h[b+2]+.6,h[b+1],1],c=[0,1,3].map(r=>vp[r]*p[0]+vp[4+r]*p[1]+vp[8+r]*p[2]+vp[12+r]);if(c[2]>.5){x=(c[0]/c[2]*.5+.5)*W;y=(.5-c[1]/c[2]*.5)*Hh}else{x=c[0]>0?W*.16:W*.84;y=Hh*.52}}
  d.hidden=false;const w=d.offsetWidth,hh=d.offsetHeight;x=Math.max(w/2+8,Math.min(W-w/2-8,x));y=Math.max(hh+60,Math.min(Hh-90,y));const s=Math.min(1,(2.6-vida)*9)*Math.min(1,vida*6);d.style.transform=`translate(${x-w/2}px,${y-hh-10}px) scale(${s.toFixed(3)})`}}
function mapa(h){const c=$('map'),x=c.getContext('2d'),d=MAPAS[puesto],k=.62;x.save();x.fillStyle=rec.noche?'#24283a':'#e9e4d8';x.fillRect(0,0,224,300);x.translate(112,205);x.rotate(-h[34]-Math.PI/2);x.scale(k,k);x.translate(-h[31],-h[32]);
  x.lineCap='round';x.lineJoin='round';x.strokeStyle=rec.noche?'#4b5170':'#fff';for(const e of d.trazos){if(Math.hypot(e.x-h[31],e.y-h[32])>420+e.r)continue;x.lineWidth=e.w;x.stroke(e.t)}
  x.strokeStyle='#2f9be8';x.lineWidth=9;x.stroke(rec.traza);for(let i=h[9];i<rec.paradas.length;i++){const p=rec.paradas[i];x.fillStyle=i===h[9]?'#cf2233':'#1b3f93';x.beginPath();x.arc(p.x,p.y,i===h[9]?13:9,0,7);x.fill()}x.restore();
  x.fillStyle='#cf2233';x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.roundRect(103,187,18,38,5);x.stroke();x.fill()}
const mmss=s=>{const a=Math.abs(Math.round(s));return(s<0?'-':'')+(a/60|0)+':'+String(a%60).padStart(2,'0')};
let nm=0;
function tablero(h){const P=rec.paradas,k=Math.min(h[9],P.length-1),d=Math.max(0,Math.round(h[10]));$('prox').textContent=P[k].n;$('prox0').textContent=k===P.length-1?'Última parada':'Próxima parada';
  $('dist').textContent=h[33]?(Math.abs(h[5])<.7?'Subiendo y bajando':'Frená acá'):d+' m';$('nPas').textContent=h[2];$('nPut').textContent=h[6];$('iPut').textContent=h[6]===1?'puteada':'puteadas';$('vel').textContent=Math.round(Math.abs(h[5])*3.6);$('reloj').textContent=h[1]>=0?mmss(h[1]):'Tarde '+mmss(-h[1]);$('cReloj').style.color=h[1]<0?'#cf2233':'';$('bronca').lastElementChild.firstElementChild.style.width=h[3]+'%';$('aro').setAttribute('transform',`rotate(${h[37]*130} 50 50)`);if(nm++%3===0)mapa(h)}
function sonar(h){const c=k=>{const a=ult[k]??h[k],r=h[k]!==a;ult[k]=h[k];return r};const cr=c(12),be=c(14),bo=c(15),su=c(16),pu=c(17),mu=c(18),sa=c(19),pa=c(9);
  if(mu&&jugando)avisar('¡Multa! Pasaste en rojo');if(sa&&jugando)avisar('Te salteaste la parada');if(!ac)return;const t=ac.currentTime,v=Math.abs(h[5]),g=(kbd.g||toque.g)?1:0;
  const cambio=v<4?v/4:v<8.5?(v-4)/4.5:(v-8.5)/9,rpm=34+cambio*34+g*7;motor[0].frequency.setTargetAtTime(rpm,t,.07);motor[1].frequency.setTargetAtTime(rpm*.501,t,.07);mf.frequency.setTargetAtTime(150+cambio*190+g*130,t,.08);mg.gain.setTargetAtTime(jugando?.15+g*.07:.03,t,.1);rg.gain.setTargetAtTime(Math.min(v/18,1)*(jugando?.13:.03),t,.1);
  if(!jugando)return;if(cr){const m=Math.min(h[11]/8,1);soplo(t,.35+m*.4,.35+m*.5,700,.6,'lowpass');nota(90,t,.3,.4,'square',34);for(let i=0;i<5;i++)soplo(t+.04+i*.05,.14,.10*m,4200+i*700,5)}
  if(be){nota(1320,t,.5,.12,'sine');nota(1050,t+.16,.6,.12,'sine')}if(bo)bocinazo(330+Math.random()*120,.05,.55);if(su)nota(1760,t,.09,.05,'square');if(pu){soplo(t,.55,.16,2600,.7);nota(150,t+.42,.08,.12,'square',80)}radio()}

// ── Mapas ──
async function traerMapa(n){if(MAPAS[n]?.bin)return MAPAS[n];const[j,b]=await Promise.all([fetch(`datos/${n}.json`).then(r=>r.json()),bajar(`datos/${n}.bin`)]);const luz=await mot.r&&await new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=`datos/${n}_luz.webp`});return MAPAS[n]=Object.assign(j,{bin:b,luz})}
/** Copia el mapa a la memoria de Blood y arma la escena. */
function ponerMapa(n){if(puesto===n)return;const d=MAPAS[n];vistas();const cab=64,I=new Uint32Array(d.bin);U.set(I.subarray(0,cab),0);let p=cab;for(const[k]of MAPA){if(k==='skins')continue;const o=OF[k],c=d.tam[k][0]*o.w;U.set(I.subarray(p,p+c),o.p);p+=c}
  // Tabla de fachadas para que Blood sepa qué textura va en cada pared.
  const S=OF.skins,T0={alta:0,baja:1,medianera:2};mot.fach.forEach((f,i)=>{const q=S.p+i*8;U[q]=T0[f.tipo]??0;U[q+1]=(f.estilos??[]).reduce((a,e)=>a|1<<e,0);F[q+2]=f.ancho_m;F[q+3]=f.alto_m;F[q+4]=f.pisos||1;F[q+5]=f.vanos||4;U[q+6]=f.tenible?1:0});U[32+S.i]=mot.fach.length;
  ponerLuz(d);d.trazos??=trazos(I,d);d.frentes??=frentes(I,d);d.ejes??=ejes(I,d);
  mot.ponerMapa(d,(a,b)=>{const nv=E.build(G,a,b);vistas();const w=OF.v.p,pos=new Float32Array(nv*3),uv=new Float32Array(nv*2),nor=new Int8Array(nv*3),capa=new Float32Array(nv),tinte=new Uint8Array(nv*4),by=new Uint8Array(mem.buffer,G),sb=new Int8Array(mem.buffer,G);for(let i=0;i<nv;i++){const q=w+i*7,z=q*4;pos[i*3]=F[q];pos[i*3+1]=F[q+1];pos[i*3+2]=F[q+2];nor[i*3]=sb[z+12];nor[i*3+1]=sb[z+13];nor[i*3+2]=sb[z+14];capa[i]=by[z+15];tinte.set(by.subarray(z+16,z+20),i*4);uv[i*2]=F[q+5];uv[i*2+1]=F[q+6]}return{n:nv,pos,uv,nor,capa,tinte}});puesto=n}
function trazos(I,d){const N=d.tam,off=k=>{let p=64;for(const[q]of MAPA){if(q===k)return p;p+=N[q][0]*OF[q].w}},f=new Float32Array(d.bin),e=off('edges'),t=off('epts'),l=[];for(let i=0;i<N.edges[0];i++){const q=e+i*10,a=I[q+2],n=I[q+3],P=new Path2D;for(let k=0;k<n;k++)P.lineTo(f[t+(a+k)*3],f[t+(a+k)*3+1]);const m=t+(a+(n>>1))*3;l.push({t:P,w:f[q+5],x:f[m],y:f[m+1],r:f[q+4]})}return l}
const desdeBin=(I,d)=>{const N=d.tam,off=k=>{let p=64;for(const[q]of MAPA){if(q===k)return p;p+=N[q][0]*OF[q].w}};return[off,new Float32Array(d.bin),N]};
/** Lados de edificios que dan a la calle: para colgar carteles. */
function frentes(I,d){const[off,f,N]=desdeBin(I,d),h=off('houses'),c=off('corners'),l=[];for(let i=0;i<N.houses[0];i++){const q=h+i*8,a=I[q],n=I[q+1];for(let k=0;k<n;k++){const u=c+(a+k)*3,v=c+(a+(k+1)%n)*3;if(I[u+2])l.push([f[u],f[u+1],f[v],f[v+1],f[q+2],I[q+3],I[q+4]+k])}}return l}
/** Ejes de las cuadras con su ancho: para tapas, parches y manchas. */
function ejes(I,d){const[off,f,N]=desdeBin(I,d),e=off('edges'),t=off('epts'),l=[];for(let i=0;i<N.edges[0];i++){const q=e+i*10,p=[];for(let k=0;k<I[q+3];k++){const u=t+(I[q+2]+k)*3;p.push(f[u],f[u+1])}l.push({p,w:f[q+5],l:f[q+4]})}return l}
function ponerLuz(d){const T=mot.T,t=new T.Texture(d.luz);t.flipY=false;t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;mot.u.uLuz.value=t;const[a,b,c,e]=d.meta.limites;mot.u.uLuzR.value.set(a,b,d.luz.width*2.5,d.luz.height*2.5)}

async function empezar(modo,r,desde){ramal=r;const R=RAMALES[r];if(!MAPAS[R.mapa]?.bin){$('espera').hidden=false;await traerMapa(R.mapa)}ponerMapa(R.mapa);rec=MAPAS[R.mapa].recorridos[R.i];$('espera').hidden=true;
  if(!rec.traza){rec.traza=new Path2D;for(let i=0;i<rec.p.length;i+=3)rec.traza.lineTo(rec.p[i],rec.p[i+1])}
  vistas();const q=OF.route;F.set(rec.p,q.p);U[32+q.i]=rec.p.length/3;rec.paradas.forEach((p,i)=>F.set([p.s,p.x,p.y,p.a],OF.halts.p+i*4));U[32+OF.halts.i]=rec.paradas.length;rec.cruces.forEach((c,i)=>{const o=OF.crosses.p+i*3;F[o]=c[0];U[o+1]=c[1];U[o+2]=c[2]});U[32+OF.crosses.i]=rec.cruces.length;
  // Onda verde a lo largo del recorrido.
  rec.cruces.forEach(c=>{F[OF.nodes.p+c[1]*5+4]=(((3-c[0]/7.5+(c[2]?15:0))%30)+30)%30});
  E.init(G,(Math.random()*2**31)|0,modo,rec.noche?1:0,desde??Math.max(8,rec.paradas[0].s-42));vistas();mot.ponerRecorrido(rec,rec.noche);mot.cartel('1010  '+rec.paradas.at(-1).n.toUpperCase());
  ult={};vistos={};globos.forEach(g=>g.hidden=true);jugando=modo===1;acc=0;kbd={};toque={s:0,g:0,f:0};salto=true;if(jugando&&cam===1&&!empezar.v){cam=0;empezar.v=1}
  $('hud').hidden=!jugando;$('inicio').hidden=jugando;$('fin').hidden=true;if(jugando){audio();avisar('¡Arrancá! Seguí las flechas celestes',3200)}}
const TIT=(h,ok)=>{if(!ok)return'Te bajaron del bondi entre todos';const m=h[4]*3+h[7]*2+h[19]*4+(h[1]<0?3:0);return m===0?'Chofer de oro':m<6?'Colectivero de ley':m<16?'Zafaste raspando':m<32?'Peligro al volante':'Te retuvieron el registro'};
function terminar(h){jugando=false;const ok=h[0]===2,R=rec,n=h[6],tit=TIT(h,ok);$('fin').hidden=false;$('fRamal').textContent=R.n;$('fPut').textContent=n;$('fFrase').textContent=n===0?'puteadas. Sospechoso.':n===1?'puteada en un solo viaje':'puteadas en un solo viaje';
  $('fPas').textContent=h[8];$('fCho').textContent=h[4];$('fMul').textContent=h[7];$('fSal').textContent=h[19];$('fHor').textContent=!ok?'No llegaste':h[1]>=0?'En hora':'Tarde '+mmss(-h[1]);$('fTit').textContent=tit;
  const txt=`Manejé el bondi "${R.n}" y me comí ${n} puteadas: ${h[8]} pasajeros, ${h[4]} choques, ${h[7]} semáforos en rojo. ${tit}.`;$('aX').href='https://x.com/intent/post?text='+encodeURIComponent(txt+(location.protocol==='https:'&&!/claude/.test(location.host)?'\n'+location.origin+location.pathname:''));$('copiar').onclick=async()=>{try{await navigator.clipboard.writeText(txt);$('copiar').textContent='Copiado'}catch{$('copiar').textContent='No se pudo copiar'}setTimeout(()=>$('copiar').textContent='Copiar resultado',1500)};
  if(ac){mg.gain.setTargetAtTime(.03,ac.currentTime,.2);rg.gain.setTargetAtTime(0,ac.currentTime,.2)}}
$('otra').onclick=()=>empezar(1,ramal);$('menu').onclick=()=>empezar(0,ramal);

function cuadro(t){requestAnimationFrame(cuadro);if(!listo||pausa)return;const dt=Math.min((t-antes)/1000,.1);antes=t;acc+=dt;
  // Si la compu no llega, baja la resolución sola; si sigue sin llegar, baja la calidad.
  if(dt>.034)lento++;else if(lento>0)lento-=.4;if(lento>50){lento=0;if((mot.escala??1)>.62){mot.escala=(mot.escala??1)*.84;talle()}else if(mot.nivel!=='baja'&&!cuadro.b){cuadro.b=1;guardar('calidad','baja');avisar('Va lento. Recargá la página para usar calidad baja',5000)}}
  let n=0;while(acc>=1/60&&n++<6){acc-=1/60;avanzar()}if(n>6)acc=0;pintar(dt)}
function avanzar(piloto){const s=Math.max(-1,Math.min(1,(kbd.r||0)-(kbd.l||0)+toque.s));E.step(G,s,Math.min(1,(kbd.g||0)+toque.g),Math.min(1,(kbd.f||0)+toque.f),(bocina?1:0)|(piloto?2:0));const h=hud();
  if(h[0]===4&&!avanzar.r){avanzar.r=1;empezar(0,ramal).then(()=>avanzar.r=0)}else if(jugando&&h[0]>1&&h[0]<4&&$('fin').hidden){if(!terminar.t)terminar.t=setTimeout(()=>{terminar.t=0;terminar(hud())},h[0]===3?900:1500)}}
function pintar(dt=0){const c=jugando||!$('fin').hidden?cam:1,n=E.draw(G,c),h=hud(),as=innerWidth/innerHeight;const fov=c===0?Math.min(86,Math.max(56,56*1.45/Math.max(as,.75))):c===1?Math.min(72,52/Math.min(1,Math.max(as,.72))):52;
  const k=mot.cuadro({hud:h,inst:F.subarray(OF.inst.p,OF.inst.p+n*10),n,cars:{f:F.subarray(OF.cars.p,OF.lamp.p),u:U.subarray(OF.cars.p,OF.lamp.p),n:96,w:32},parts:{f:F.subarray(OF.parts.p),u:U.subarray(OF.parts.p),n:160,w:10},lamp:U.subarray(OF.lamp.p,OF.lamp.p+4000),fov,parada:jugando&&h[0]===1?(p=>p&&{x:p.x,y:p.y,a:p.a})(rec.paradas[h[9]]):null,salto},c,dt);salto=false;
  vp=k.projectionMatrix.clone().multiply(k.matrixWorldInverse).elements;if(jugando)tablero(h);dibujarGlobos(h,innerWidth,innerHeight);sonar(h)}
function talle(){mot.talle(innerWidth,innerHeight)}
addEventListener('resize',talle);
$('verCred').onclick=async()=>{const p=$('dcred').querySelector('pre');if(!p.textContent)try{p.textContent=await(await fetch('creditos.txt')).text()}catch{p.textContent='No se pudieron cargar los créditos.'}$('dcred').showModal()};
const guardar=(k,v)=>{try{localStorage.setItem('bondi.'+k,v)}catch{}},leer=k=>{try{return localStorage.getItem('bondi.'+k)}catch{return null}};

async function abrir(){
  try{
    const pr=new URLSearchParams(location.search).get('calidad'),q=CALIDADES[pr]?pr:CALIDADES[leer('calidad')]?leer('calidad'):matchMedia('(pointer:coarse)').matches?'baja':'media';
    $('calidad').value=q;$('calidad').onchange=e=>{guardar('calidad',e.target.value);location.reload()};
    const T=await import('./three.js');mot=new Motor(cv,q);mot.T=T;
    const bytes=await bajar('bondi.wasm');
    E=(await WebAssembly.instantiate(bytes,{})).instance.exports;E.__wasm_call_ctors?.();mem=E.memory;const Z=E.size();G=E.blood_alloc(Z,16)>>>0;new Uint8Array(mem.buffer,G,Z).fill(0);
    const total=mot.pasos??90;let hechos=0;const av=()=>{hechos++;$('barra').style.width=Math.min(97,hechos/total*100)+'%'};
    await Promise.race([Promise.all([document.fonts.load('400 40px Chango','BONDI'),document.fonts.load('800 40px Archivo','Av.')]),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
    await Promise.all([mot.cargar(av),traerMapa('centro').then(av)]);const lista=await(await fetch('datos/recorridos.json')).json();RAMALES=lista;
    mot.componer();talle();
    $('ramales').innerHTML=RAMALES.map((r,i)=>`<button data-r="${i}"><b>${r.n}</b><span>${r.d}</span></button>`).join('');$('ramales').querySelectorAll('button').forEach(b=>b.onclick=()=>empezar(1,+b.dataset.r));
    $('ayuda').textContent=document.body.classList.contains('touch')?'Volante a la izquierda, pedales a la derecha. Frená en el recuadro verde.':'Flechas o WASD para manejar, C cambia la cámara, H la bocina. Frená en el recuadro verde.';
    await empezar(0,0);mot.r.compile(mot.esc,mot.cam);$('ramales').hidden=false;$('carga').hidden=true;$('inicio').classList.add('listo');listo=true;antes=performance.now();requestAnimationFrame(cuadro);
  }catch(e){console.error(e);$('cargaT').textContent=/WebGL/.test(e.message)?'Este navegador no tiene WebGL 2. Probá con otro.':'No se pudo cargar el juego. Recargá la página.'}
}
window.BONDI={avanzar,pintar,empezar,hud,mot:()=>mot,pausar:v=>pausa=v,camara:v=>{cam=v;salto=true},talle:v=>{mot.escala=v;talle()},terminar:()=>terminar(hud()),listo:()=>listo,rec:()=>rec};
abrir();
