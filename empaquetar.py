"""Pasa el mapa (JSON en metros) al binario que lee Blood y a los datos que usa el dibujo.
Uso: python3 empaquetar.py centro   ->  web/datos/centro.bin y web/datos/centro.json"""
import json, math, sys, struct, os
import numpy as np, mapbox_earcut as earcut
from shapely.geometry import LineString, Point, Polygon, box
from shapely.strtree import STRtree
from shapely import prepare
nombre = sys.argv[1]
M = json.load(open(f'/home/claude/real/mapa/salida/{nombre}.json'))
os.makedirs('web/datos', exist_ok=True)
ORDEN = ['nodes','edges','epts','out0','outs','segs','posts','cell0','items','curb0','cpts','slots','lights','route','halts','crosses','houses','corners','roofs','skins']
CAP = dict(nodes=(4000,5),edges=(8000,10),epts=(60000,3),out0=(4001,1),outs=(16000,1),segs=(200000,5),posts=(30000,3),cell0=(120001,1),items=(700000,1),curb0=(6001,1),cpts=(120000,3),slots=(12000,4),lights=(4000,2),route=(4000,3),halts=(16,4),crosses=(120,3),houses=(20000,8),corners=(220000,3),roofs=(700000,1),skins=(48,8))
turn = lambda a: (a+math.pi)%(2*math.pi)-math.pi
A = {k:bytearray() for k in ORDEN}; N = {k:0 for k in ORDEN}
def put(k, fmt, *v): A[k] += struct.pack('<'+fmt, *v); N[k] += 1
def pares(p): return [(p[i],p[i+1]) for i in range(0,len(p)-1,2)]
def limpia(ps, e=0.02):
    r=[ps[0]]
    for q in ps[1:]:
        if math.hypot(q[0]-r[-1][0],q[1]-r[-1][1])>e: r.append(q)
    return r

nod = M['nodos']; luces = M['semaforos']; pornodo={}
for i,l in enumerate(luces): pornodo.setdefault(l['n'],[]).append(l)
def grupo(n, ang):
    L = pornodo.get(n)
    if L: return min(L, key=lambda l: abs(turn(l['ang']-ang)))['g']
    return 1 if abs(math.sin(ang))>.707 else 0
for i,n in enumerate(nod): put('nodes','ffIff',n['x'],n['y'],int(n['sem']),max(2.5,min(n['r'],16)),i*7%30)
rutas=[]
for r in M['recorridos']:
    # Donde la parada queda lejos del recorrido, el recorrido se arrima al cordón de a poco.
    ps=pares(r['p']); ls=LineString(ps)
    for a in r['paradas']:
        s0=ls.project(Point(a['x'],a['y'])); q=ls.interpolate(s0); q1=ls.interpolate(max(0,s0-3)); q2=ls.interpolate(min(ls.length,s0+3)); g=math.atan2(q2.y-q1.y,q2.x-q1.x); lat=-(a['x']-q.x)*math.sin(g)+(a['y']-q.y)*math.cos(g)
        if lat>3.5:
            nu=[]
            for (x,y) in ps:
                d=ls.project(Point(x,y))-s0; k=max(0.,1-max(0.,abs(d)-7)/34); k=k*k*(3-2*k)*(lat-3.15); nu.append((x-math.sin(g)*k,y+math.cos(g)*k))
            ps=nu; ls=LineString(ps); print('arrimo',a['n'],round(lat,1))
    r['p']=[c for q in ps for c in q]
    ps=limpia(ps,.05); s=0; pts=[(ps[0][0],ps[0][1],0.)]
    for a,b in zip(ps,ps[1:]): s+=math.hypot(b[0]-a[0],b[1]-a[1]); pts.append((b[0],b[1],s))
    rutas.append(pts)
lineas=[LineString([(p[0],p[1]) for p in r]) for r in rutas]
paradas=[Point(p['x'],p['y']) for r in M['recorridos'] for p in r['paradas']]
# ── cuadras ──
sal=[[] for _ in nod]; k=0
for c in M['calles']:
    if c['t']==2: continue
    ps=limpia(pares(c['p']))
    if len(ps)<2: continue
    w=c['w']; car=max(1,int(c['c'])); L=LineString(ps).length
    if L<1.5: continue
    estaciona = c['m']==1 and 6.5<=w<=11.5 and c['t']==0 and L>45
    if estaciona:
        # Estacionan contra el cordón derecho; el carril de marcha se corre a la izquierda.
        a=nod[c['a']]['r']+9; b=L-nod[c['b']]['r']-11; ls=LineString(ps); d=a; hay=0
        while d<b:
            p=ls.interpolate(d); q=ls.interpolate(min(d+.5,L)); g=math.atan2(q.y-p.y,q.x-p.x); o=w/2-1.05
            x=p.x-math.sin(g)*o; y=p.y+math.cos(g)*o; P=Point(x,y)
            if all(l.distance(P)>3.3 for l in lineas) and all(q.distance(P)>13 for q in paradas): put('slots','fffI',x,y,g,0); hay+=1
            d+=5.7
        corre=1.1; n=len(ps); nu=[]
        for i,(x,y) in enumerate(ps):
            q=ps[min(i+1,n-1)]; r=ps[max(i-1,0)]; g=math.atan2(q[1]-r[1],q[0]-r[0]); nu.append((x+math.sin(g)*corre,y-math.cos(g)*corre))
        ps=nu; w-=2.2; car=max(1,int(w//2.9))
    s=0; p0=N['epts']; put('epts','fff',*ps[0],0)
    for a,b in zip(ps,ps[1:]): s+=math.hypot(b[0]-a[0],b[1]-a[1]); put('epts','fff',*b,s)
    a0=math.atan2(ps[1][1]-ps[0][1],ps[1][0]-ps[0][0]); a1=math.atan2(ps[-1][1]-ps[-2][1],ps[-1][0]-ps[-2][0])
    put('edges','IIIIffIIII',c['a'],c['b'],p0,len(ps),s,w,car,int(c['m']),grupo(c['a'],a0+math.pi),grupo(c['b'],a1))
    sal[c['a']].append(k<<1)
    if c['m']==0: sal[c['b']].append(k<<1|1)
    k+=1
t=0
for v in sal:
    put('out0','I',t)
    for e in v: put('outs','I',e); t+=1
put('out0','I',t)
# ── cordones: se asegura que la vereda quede a la izquierda ──
V=M['vereda']; vv=np.array(V['v']).reshape(-1,2); tri=np.array(V['i']).reshape(-1,3)
tris=[Polygon(vv[t]) for t in tri]; arb=STRtree(tris)
envereda=lambda x,y: any(tris[i].covers(Point(x,y)) for i in arb.query(Point(x,y)))
segs=[]; vueltas=0
for c in M['cordones']:
    ps=limpia(pares(c))
    if len(ps)<2: continue
    cerr=math.hypot(ps[0][0]-ps[-1][0],ps[0][1]-ps[-1][1])<.3
    ps=[tuple(p) for p in LineString(ps).simplify(.08).coords]
    if len(ps)<2 or LineString(ps).length<6: continue
    voto=0; ls=LineString(ps)
    for f in (.13,.37,.61,.87):
        p=ls.interpolate(f,True); q=ls.interpolate(min(f*ls.length+.3,ls.length)); g=math.atan2(q.y-p.y,q.x-p.x)
        voto+=envereda(p.x+math.sin(g)*.5,p.y-math.cos(g)*.5)-envereda(p.x-math.sin(g)*.5,p.y+math.cos(g)*.5)
    if voto<0: ps=ps[::-1]; vueltas+=1
    if N['curb0']>=6000: break
    put('curb0','I',N['cpts']); s=0; put('cpts','fff',*ps[0],0)
    for a,b in zip(ps,ps[1:]):
        s+=math.hypot(b[0]-a[0],b[1]-a[1]); put('cpts','fff',*b,s); segs.append((*a,*b,1))
ncurb=N['curb0']; put('curb0','I',N['cpts'])
# ── edificios, ordenados por sector ──
T=128.; xs=M['meta']['limites']
def centro(e): p=pares(e['p']); return sum(q[0] for q in p)/len(p),sum(q[1] for q in p)/len(p)
ed=[]
for h in M['hitos']:
    if h['id']=='lunapark' and h.get('huella'): M['edificios'].append(dict(p=h['huella'],h=16,e=4,f=list(range(len(h['huella'])//2)),s=77)); h['edificio']=1
for e in M['edificios']:
    p=limpia(pares(e['p']),.03)
    if len(p)>3 and math.hypot(p[0][0]-p[-1][0],p[0][1]-p[-1][1])<.03: p=p[:-1]
    if len(p)<3 or len(p)!=len(pares(e['p'])) and len(p)!=len(pares(e['p']))-1: 
        if len(p)<3: continue
    n=len(p); orig=pares(e['p'])
    # lados a la calle, por punto medio, para no depender de los índices tras limpiar
    mids=[((orig[i][0]+orig[(i+1)%len(orig)][0])/2,(orig[i][1]+orig[(i+1)%len(orig)][1])/2) for i in e['f'] if i<len(orig)]
    ar=sum(p[i][0]*p[(i+1)%n][1]-p[(i+1)%n][0]*p[i][1] for i in range(n))
    if ar>0: p=p[::-1]
    if abs(ar)<3: continue
    f=[]
    for i in range(n):
        a,b=p[i],p[(i+1)%n]; L=math.hypot(b[0]-a[0],b[1]-a[1]); mx,my=(a[0]+b[0])/2,(a[1]+b[1])/2
        f.append(int(any(math.hypot(mx-u,my-v)<max(.3,L*.2) for u,v in mids)))
    cx,cy=centro(e); ed.append((int((cy-xs[1])//T),int((cx-xs[0])//T),p,f,e))
ed.sort(key=lambda q:(q[0],q[1])); sect=[]; ult=None
for j,i,p,f,e in ed:
    if (j,i)!=ult: sect.append([N['houses'],0,1e9,1e9,-1e9,-1e9,0]); ult=(j,i)
    S=sect[-1]; p0=N['corners']; h=max(3.2,min(e['h'],220))
    for (x,y),g in zip(p,f): put('corners','ffI',x,y,g)
    P=np.array(p,dtype=np.float64); idx=earcut.triangulate_float64(P,np.array([len(P)],dtype=np.uint32)); r0=N['roofs']
    for q in idx: put('roofs','I',p0+int(q))
    put('houses','IIfIIIII',p0,len(p),h,int(e['e']),int(e['s'])&0xffff,int(e.get('esq',0)),r0,len(idx))
    S[1]=N['houses']; S[2]=min(S[2],P[:,0].min()); S[3]=min(S[3],P[:,1].min()); S[4]=max(S[4],P[:,0].max()); S[5]=max(S[5],P[:,1].max()); S[6]=max(S[6],h)
    for i,g in enumerate(f):
        if g: a,b=p[i],p[(i+1)%len(p)]; segs.append((*a,*b,0))
for h in M['hitos']:
    # Choca contra la huella real; si no la hay, contra un rectángulo.
    q=pares(h['huella']) if h.get('huella') else None
    if q is None:
        c,w,d=0,h['ancho']/2,h['fondo']/2; c,t=math.cos(h['ang']),math.sin(h['ang']); q=[(h['x']+u*c-v*t,h['y']+u*t+v*c) for u,v in((-d,-w),(d,-w),(d,w),(-d,w))]
    if h['id']!='caminito' and not h.get('edificio'):
        for i in range(len(q)): segs.append((*q[i],*q[(i+1)%len(q)],0))
for q in segs: put('segs','ffffI',*q)
# ── postes ──
ar=M['arboles']; fa=M['faroles']
for i in range(0,len(ar),4): put('posts','fff',ar[i],ar[i+1],.25)
for i in range(0,len(fa),4): put('posts','fff',fa[i],fa[i+1],.12)
for l in luces: put('posts','fff',l['x'],l['y'],.12)
# ── grilla ──
C=16.; gx,gy=xs[0]-20,xs[1]-20; nx=int((xs[2]+20-gx)//C)+1; ny=int((xs[3]+20-gy)//C)+1
cel=[[] for _ in range(nx*ny)]
def mete(x0,y0,x1,y1,m,v):
    for j in range(max(0,int((min(y0,y1)-m-gy)//C)),min(ny-1,int((max(y0,y1)+m-gy)//C))+1):
        for i in range(max(0,int((min(x0,x1)-m-gx)//C)),min(nx-1,int((max(x0,x1)+m-gx)//C))+1):
            if abs(x1-x0)>C and abs(y1-y0)>C and LineString([(x0,y0),(x1,y1)]).distance(box(gx+i*C,gy+j*C,gx+i*C+C,gy+j*C+C))>m: continue
            cel[j*nx+i].append(v)
for i,q in enumerate(segs): mete(*q[:4],4. if q[4] else .4,i)
for i in range(N['posts']):
    x,y,r=struct.unpack_from('<fff',A['posts'],i*12); mete(x,y,x,y,.4,i|0x80000000)
t=0
for c in cel:
    put('cell0','I',t)
    for v in c: put('items','I',v)
    t+=len(c)
put('cell0','I',t)
for l in luces: put('lights','II',l['n'],l['g'])
# ── luz: cielo visible, altura media y faroles, un píxel cada 2,5 m ──
from PIL import Image, ImageDraw
R=2.5; W=int((xs[2]-xs[0])/R)+1; H=int((xs[3]-xs[1])/R)+1
im=Image.new('F',(W,H),0); dr=ImageDraw.Draw(im)
for j,i,p,f,e in sorted(ed,key=lambda q:q[4]['h']): dr.polygon([((x-xs[0])/R,(y-xs[1])/R) for x,y in p],fill=float(min(e['h'],220)))
alt=np.asarray(im,dtype=np.float32).copy(); cielo=np.zeros_like(alt); K=16
for k in range(K):
    a=2*math.pi*k/K; mx=np.zeros_like(alt)
    for d in (1,2,3,4,6,8,11,15,20,27,36):
        ix,iy=int(round(math.cos(a)*d)),int(round(math.sin(a)*d)); dist=math.hypot(ix,iy)*R
        q=np.zeros_like(alt); q[max(0,-iy):H-max(0,iy),max(0,-ix):W-max(0,ix)]=alt[max(0,iy):H-max(0,-iy),max(0,ix):W-max(0,-ix)]
        mx=np.maximum(mx,q/dist)
    cielo+=1/(1+mx*mx)
cielo/=K; den=alt>0
from PIL import ImageFilter
def suave(a,r): return np.asarray(Image.fromarray(np.clip(a,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)),dtype=np.float32)
# adentro de los edificios copia lo de la calle vecina, para que las fachadas tomen buen valor
v=suave(np.where(den,0,cielo*255),2.2); w=suave(np.where(den,0,255.),2.2); cal=np.where(den,np.where(w>3,v/np.maximum(w,1)*255,90),cielo*255)
hm=suave(np.where(den,np.minimum(alt,96)/96*255,0),7); hw=suave(np.where(den,255.,0),7); hm=np.where(hw>3,hm/np.maximum(hw,1)*255,0)
far=np.zeros_like(alt); yy,xx=np.mgrid[-10:11,-10:11]*R; man=np.exp(-(xx**2+yy**2)/95.)
fa=M['faroles']
for i in range(0,len(fa),4):
    cx=int((fa[i]+math.cos(fa[i+2])*1.6-xs[0])/R); cy=int((fa[i+1]+math.sin(fa[i+2])*1.6-xs[1])/R)
    if 10<=cx<W-10 and 10<=cy<H-10: far[cy-10:cy+11,cx-10:cx+11]+=man
far=np.minimum(far,1.6)/1.6*255
Image.fromarray(np.dstack([cal,hm,far]).clip(0,255).astype(np.uint8)).save(f'web/datos/{nombre}_luz.webp',quality=88,method=5)
# ── recorridos ──
rec=[]
for r,pts,ls in zip(M['recorridos'],rutas,lineas):
    cr=[]
    for i,n in enumerate(nod):
        if not n['sem']: continue
        P=Point(n['x'],n['y']); d=ls.distance(P)
        if d>max(n['r'],6)+3: continue
        s=ls.project(P); a=ls.interpolate(max(s-14,0)); b=ls.interpolate(max(s-6,.5)); ang=math.atan2(b.y-a.y,b.x-a.x); cr.append((s-max(2.5,min(n['r'],16))-4.8,i,grupo(i,ang)))
    cr.sort(); lim=[]
    for c in cr:
        if c[0]<8: continue
        if lim and c[0]-lim[-1][0]<24: continue
        lim.append(c)
    rec.append(dict(n=r['n'],d=r['d'],noche=bool(r['noche']),p=[round(v,2) for q in pts for v in q],paradas=[dict(s=round(ls.project(Point(p['x'],p['y'])),1),x=p['x'],y=p['y'],a=p['ang'],n=p['n']) for p in r['paradas']],cruces=[[round(c[0],1),c[1],c[2]] for c in lim]))
for k in ORDEN:
    cap,w=CAP[k]; assert N[k]<=cap,(k,N[k],cap); assert len(A[k])==N[k]*w*4,(k,len(A[k]),N[k],w)
dims=[gx,gy,C,nx,ny,xs[0]+4,xs[1]+4,xs[2]-4,xs[3]-4]
cab=struct.pack('<32f',*(dims+[0]*(32-len(dims))))+struct.pack('<32I',*([ncurb if k=='curb0' else N[k] for k in ORDEN]+[0]*(32-len(ORDEN))))
open(f'web/datos/{nombre}.bin','wb').write(cab+b''.join(bytes(A[k]) for k in ORDEN))
fichas=json.load(open('../entorno/salida/hitos.json'))['hitos']
M['hitos']=[dict(modelo=k,x=v['mapa']['x'],y=v['mapa']['y'],ang=v['mapa']['ang']) for k,v in fichas.items() if v.get('mapa',{}).get('mapa')==nombre and k!='puente_transbordador']
D={k:M[k] for k in('meta','calzada','empedrado','vereda','pasto','plazoleta','agua','marcas','arboles','faroles','semaforos','carteles','hitos') if k in M}
D['sectores']=[[int(s[0]),int(s[1])]+[round(float(v),1) for v in s[2:]] for s in sect]; D['recorridos']=rec
D['cordones']=[[round(v,2) for v in c] for c in M['cordones']]; D['orden']=ORDEN; D['tam']={k:[N[k],CAP[k][1]] for k in ORDEN}
json.dump(D,open(f'web/datos/{nombre}.json','w'),separators=(',',':'),ensure_ascii=False)
print({k:N[k] for k in ORDEN},'cordones dados vuelta',vueltas,'sectores',len(sect),[ (r['n'],len(r['paradas']),len(r['cruces'])) for r in rec],os.path.getsize(f'web/datos/{nombre}.bin')//1024,'KB',os.path.getsize(f'web/datos/{nombre}.json')//1024,'KB')
