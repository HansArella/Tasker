/* DUE SHEET — PRISM PULSE skin.
   Install: add this line right before </body> of your existing file, AFTER its own <script>:
   <script src="duesheet-skin.js"></script>
   It changes looks only. Your tasks, localStorage data and integrations are not touched. */
(()=>{
if(typeof render!=='function'||typeof S==='undefined'||typeof TABS==='undefined')return console.warn('DUE SHEET skin: load it after the main script');
const FS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 R,M;uniform float T,P,K,D,X,H,Q,Z;uniform vec3 A,B,C;uniform vec4 O;uniform float G;
float hf(vec2 p,vec2 m){vec2 q=p-m;p+=.7*exp(-2.*dot(q,q))*vec2(-q.y,q.x)*(1.+2.*X+3.*K);
for(int i=0;i<4;i++){float fi=float(i);p+=.55*vec2(sin(p.y*1.7+fi*1.3+T*.07),cos(p.x*1.9-fi*1.1+T*.06));}
return .5+.5*sin(p.x*2.2+p.y*1.6+sin(p.x*1.3-p.y*1.1));}
// liquid glass: slow clear drops that melt together, over soft pale light
vec3 pale(vec2 p){p+=.16*vec2(sin(p.y*2.3+T*.05),cos(p.x*2.1-T*.04));float a=.5+.5*sin(p.x*3.1+p.y*2.2+T*.06),b=.5+.5*sin(p.y*4.2-p.x*1.7-T*.05),c=.5+.5*sin(p.x*5.3-p.y*3.4+T*.03);
vec3 k=mix(vec3(.80,.90,.93),vec3(.97,.98,.98),smoothstep(.25,.75,a));k=mix(k,vec3(.47,.80,.88),smoothstep(.6,.95,b)*.8);k=mix(k,vec3(1.,.86,.76),smoothstep(.72,.97,c)*.8);return k;}
float drops(vec2 p,vec2 m){float v=.028/(dot(p-m,p-m)+.004);for(int i=0;i<8;i++){float n=float(i),q=.052+.035*fract(n*.618);
vec2 c=vec2(.92*sin(T*(.043+.007*n)+n*2.4),.5*cos(T*(.051+.006*n)+n*1.7));vec2 d=p-c;v+=q*q*3.4/(dot(d,d)+.002);}return v;}
void main(){
vec2 f=gl_FragCoord.xy,u=(f-.5*R)/R.y,m=(M-.5*R)/R.y;
mat2 r=mat2(cos(Q),-sin(Q),sin(Q),cos(Q));u=r*u*(1.-.3*K);m=r*m;
float t=T*.15;
vec3 col=mix(vec3(.969,.949,1.),vec3(.063,.063,.106),D);
col+=D*(A*.2*exp(-2.5*dot(u-vec2(-.55,.3),u-vec2(-.55,.3)))+B*.14*exp(-2.5*dot(u-vec2(.6,-.25),u-vec2(.6,-.25))));
col=mix(col,C,(1.-D)*(1.-smoothstep(0.,.006,length(u-vec2(-.72,-.22))-.24))*.95);
vec2 q2=abs(u-vec2(.75,.3))-vec2(.12,.34)+.12;col=mix(col,B,(1.-D)*(1.-smoothstep(0.,.006,length(max(q2,0.))+min(max(q2.x,q2.y),0.)-.12))*.9);
if(Z<.99)for(int i=0;i<6;i++){
float fi=float(i),ph=fi*1.3;
float y=.3*sin(u.x*(1.5+.25*fi)+t*(1.+.15*fi)+ph)+.1*sin(u.x*4.3-t*1.6+ph*2.)+(fi-2.5)*.17;
vec2 q=u-m;y+=.2*exp(-9.*dot(q,q))*sin(t*6.+fi)*(1.+2.*X);
float w=.012+.04*(.5+.5*sin(u.x*2.5+t*2.+ph)),d=abs(u.y-y);
vec3 rc=mod(fi,3.)<1.?A:(mod(fi,3.)<2.?B:C);
rc=mix(rc,.5+.5*cos(6.2831*(vec3(0.,.33,.67)+t*.6+fi*.12)),H);
float a=1.-smoothstep(w*.35,w,d),g=.004/(d+.005)*(.5+.5*sin(u.x*3.-t*2.+ph));
col=mix(mix(col,rc,a*.92),col+rc*(a*.5+g),D);
}
vec3 ink=vec3(.11,.07,.2);
if(Z>.01){vec2 w=u*2.1,mm=m*2.1;float e=.015,h=hf(w,mm),hx=hf(w+vec2(e,0.),mm),hy=hf(w+vec2(0.,e),mm);
vec3 nn=normalize(vec3((h-hx)*5.,(h-hy)*5.,1.)),vio=vec3(.447,.341,1.),pnk=vec3(1.,.31,.53),cor=vec3(1.,.44,.263),cre=vec3(.969,.949,1.),cyn=vec3(.208,.851,.91),lim=vec3(.773,.957,.404);
float li=clamp(dot(nn,normalize(vec3(-.5,.6,.65))),0.,1.),b=floor(h*6.)/6.;
vec3 pc=mix(vio*.55,vio,smoothstep(.05,.2,b));pc=mix(pc,pnk,smoothstep(.28,.4,b));pc=mix(pc,cre,smoothstep(.45,.56,b)*.92);pc=mix(pc,cor,smoothstep(.62,.72,b));pc=mix(pc,pnk,smoothstep(.78,.88,b));pc=mix(pc,cyn,smoothstep(.992,1.,h)*.9);
pc*=.72+.5*li;pc+=pow(li,7.)*.2;
pc=mix(pc,ink,.5*smoothstep(.455,.5,abs(fract(h*10.+T*.02)-.5)));
vec2 gg=floor(u*8.+vec2(3.,5.)),ff=fract(u*8.+vec2(3.,5.))-.5;float hs=fract(sin(dot(gg,vec2(127.1,311.7)))*43758.5453);
float sp=step(.78,hs)*(1.-smoothstep(0.,.02,length(ff-(vec2(fract(hs*7.3),fract(hs*3.7))-.5)*.5)-(.06+.14*fract(hs*13.1))));
pc=mix(pc,hs<.84?pnk:(hs<.89?cor:(hs<.94?lim:(hs<.97?cyn:ink))),sp);
for(int j=0;j<3;j++){float fj=float(j),an=T*.08*(1.+fj*.3)+fj*2.1,dd=length(u-vec2(cos(an)*.7,sin(an*1.3)*.35))-(.16+.05*fj);
pc=mix(pc,fj<.5?lim:(fj<1.5?cor:cyn),(1.-smoothstep(0.,.006,dd))*.92);pc=mix(pc,ink,1.-smoothstep(0.,.006,abs(dd)-.004));}
float ln=1.-smoothstep(0.,.004,abs(u.y*1.2+u.x*.5+.08*sin(T*.1))-.003);
float rg=1.-smoothstep(0.,.004,abs(abs(length(u-vec2(.55,.12))-.3)-.07)-.002);
float di=1.-smoothstep(0.,.006,length(u-vec2(-.5+.03*sin(T*.2),-.18))-.11);
pc=mix(pc,ink,max(ln,rg)*.85);pc=mix(pc,lim,di);col=mix(col,pc,Z);}
if(G>.01){vec2 g=(f-.5*R)/R.y,mg=(M-.5*R)/R.y;float e=.006,v=drops(g,mg);vec2 dv=vec2(drops(g+vec2(e,0.),mg)-v,drops(g+vec2(0.,e),mg)-v)/e;
float in1=smoothstep(.98,1.04,v),z=clamp((v-1.)*.75,0.,1.),dome=sqrt(1.-pow(1.-z,2.));vec2 n=-dv/(length(dv)+.001)*(1.-dome);
float w1=sin(g.x*7.+sin(g.y*5.+T*.12)*1.6+T*.1),w2=cos(g.y*6.+sin(g.x*4.-T*.1)*1.8);vec2 wn=vec2(w1,w2)*.05;
vec3 base=vec3(pale(g+wn*.9).r,pale(g+wn).g,pale(g+wn*1.12).b);base+=pow(.5+.5*w1*w2,9.)*.22;
float sh=smoothstep(.35,1.,drops(g+vec2(-.018,.028),mg));base*=mix(vec3(1.),vec3(.76,.86,.89),sh*(1.-in1));
vec2 off=n*.36;vec3 gl=vec3(pale(g-off*.92).r,pale(g-off).g,pale(g-off*1.1).b);
vec3 N=normalize(vec3(n*1.5,.45+dome));float li=dot(N.xy,normalize(vec2(-.55,.8)));
gl=mix(gl,gl*vec3(.80,.93,.96),.5);gl*=1.-.34*pow(1.-dome,2.2)*(1.-max(li,0.));gl+=pow(max(li,0.),5.)*.95*smoothstep(.8,.2,dome)+pow(max(-li,0.),7.)*.5;gl+=smoothstep(.10,.0,abs(v-1.05))*.35;
col=mix(col,mix(base,clamp(gl,0.,1.),in1),G);}
if(O.z>1.){
vec3 lime=vec3(.773,.957,.404),cyan=vec3(.208,.851,.91),vio=vec3(.447,.341,1.),pnk=vec3(1.,.31,.53);
vec2 p=(f-O.xy)/O.z;float rr=length(p)*(1.+X*.1*sin(atan(p.y,p.x)*5.+T*6.));
float halo=exp(-3.*max(rr-1.,0.)/(.35+P))*(.2+.7*P);
for(int i=0;i<7;i++){float fi=float(i),an=T*.45*(1.+.08*fi)+fi*.9,dd=length(p-vec2(cos(an),sin(an))*(1.3+.1*sin(T+fi)))-(.06+.025*sin(fi*2.));
col=mix(col,mix(pnk,lime,mod(fi,2.)),Z*(1.-smoothstep(0.,.02,dd)));col=mix(col,ink,Z*(1.-smoothstep(0.,.012,abs(dd)-.008)));}
halo*=1.-Z;col=mix(col+lime*halo*.55,mix(col,pnk,halo*.5),1.-D);
if(rr<1.){
vec3 n=vec3(p,sqrt(max(1.-rr*rr,0.)));
float lv=-.95+1.9*P,wv=.05*sin(p.x*6.+T*2.2)+.03*sin(p.x*11.-T*3.);
float liq=(1.-smoothstep(lv+wv-.03,lv+wv+.03,p.y))*step(.001,P);
vec3 lq=mix(lime,cyan,.5+.5*sin(p.y*3.+T*.8+p.x*2.));
float fr=pow(1.-n.z,2.2);vec3 ir=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+fr*.9+t*.5));
vec3 sh=mix(mix(vio,pnk,.5+.5*p.x)*.5,ir,.45)*(.4+fr*1.1);
vec3 oc=mix(sh+.03,lq*(.65+.35*n.z),liq*.88);
oc+=pow(max(dot(n,normalize(vec3(-.4,.6,.7))),0.),28.)*.75+fr*ir*.5;
oc=mix(oc,floor(oc*5.+.5)/5.,Z);col=mix(col,oc,1.-smoothstep(.965,1.,rr));col=mix(col,ink,Z*smoothstep(.93,.95,rr)*(1.-smoothstep(.985,1.,rr)));
}}
col+=(fract(sin(dot(f,vec2(12.9898,78.233)))*43758.5453)-.5)*.025;
gl_FragColor=vec4(col,1.);
}`;
const CSS=`
:root{--pv:#7257FF;--pk:#FF4F87;--pc:#FF7043;--pl:#C5F467;--py:#35D9E8;--d:"Anton","Noto Sans TC",Impact,sans-serif;--mo:"JetBrains Mono",ui-monospace,monospace;--bg:#F7F2FF;--sf:rgba(255,255,255,.88);--ink:#10101B;--mut:#4a4668;--hair:rgba(16,16,27,.18);--soft:rgba(16,16,27,.08);--ac:#FF7043;--onA:#10101B;--red:#c81e4e;--green:#7257FF}
[data-theme=dark]{--bg:#10101B;--sf:rgba(32,32,52,.76);--ink:#F7F2FF;--mut:#b9b4d6;--hair:rgba(247,242,255,.18);--soft:rgba(247,242,255,.09);--red:#ff7a9c;--green:#C5F467}
html{background:var(--bg)}body{background:transparent!important}
#gl,#fx,#br{position:fixed;inset:0;width:100%;height:100%}#gl,#br{z-index:-1}#br{pointer-events:none}#fx{z-index:50;pointer-events:none}
header,main{max-width:1100px}header{padding-top:calc(22px + env(safe-area-inset-top))}
header>div:first-child{background:var(--sf);backdrop-filter:blur(16px);border:1px solid var(--hair);border-radius:26px;padding:14px 22px}
.brand{font:700 11px var(--mo);letter-spacing:.3em;color:var(--pv)}[data-theme=dark] .brand,[data-theme=dark] .kick{color:var(--pl)}
h1{font:400 clamp(44px,7vw,88px)/.92 var(--d);text-transform:uppercase;letter-spacing:.01em}header p{font:400 13px/1.5 var(--mo);max-width:60ch}
h2{font:400 28px/1 var(--d);text-transform:uppercase;letter-spacing:.02em;background:var(--sf);backdrop-filter:blur(14px);border:1px solid var(--hair);border-radius:16px;padding:12px 16px}
h2 small{font:500 12px var(--mo);text-transform:none;letter-spacing:0}.cc h2,.sheet h2{background:none;border:0;backdrop-filter:none;padding:0}
.m,.sb,.hr,.al,.vl,.gs,.gf,.rn,.gh,.chip,small,input[type=time],input[type=number],input[type=date],input[type=datetime-local]{font-family:var(--mo)}
.pn,.tl,.list,.grid,.cc,#arena,.ch,.wk .d,.sheet,nav,.ghost,.seg{backdrop-filter:blur(16px) saturate(1.3)}
main>p,main>.add,main>.ln,.ch{background:var(--sf);border:1px solid var(--hair);border-radius:18px;padding:12px 16px;backdrop-filter:blur(14px)}
main>p:has(>button){background:none;border:0;backdrop-filter:none;padding:0}main>.ln{padding:0 6px;margin-bottom:6px;border:1px solid var(--hair)}
.tl,.list,.grid,.pn,.cc,#arena,.wk .d{border:1px solid var(--hair)}
[data-theme=dark] :is(.tl,.list,.grid,.pn,.cc,.ht){box-shadow:0 24px 60px -28px rgba(114,87,255,.75)}
[data-theme=light] :is(.tl,.list,.grid,.pn,.cc,#arena,.ht){border:2px solid var(--ink);box-shadow:6px 6px 0 var(--ink)}
.pri{background:linear-gradient(120deg,var(--pc),var(--pk));color:#10101B;font:400 17px var(--d);letter-spacing:.06em;text-transform:uppercase;padding:11px 22px}
.xl{font-size:22px;padding:14px 28px;margin-top:12px}.sec,.ghost,.seg button,nav button{font-family:var(--d);font-weight:400;letter-spacing:.05em;text-transform:uppercase}
.ghost,.seg{background:var(--sf)}.seg button.on{background:var(--pv);color:#fff;box-shadow:none}
.wk .d.on{background:var(--pv);color:#fff}.wk .d.on small{color:#fff;opacity:1}.wk .d.on.today b{color:inherit}.wk .d b{font:400 24px var(--d)}.wk .d i{background:var(--pc)}[data-theme=dark] .mc{--sf2:#10101B}@media(min-width:641px){.mc h2{font-size:26px}}.mday b,.mh .ghost{font-family:var(--f)}
nav{background:var(--sf);width:min(560px,calc(100% - 28px));border-radius:30px}nav button{font-size:17px;letter-spacing:.06em}nav button.on{color:#fff}
#pill{background:linear-gradient(120deg,var(--pv),#c04cd0);border-radius:24px}
#fab{background:linear-gradient(135deg,var(--pc),var(--pk));color:#10101B;box-shadow:0 8px 28px -4px var(--pk)}
.sheet{background:var(--sf);backdrop-filter:blur(20px)}
:focus-visible{outline:3px solid var(--pl);outline-offset:2px}[data-theme=light] :focus-visible{outline-color:var(--pv)}
.fly{animation:fly .7s cubic-bezier(.2,.8,.2,1) both}@keyframes fly{from{opacity:0;transform:perspective(900px) translateZ(-260px) rotateX(8deg) scale(.94);filter:blur(10px)}}
.hero{display:grid;grid-template-columns:1.1fr 1fr;gap:24px;align-items:center;margin:10px 0 26px}
.ht{background:var(--sf);backdrop-filter:blur(18px);border:1px solid var(--hair);border-radius:30px;padding:22px 26px}
.kick{font:700 12px var(--mo);letter-spacing:.3em;text-transform:uppercase;color:var(--pv);margin:0 0 6px}
.nums{display:flex;gap:28px}.nums b{font:400 clamp(72px,10vw,132px)/.9 var(--d);display:block}
.nums span,.nx small{font:600 12px var(--mo);letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}.nums .od b{color:var(--red)}
.nx{margin-top:10px}.nx b{font:400 44px/1 var(--mo);display:block;margin-top:4px}.nx span{display:block;font-weight:600}
#orb{position:relative;aspect-ratio:1;width:min(100%,440px);justify-self:center;cursor:pointer}
#orb span,#scn{font:700 12px var(--mo);letter-spacing:.14em;text-transform:uppercase;background:var(--sf);backdrop-filter:blur(12px);padding:6px 14px;border-radius:99px;border:1px solid var(--hair)}
#orb span{position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);white-space:nowrap}
#scn{position:fixed;left:24px;bottom:26px;z-index:4}
[data-theme=artwork]{--sr:"Fraunces",Georgia,"Noto Serif TC",serif;--bg:#F7F2FF;--sf:rgba(251,247,255,.95);--ink:#1c1233;--mut:#5b4f7c;--hair:rgba(28,18,51,.4);--soft:rgba(28,18,51,.07);--ac:#D4461E;--onA:#fff;--red:#B0123F;--green:#7257FF}
[data-theme=artwork] :is(h1,h2,.nums b){font-family:var(--sr);font-style:italic;font-weight:600;text-transform:none;letter-spacing:-.02em}
[data-theme=artwork] :is(.pri,.sec,.ghost,.seg button,nav button){font-family:var(--sr);font-style:italic;font-weight:600;text-transform:none;letter-spacing:0}
[data-theme=artwork] :is(.pri,.sec,.ghost,.seg,.seg button,nav,#pill,input,select,.blk,.chip,.ck,.wk .d){border-radius:3px}
[data-theme=artwork] :is(.tl,.list,.grid,.pn,.cc,#arena,.ht,.ch,main>p:not(:has(>button)),main>.add,main>.ln,header>div:first-child){background:var(--sf);backdrop-filter:none;border:2px solid var(--ink);border-radius:3px;box-shadow:0 0 0 6px var(--sf),0 0 0 8px var(--ink),10px 14px 0 8px rgba(28,18,51,.22)}
[data-theme=artwork] .wk .d{border:1.5px solid var(--ink);backdrop-filter:none}[data-theme=artwork] .mg,[data-theme=artwork] .mg>*{border-color:rgba(28,18,51,.45)}
[data-theme=artwork] :is(.pri,#fab){border:2px solid var(--ink);box-shadow:3px 3px 0 var(--ink)}
[data-theme=artwork] nav{border:2px solid var(--ink);backdrop-filter:none;box-shadow:0 0 0 5px var(--sf),0 0 0 7px var(--ink)}
[data-theme=artwork] :is(#orb span,#scn){border:1.5px solid var(--ink);border-radius:2px;backdrop-filter:none}
[data-theme=artwork] .sheet{background:var(--sf);backdrop-filter:none;border-top:3px solid var(--ink);border-radius:6px 6px 0 0}
[data-theme=artwork] :focus-visible{outline-color:var(--pv)}
[data-theme=artwork] .fly{animation:wipe .9s cubic-bezier(.65,0,.25,1) both}@keyframes wipe{from{clip-path:inset(0 100% 0 0)}}
[data-theme=artwork] body:after{content:"";position:fixed;inset:0;pointer-events:none;z-index:60;mix-blend-mode:multiply;opacity:.16;background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27160%27 height=%27160%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%27.8%27 numOctaves=%272%27 stitchTiles=%27stitch%27/%3E%3CfeColorMatrix type=%27saturate%27 values=%270%27/%3E%3C/filter%3E%3Crect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/%3E%3C/svg%3E")}

:is(.tl,.list,.grid,.pn,.cc,#arena,.ht,.ch,main>p,main>.add,main>.ln,header>div:first-child){border-radius:30px!important}
.wk .d{border-radius:22px!important}.blk{border-radius:18px!important}
:is(.pri,.sec,.ghost,.seg,.seg button,nav,#pill,input,select,.chip,#orb span,#scn,#toast){border-radius:999px!important}
.ck{border-radius:42%!important}.sheet{border-radius:40px 40px 0 0!important}.ch rect{rx:14px}.tl .hr{padding:6px 0 0 22px}
@media(max-width:700px){.gr{border-radius:22px!important}}
@property --fc{syntax:'<color>';inherits:true;initial-value:#1c1233}
[data-theme=artwork]{--sf:rgba(251,247,255,.88);animation:fc 14s linear infinite}
@keyframes fc{0%,100%{--fc:#7257FF}25%{--fc:#FF4F87}50%{--fc:#FF7043}75%{--fc:#35D9E8}}
[data-theme=artwork] :is(.tl,.list,.grid,.pn,.cc,#arena,.ht,.ch,main>p:not(:has(>button)),main>.add,main>.ln,header>div:first-child){backdrop-filter:blur(7px) saturate(1.5)!important;box-shadow:0 0 0 6px var(--sf),0 0 0 9px var(--fc),12px 16px 0 9px rgba(28,18,51,.2)!important}
[data-theme=artwork] nav{box-shadow:0 0 0 5px var(--sf),0 0 0 8px var(--fc)!important}
[data-theme=artwork] :is(h1,.nums>div:first-child b){background:linear-gradient(100deg,#7257FF,#FF4F87,#FF7043,#7257FF);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:sh 7s linear infinite}@keyframes sh{to{background-position:300% 0}}
[data-theme=artwork] .xl{animation:bob 3.2s ease-in-out infinite}@keyframes bob{50%{transform:translateY(-4px) rotate(-1.2deg)}}
/* the date picker, in every theme */
#dp.cc{position:fixed!important;--sf:#fff}[data-theme=dark] #dp.cc{--sf:#1d1d30}[data-theme=artwork] #dp.cc{--sf:#fbf7ff}#dp .pd,#dp .pc,#dp .pq button{font-family:var(--f)}#dp .pq .ok{background:var(--ink);color:var(--bg)}
[data-theme=light] #dp.cc{box-shadow:6px 6px 0 var(--ink)}[data-theme=artwork] #dp :is(.pc,.pq button,.mh .ghost){border:1.5px solid var(--ink);background:#fff;border-radius:10px!important}[data-theme=artwork] #dp :is(.pc.on,.pq .ok){background:var(--pv);color:#fff;box-shadow:2px 2px 0 var(--ink)}[data-theme=artwork] #dp .pd{border-radius:10px}[data-theme=artwork] #dp .pd.sel{box-shadow:2px 2px 0 var(--ink)}[data-theme=artwork] #dp :is(.pc,.pq button){font-family:var(--sr);font-style:italic}
[data-theme=glass] #dp.cc:before{background:rgba(255,255,255,.74);inset:8px}[data-theme=glass] #dp.cc{-webkit-backdrop-filter:blur(9px) saturate(1.3);backdrop-filter:blur(9px) var(--lens,) saturate(1.3)!important}[data-theme=glass] #dp :is(.pd,.pc,.pq button){color:#022836;background:linear-gradient(rgba(255,255,255,.75),rgba(255,255,255,.25) 50%,rgba(255,255,255,.5));box-shadow:inset 0 0 0 1px rgba(255,255,255,.85),inset 1px 1.5px 1px #fff,0 2px 5px rgba(4,40,56,.16)}
[data-theme=glass] #dp .pd.out{background:none;box-shadow:none}[data-theme=glass] #dp .pd.today{box-shadow:inset 0 0 0 2px var(--pv),0 2px 5px rgba(4,40,56,.16)}[data-theme=glass] #dp :is(.pd.sel,.pc.on,.pq .ok){color:#fff;background:linear-gradient(rgba(14,108,130,.92),rgba(3,60,78,.95) 48%,rgba(6,80,100,.93));box-shadow:inset 0 0 0 1px rgba(255,255,255,.35),inset 1px 1.5px 1px rgba(255,255,255,.75),0 5px 12px -4px rgba(4,60,80,.8)}
/* GLASS: clear edges that bend the background, a frosted middle so text stays readable */
[data-theme=glass]{--f2:"Bricolage Grotesque",system-ui,"Noto Sans TC",sans-serif;--bg:#dcebef;--sf:rgba(255,255,255,.6);--ink:#062430;--mut:#1d3d49;--hair:rgba(6,36,48,.2);--soft:rgba(255,255,255,.5);--ac:#7a2f00;--onA:#fff;--red:#8c0f2c;--green:#0b6a80;--pv:#07536a;--pl:#07536a;color-scheme:light;
 --rim:inset 0 0 0 1px rgba(255,255,255,.6),inset 2px 2px 2px -1px #fff,inset -2px -2px 2px -1px rgba(255,255,255,.9),inset 0 10px 16px -10px rgba(255,255,255,.95),inset 0 -12px 18px -12px rgba(255,255,255,.75),inset 0 0 0 5px rgba(255,255,255,.1);--drop:0 18px 40px -12px rgba(4,40,56,.55),0 3px 8px rgba(4,40,56,.2)}
[data-theme=glass] :is(h1,h2,.nums b,.wk .d b,.brand,.kick,.pri,.sec,.ghost,.seg button,nav button){font-family:var(--f2);text-transform:none;letter-spacing:-.01em;font-weight:650}
[data-theme=glass] h1{font-weight:700;font-size:clamp(40px,6vw,74px);line-height:1;letter-spacing:-.035em}[data-theme=glass] h2{font-weight:700;letter-spacing:-.02em}[data-theme=glass] .nums b{font-weight:700;letter-spacing:-.05em}[data-theme=glass] :is(.brand,.kick){letter-spacing:.02em;font-size:13px;color:var(--pv)}
[data-theme=glass] :is(.tl,.list,.pn,.cc,#arena,.ht,.ch,main>p:not(:has(>button)),main>.add,main>.ln,header>div:first-child,h2:not(.cc h2,.sheet h2),.sheet){position:relative;isolation:isolate;background:linear-gradient(118deg,rgba(255,255,255,.42),rgba(255,255,255,.06) 24%,rgba(255,255,255,.06) 74%,rgba(255,255,255,.34))!important;border:0!important;-webkit-backdrop-filter:blur(3px) saturate(1.35);backdrop-filter:blur(3px) var(--lens,) saturate(1.35)!important;box-shadow:var(--rim),var(--drop)!important}
[data-theme=glass] :is(.tl,.list,.pn,.cc,#arena,.ht,.ch,main>p:not(:has(>button)),main>.add,main>.ln,header>div:first-child,h2:not(.cc h2,.sheet h2),.sheet):before{content:"";position:absolute;inset:13px;z-index:-1;border-radius:inherit;background:rgba(255,255,255,.4);filter:blur(9px);pointer-events:none}
[data-theme=glass] .sheet{position:absolute!important}[data-theme=glass] #main .ch{background:rgba(255,255,255,.5)!important}[data-theme=glass] .grid{background:rgba(255,255,255,.55)!important;border:0!important;box-shadow:var(--rim),var(--drop)!important;backdrop-filter:blur(14px) saturate(1.35)}
[data-theme=glass] :is(nav,.tools>.ghost,.tools .seg,.wk .d,.wk .nv){background:linear-gradient(rgba(255,255,255,.62),rgba(255,255,255,.34) 45%,rgba(255,255,255,.5));border:0;-webkit-backdrop-filter:blur(4px) saturate(1.5);backdrop-filter:blur(4px) var(--lens,) saturate(1.5);box-shadow:var(--rim),var(--drop)}
[data-theme=glass] :is(#orb span,#scn){background:linear-gradient(rgba(255,255,255,.62),rgba(255,255,255,.34) 45%,rgba(255,255,255,.5));border:0;-webkit-backdrop-filter:blur(4px) saturate(1.5);backdrop-filter:blur(4px) var(--lens,) saturate(1.5);box-shadow:var(--rim),var(--drop)}
[data-theme=glass] :is(nav button,.seg button){color:var(--ink)}[data-theme=glass] nav button.on{color:var(--ink)}
[data-theme=glass] :is(#pill,.seg button.on,.wk .d.on){background:rgba(255,255,255,.82);color:var(--ink);box-shadow:inset 0 0 0 1px #fff,0 3px 10px rgba(4,40,56,.24)}[data-theme=glass] #main .wk .d.on{background:rgba(255,255,255,.9);box-shadow:inset 0 0 0 2.5px var(--pv),0 3px 10px rgba(4,40,56,.24)}[data-theme=glass] .wk .d.on small{color:var(--mut)}[data-theme=glass] .wk .d.today b{color:var(--ac)}
[data-theme=glass] :is(.pri,#fab){background:linear-gradient(rgba(14,108,130,.84),rgba(3,60,78,.88) 48%,rgba(6,80,100,.86));color:#fff;border:0;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35),inset 1px 1.5px 1px rgba(255,255,255,.75),0 8px 20px -8px rgba(4,60,80,.8);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
[data-theme=glass] :is(input,select,.sec,.mh .ghost){background:rgba(255,255,255,.55);box-shadow:inset 0 0 0 1px rgba(6,36,48,.16)}[data-theme=glass] #main .gr input:not(:focus){background:none;box-shadow:none}[data-theme=glass] :is(input,select):focus{border-color:var(--pv)}
/* letters: big ones are cast glass (filter #ink), small ones smoked glass with a lit lower edge */
[data-theme=glass] body{text-shadow:0 1px 0 rgba(255,255,255,.75),0 0 1px rgba(255,255,255,.5)}[data-theme=glass] :is(.pri,#fab,#toast,.mday.today b,.mt.od){text-shadow:0 -1px 0 rgba(0,30,42,.45),0 1px 1px rgba(255,255,255,.25)}
[data-theme=glass] :is(.ic,.wk .d b){filter:url(#ink);text-shadow:none;color:#022f40;font-weight:800;display:inline-block}[data-theme=glass] .wk .d.today b{color:var(--ac)}[data-theme=glass] :is(h1,.nums b,.nx b){filter:url(#inkbig);font-weight:800;text-shadow:none;color:#034761}[data-theme=glass] h1{padding:4px 0 10px;background:none}[data-theme=glass] .nums .od b{color:#8f0526}[data-theme=glass] .nx b{font-family:var(--f2);letter-spacing:-.03em;padding-bottom:4px}[data-theme=glass] .nums b{margin-bottom:6px}
[data-theme=glass] :is(.tt,.mday b,nav button,.ghost,.sec,.seg button,.at time,.mg .w){color:#022836}[data-theme=glass] :is(.tt,.mday:not(.today) b,nav button,.at time,.mg .w,.brand,.kick,.nx span,.blk b){filter:url(#inkfine);text-shadow:none}[data-theme=glass] .mday:not(.out) b,[data-theme=glass] :is(.tt,.at time){font-weight:700}[data-theme=glass] .mday:not(.out):not(.today) b{color:#00121a;font-weight:800}[data-theme=glass] .dn .tt{color:var(--mut)}[data-theme=glass] .mday.today b{color:#fff}[data-theme=glass] :is(.blk,.chip,.mt:not(.od)){background:hsl(var(--c) 75% 82%/.55)}
[data-theme=glass] .gf2{border:0;border-radius:24px;box-shadow:0 0 0 12px rgba(255,255,255,.42),0 0 0 13px rgba(255,255,255,.95),0 24px 50px -10px rgba(4,40,56,.55)}[data-theme=glass] .gf2 canvas{border-radius:24px}[data-theme=glass] .mg{gap:5px;border:0}[data-theme=glass] .mg .w{border:0}[data-theme=glass] #main .mday{border:0;border-radius:14px;background:linear-gradient(rgba(255,255,255,.5),rgba(255,255,255,.12) 50%,rgba(255,255,255,.3));box-shadow:inset 0 0 0 1px rgba(255,255,255,.75),inset 1px 1.5px 1px #fff,0 2px 6px rgba(4,40,56,.16)}
[data-theme=glass] #main .mday:hover{background:rgba(255,255,255,.6)}[data-theme=glass] #main .mday.out{background:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.4)}[data-theme=glass] #main .mday.sel{background:rgba(255,255,255,.72);box-shadow:inset 0 0 0 2.5px var(--pv),inset 2px 4px 3px -1px #fff,0 6px 14px -4px rgba(4,40,56,.45)}
[data-theme=glass] .ck{border:0;background:linear-gradient(rgba(255,255,255,.85),rgba(255,255,255,.35));box-shadow:inset 0 0 0 1.5px var(--mut),inset 2px 2px 2px -1px #fff,0 1px 3px rgba(4,40,56,.25)}[data-theme=glass] .dn .ck{background:linear-gradient(rgba(22,128,152,.95),rgba(4,70,90,.95));box-shadow:inset 1px 1.5px 1px rgba(255,255,255,.7)}
[data-theme=glass] #orb:before,[data-theme=glass] #orb:after{content:"";position:absolute;inset:9%;border-radius:50%}
[data-theme=glass] #orb:before{background:linear-gradient(to top,rgba(24,190,214,.72) calc(var(--p,0)*86%),rgba(255,255,255,.75) calc(var(--p,0)*86% + 1px),rgba(255,255,255,.05) calc(var(--p,0)*86% + 5px));-webkit-backdrop-filter:blur(1px) saturate(1.3);backdrop-filter:var(--lens,) blur(1.6px) saturate(1.3);box-shadow:0 34px 60px -20px rgba(4,40,56,.65);transition:background .3s}
[data-theme=glass] #orb:after{background:radial-gradient(ellipse 34% 20% at 34% 20%,rgba(255,255,255,.95),transparent),radial-gradient(circle at 50% 50%,transparent 58%,rgba(255,255,255,.55) 70%),radial-gradient(ellipse 40% 12% at 62% 92%,rgba(255,255,255,.7),transparent);box-shadow:var(--rim)}[data-theme=glass] #orb span{z-index:1}[data-theme=glass] .mt{border-radius:6px}[data-theme=glass] :is(.blk,.chip){box-shadow:inset 0 0 0 1px rgba(255,255,255,.6)}
[data-theme=glass] #toast{background:rgba(6,36,48,.88);color:#fff}[data-theme=glass] :focus-visible{outline-color:var(--pv)}[data-theme=glass] .scrim{background:rgba(6,36,48,.35)}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){[data-theme=glass] :is(:is(.tl,.list,.pn,.cc,#arena,.ht,.ch,main>p:not(:has(>button)),main>.add,main>.ln,header>div:first-child,h2:not(.cc h2,.sheet h2),.sheet),nav,.tools>.ghost,.tools .seg,.wk .d){background:rgba(248,246,255,.93)!important}}
@media(prefers-reduced-transparency:reduce),(prefers-contrast:more){[data-theme=glass] :is(:is(.tl,.list,.pn,.cc,#arena,.ht,.ch,main>p:not(:has(>button)),main>.add,main>.ln,header>div:first-child,h2:not(.cc h2,.sheet h2),.sheet),.grid,nav,.tools>.ghost,.tools .seg,.wk .d,#scn){background:#f8f6ff!important;backdrop-filter:none!important}}
@media(max-width:820px){.hero{grid-template-columns:1fr}#scn{display:none}.grid{border:0!important;box-shadow:none!important}}
`;
document.head.insertAdjacentHTML('beforeend','<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Fraunces:ital,opsz,wght@0,9..144,500..800;1,9..144,500..800&family=JetBrains+Mono:wght@400..700&display=swap">');
const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
// Glass lettering: a see-through tint, a dark inner edge, light catching the bevel, a bright rim and a soft shadow.
const cast=(id,b,h,o,k)=>`<filter id="${id}" x="-5%" y="-20%" width="110%" height="150%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${b}" result="b"/><feComposite in="SourceGraphic" in2="SourceAlpha" operator="in" result="t0"/><feComponentTransfer in="t0" result="tint"><feFuncA type="linear" slope="${o}"/></feComponentTransfer>
<feComposite in="SourceGraphic" in2="b" operator="out" result="edge"/><feSpecularLighting in="b" surfaceScale="${h}" specularConstant="${1.25*k}" specularExponent="22" lighting-color="#fff" result="s0"><feDistantLight azimuth="236" elevation="48"/></feSpecularLighting><feComposite in="s0" in2="SourceAlpha" operator="in" result="shine"/>
<feSpecularLighting in="b" surfaceScale="${h}" specularConstant="${.8*k}" specularExponent="14" lighting-color="#bff3ff" result="s1"><feDistantLight azimuth="60" elevation="42"/></feSpecularLighting><feComposite in="s1" in2="SourceAlpha" operator="in" result="glow"/>
<feOffset in="SourceAlpha" dy="1" result="o1"/><feComposite in="o1" in2="SourceAlpha" operator="out" result="r0"/><feFlood flood-color="#fff" flood-opacity=".95"/><feComposite in2="r0" operator="in" result="rim"/><feGaussianBlur in="SourceAlpha" stdDeviation="${b*2}"/><feOffset dy="${b*2.4}" result="d0"/><feComposite in="d0" in2="SourceAlpha" operator="out" result="d1"/><feFlood flood-color="#04303f" flood-opacity=".32"/><feComposite in2="d1" operator="in" result="drop"/>
<feMerge><feMergeNode in="drop"/><feMergeNode in="tint"/><feMergeNode in="edge"/><feMergeNode in="glow"/><feMergeNode in="shine"/><feMergeNode in="rim"/></feMerge></filter>`;
document.body.insertAdjacentHTML('afterbegin','<svg width="0" height="0" style="position:absolute" aria-hidden="true">'+cast('ink',1.2,.9,.98,.7)+cast('inkfine',.7,.35,1,.26)+cast('inkbig',3.2,5.5,.86,.85)+'</svg><canvas id="gl"></canvas><canvas id="br"></canvas><canvas id="fx"></canvas><div id="scn"></div>');
const hb=document.querySelector('header>div');if(hb)hb.insertAdjacentHTML('afterbegin','<div class="brand">DUE SHEET</div>');
const g=$('#gl'),gl=g.getContext('webgl',{alpha:false,antialias:false}),fx=$('#fx'),c2=fx.getContext('2d'),br=$('#br'),b2=br.getContext('2d'),RM=matchMedia('(prefers-reduced-motion:reduce)').matches,
rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),CO={v:'#7257FF',p:'#FF4F87',c:'#FF7043',l:'#C5F467',y:'#35D9E8'},PAL={home:'vpy',cal:'yvl',stats:'lyv',game:'pcv',link:'vyp'},SC=Object.keys(PAL);
let tl=0,cw=[],Zz=0,Gg=0,db=[],dbd=0,fd=0,lx=0,ly=0,dbi=0,flip=0,last='',Pt=0,Pc=0,pulse=0,K=0,Hh=0,Xx=0,Dd=1,Qq=0,T=0,t0=performance.now(),dn=0,dpr=1,ps=[],rg=[],ok=0,U={},eg={h:0,x:0},m={x:innerWidth/2,y:innerHeight/2,tx:innerWidth/2,ty:innerHeight/2},cur=PAL.home.split('').map(k=>rgb(CO[k]));
if(gl){const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},p=gl.createProgram();
 gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);
 if(gl.getProgramParameter(p,gl.LINK_STATUS)){ok=1;gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);'R M T P K D X H Q Z G A B C O'.split(' ').forEach(n=>U[n]=gl.getUniformLocation(p,n))}}
// On a computer that stays too slow to keep up, the background is drawn with fewer pixels so it still moves and clicks still answer.
let ql=1,ft=[],bad=0;const born=performance.now(),slow=ms=>{if(performance.now()-born<1000||ql<.4||ft.push(ms)<10)return;ft.sort((a,b)=>a-b);bad=ft[5]>40?bad+1:0;if(bad>2){bad=0;if(ql<.7)unbend();ql*=.6;dpr=Math.min(devicePixelRatio||1,1.5)*ql;g.width=innerWidth*dpr;g.height=innerHeight*dpr;ok&&gl.viewport(0,0,g.width,g.height)}ft=[]};
const rs=()=>{dpr=Math.min(devicePixelRatio||1,1.5)*ql;g.width=innerWidth*dpr;g.height=innerHeight*dpr;fx.width=innerWidth;fx.height=innerHeight;br.width=innerWidth;br.height=innerHeight;ok&&gl.viewport(0,0,g.width,g.height)};rs();
addEventListener('resize',rs);addEventListener('pointermove',e=>{m.tx=e.clientX;m.ty=e.clientY;if(RM||!aw())return;const d=Math.hypot(e.clientX-lx,e.clientY-ly);
 if(d>12){db.push({x:e.clientX,y:e.clientY,r:(9+Math.random()*16)*(dn?1.8:1),c:DC[dbi++%6],l:1.2,t:0,a:Math.atan2(e.clientY-ly,e.clientX-lx)});lx=e.clientX;ly=e.clientY;if(db.length>380)db.shift()}});addEventListener('pointerdown',()=>dn=1);addEventListener('pointerup',()=>dn=0);
const glass=()=>document.documentElement.dataset.theme==='glass',aw=()=>document.documentElement.dataset.theme==='artwork',DC=['#7257FF','#FF4F87','#FF7043','#35D9E8','#C5F467','#1c1233'];
function paint(x,y,big){const cs=DC.concat(['#F7F2FF']);fd=110;
 for(let i=0;i<(big?230:95);i++){const a=Math.random()*6.283,s=250+Math.random()*(big?1200:700);ps.push({x,y,ox:x,oy:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-380,r:2+Math.random()*(big?9:6),c:cs[i%7],l:1,q:0,v:0,a:1})}
 rg.push({x,y,r:0,l:1,big,a:1,s:Math.random()*6});if(big)setTimeout(()=>rg.push({x,y,r:0,l:1,big,a:1,s:Math.random()*6}),160)}
function stroke(){const x0=Math.random()*innerWidth,y0=Math.random()*innerHeight,a=Math.random()*6.283,c=DC[Math.random()*6|0];
 for(let i=0;i<46;i++){const k=i/46,aa=a+Math.sin(k*5)*.9;db.push({x:x0+Math.cos(aa)*i*14+Math.sin(k*9)*30,y:y0+Math.sin(aa)*i*14+Math.cos(k*7)*30,r:10+12*Math.sin(k*3.14),c,l:1.8,a:aa,t:i*.03})}if(db.length>380)db=db.slice(-380)}
function curtain(){if(RM||!aw())return;fd=60;['#7257FF','#FF4F87','#FF7043'].forEach((c,i)=>setTimeout(()=>cw.push({x:-400,c,y:innerHeight*(.2+.3*i)}),i*110))}
setInterval(()=>{if(aw()&&!document.hidden&&!RM)stroke()},3800);
addEventListener('pointerdown',e=>{if(aw()&&!RM&&/^(BODY|HTML|MAIN)$/.test(e.target.tagName))paint(e.clientX,e.clientY,false)});
function burst(x,y,big){if(RM)return;if(aw())return paint(x,y,big);const cs=['#7257FF','#FF4F87','#FF7043','#C5F467','#35D9E8','#F7F2FF'];
 for(let i=0;i<(big?320:130);i++){const a=Math.random()*6.283,s=300+Math.random()*(big?1300:800);ps.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-450,r:3+Math.random()*5,c:cs[i%6],l:1,q:Math.random()*6,v:(Math.random()-.5)*.5})}
 rg.push({x,y,r:0,l:1,big});if(big)setTimeout(()=>rg.push({x,y,r:0,l:1,big}),180)}
function frame(now){requestAnimationFrame(frame);if(document.hidden||document.getElementById('adm')){t0=now;return} // the dashboard has its own background
 slow(now-t0);
 const dt=Math.min((now-t0)/1e3,.05),e=1-Math.pow(.001,dt);t0=now;T+=dt*(RM?.05:1);
 m.x+=(m.tx-m.x)*e*.6;m.y+=(m.ty-m.y)*e*.6;Pc+=(Pt-Pc)*e*.5;pulse*=Math.pow(.03,dt);K*=Math.pow(.03,dt);eg.h=Math.max(0,eg.h-dt);eg.x=Math.max(0,eg.x-dt);
 Hh+=((eg.h>0?1:0)-Hh)*e;Xx+=((dn||eg.x>0?1:0)-Xx)*e;Dd+=((document.documentElement.dataset.theme==='dark'?1:0)-Dd)*e;Zz+=((aw()?1:0)-Zz)*e;Gg+=((glass()?1:0)-Gg)*e;
 if(aw()){M.style.transform=`perspective(1600px) rotateX(${(-(m.y/innerHeight-.5)*1.4).toFixed(2)}deg) rotateY(${((m.x/innerWidth-.5)*1.8).toFixed(2)}deg)`;tl=1}else if(tl){M.style.transform='';tl=0}Qq+=(Math.max(SC.indexOf(tab),0)*.35-Qq)*e*.5;
 const pal=(PAL[tab]||'vpy').split('');if(flip)pal.reverse();pal.forEach((k,i)=>{const c=rgb(CO[k]);for(let j=0;j<3;j++)cur[i][j]+=(c[j]-cur[i][j])*e*.7});
 if(ok){const o=$('#orb');let O=[0,0,0,0];
  if(o&&glass()){o.style.setProperty('--p',Pc.toFixed(3))}else if(o&&tab==='home'){const b=o.getBoundingClientRect(),r=b.width/2*(.6+.4*Pc)*(1+.12*pulse+.015*Math.sin(T*1.7));O=[(b.left+b.width/2)*dpr,(innerHeight-b.top-b.height/2)*dpr,r*dpr,0]}
  gl.uniform2f(U.R,g.width,g.height);gl.uniform2f(U.M,m.x*dpr,(innerHeight-m.y)*dpr);
  [['T',T],['P',Pc],['K',K],['D',Dd],['X',Xx],['H',Hh],['Q',Qq],['Z',Zz],['G',Gg]].forEach(([n,v])=>gl.uniform1f(U[n],v));
  gl.uniform3fv(U.A,cur[0]);gl.uniform3fv(U.B,cur[1]);gl.uniform3fv(U.C,cur[2]);gl.uniform4fv(U.O,O);gl.drawArrays(gl.TRIANGLES,0,3)}
 if(db.length||dbd){b2.clearRect(0,0,br.width,br.height);db=db.filter(d=>d.t>0?(d.t-=dt,1):(d.l-=dt*.3)>0);dbd=db.length;
  db.forEach(d=>{if(d.t>0)return;b2.globalAlpha=.62*Math.min(d.l,1);b2.fillStyle=d.c;b2.beginPath();b2.ellipse(d.x,d.y,d.r*1.7,d.r*.8,d.a,0,6.283);b2.fill()});b2.globalAlpha=1}
 if(ps.length||rg.length||fd>0){if(aw()){c2.globalCompositeOperation='destination-out';c2.fillStyle='rgba(0,0,0,.07)';c2.fillRect(0,0,fx.width,fx.height);c2.globalCompositeOperation='source-over';fd--}else{c2.clearRect(0,0,fx.width,fx.height);fd=0}
  rg=rg.filter(r=>r.l>0);rg.forEach(r=>{r.r+=dt*(r.big?1900:1500);r.l-=dt*(r.big?.7:1);['#7257FF','#FF4F87','#35D9E8'].forEach((c,i)=>{c2.beginPath();c2.arc(r.x,r.y,Math.max(r.r-i*26,0),r.a?r.s+i*2:0,r.a?r.s+i*2+3.9:6.283);c2.lineCap="round";c2.strokeStyle=c;c2.lineWidth=2+(r.a?30:14)*Math.max(r.l,0);c2.globalAlpha=Math.max(r.l,0)*.8;c2.stroke()})});
  cw=cw.filter(w=>w.x<innerWidth+900);cw.forEach(w=>{w.x+=3800*dt;c2.beginPath();c2.moveTo(w.x-900,w.y+260);c2.lineTo(w.x,w.y-260);c2.lineCap='round';c2.lineWidth=250;c2.strokeStyle=w.c;c2.globalAlpha=.92;c2.stroke()});ps=ps.filter(p=>p.l>0&&p.y<fx.height+40);ps.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=1100*dt;p.vx*=Math.pow(.35,dt);p.l-=dt*.45;p.q+=p.v*dt*60;if(p.a){c2.beginPath();c2.moveTo(p.ox,p.oy);c2.lineTo(p.x,p.y);c2.lineCap="round";c2.lineWidth=p.r*2*Math.max(p.l,.3);c2.strokeStyle=p.c;c2.globalAlpha=.9;c2.stroke();p.ox=p.x;p.oy=p.y;return}
   c2.save();c2.translate(p.x,p.y);c2.rotate(p.q);c2.globalAlpha=Math.max(p.l,0);c2.fillStyle=p.c;c2.beginPath();c2.ellipse(0,0,p.r,p.r*.6,0,0,6.283);c2.fill();c2.restore()});
  c2.globalAlpha=1;if(!ps.length&&!rg.length&&fd<=0)c2.clearRect(0,0,fx.width,fx.height)}}
requestAnimationFrame(frame);
const hero=()=>{const now=new Date(),o=S.tasks.filter(k=>k.st==='todo'&&k.due),od=o.filter(k=>new Date(k.due)<now).length,td=o.filter(k=>same(k.due,now)&&new Date(k.due)>=now).length,
 nx=o.filter(k=>startBy(k)>now).sort((a,b)=>startBy(a)-startBy(b))[0],tt=S.tasks.filter(k=>k.st!=='inbox'&&k.due&&same(k.due,now)),dd=tt.filter(k=>k.st==='done').length;Pt=tt.length?dd/tt.length:0;
 return`<section class="hero"><div class="ht"><p class="kick">Make today count.</p><div class="nums"><div><b>${td}</b><span>due today</span></div><div class="${od?'od':''}"><b>${od}</b><span>overdue</span></div></div><div class="nx"><small>Next start-by</small><b>${nx?startBy(nx).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'—'}</b><span>${nx?esc(nx.t):'Nothing queued'}</span></div><button class="pri xl" onclick="openAdd()">+ New task</button></div><div id="orb" role="img" aria-label="${dd} of ${tt.length} tasks due today are done"><span>${dd}/${tt.length} done</span></div></section>`};
function celebrate(){const b=document.querySelector('.ck.just'),r=b?b.getBoundingClientRect():{left:innerWidth/2,top:innerHeight/2,width:0,height:0},n=new Date(),
 td=S.tasks.filter(k=>k.st!=='inbox'&&k.due&&same(k.due,n)),all=td.length&&td.every(k=>k.st==='done'),ds=S.tasks.filter(k=>k.doneAt).map(k=>k.doneAt).sort((a,b)=>b-a);
 let sk=1;while(sk<ds.length&&ds[sk-1]-ds[sk]<27e5)sk++;const ms=all||sk%5===0;burst(r.left+r.width/2,r.top+r.height/2,ms);pulse=1;K=ms?1:.35;if(ms)toast(all?'Everything due today is done ✦':sk+' in a row ✦')}
// Bends the background along the edge of each glass panel, like a thick pane. Only Chrome and Edge can do this; other browsers show the same glass without the bend.
let bend=!!window.chrome||/Chrom(e|ium)\//.test(navigator.userAgent),NSV='http://www.w3.org/2000/svg',lenses=new Map();let defs=null,lt=0;
function lensFor(w,h,rad,edge=34){const key=w+'x'+h+'x'+rad;if(lenses.has(key))return lenses.get(key);
 if(!defs){defs=document.createElementNS(NSV,'svg');defs.setAttribute('width',0);defs.setAttribute('height',0);defs.style.position='absolute';defs.setAttribute('aria-hidden','true');document.body.append(defs)}
 if(lenses.size>40){lenses.clear();defs.replaceChildren()}
 const q=2,W=Math.ceil(w/q),H=Math.ceil(h/q),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),im=x.createImageData(W,H),bez=Math.min(edge,h/2.2),R=Math.min(rad,w/2,h/2);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const px=(i+.5)*q-w/2,py=(j+.5)*q-h/2,ax=Math.abs(px)-(w/2-R),ay=Math.abs(py)-(h/2-R),l=Math.hypot(Math.max(ax,0),Math.max(ay,0)),d=R-l-Math.min(Math.max(ax,ay),0),k=d<bez?Math.pow(1-Math.max(d,0)/bez,2):0;
  let nx=0,ny=0;if(k){if(ax>0&&ay>0){nx=ax/l;ny=ay/l}else if(ax>ay)nx=1;else ny=1;nx*=Math.sign(px);ny*=Math.sign(py)}const o=(j*W+i)*4;im.data[o]=128-nx*k*127;im.data[o+1]=128-ny*k*127;im.data[o+2]=128;im.data[o+3]=255}
 x.putImageData(im,0,0);const id='lens'+lenses.size+'-'+(lt++),f=document.createElementNS(NSV,'filter');for(const[a,v]of Object.entries({id,filterUnits:'userSpaceOnUse',x:0,y:0,width:w,height:h,'color-interpolation-filters':'sRGB'}))f.setAttribute(a,v);
 f.innerHTML=`<feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${Math.round(bez*2.6)}" xChannelSelector="R" yChannelSelector="G"/>`;defs.append(f);const u=`url(#${id})`;lenses.set(key,u);return u}
function lens(){if(glass())document.querySelectorAll('h2').forEach(h=>{const t=h.firstChild;if(t&&t.nodeType===3&&t.data.trim()){const i=document.createElement('span');i.className='ic';h.replaceChild(i,t);i.append(t)}}); // only the heading's own words are cast glass, not the small count beside them
 if(!bend||!glass())return;document.querySelectorAll('nav,.tools .seg,.cc,.ht,.tl,.pn,.sheet,header>div:first-child').forEach(e=>{const w=e.offsetWidth,h=e.offsetHeight;if(w>20&&h>20&&h<1600)e.style.setProperty('--lens',lensFor(w,h,Math.round(parseFloat(getComputedStyle(e).borderTopLeftRadius)||0)))});const o=$('#orb');if(o){const w=Math.round(o.offsetWidth*.82);if(w>20)o.style.setProperty('--lens',lensFor(w,w,w/2,w/2.2))}}
// still slow with a simpler background: keep the glass, drop the bend
function unbend(){if(!bend||!glass())return;bend=false;document.querySelectorAll('[style*="--lens"]').forEach(e=>e.style.removeProperty('--lens'))}
window.DSLENS=lens;
let lz=0;addEventListener('resize',()=>{clearTimeout(lz);lz=setTimeout(lens,150)});if(document.fonts)document.fonts.ready.then(lens);
const _r=render,M=$('#main');
render=()=>{const j=JD;_r();if(tab==='home')M.insertAdjacentHTML('afterbegin',hero());
 if(tab!==last){last=tab;K=1;M.classList.add('fly');curtain()}
 const sg=$('#th');if(sg)sg.insertAdjacentHTML('beforeend',`<button class="${aw()?'on':''}" onclick="setTheme('artwork')">Artwork</button><button class="${glass()?'on':''}" onclick="setTheme('glass')">Glass</button>`);lens();
 const ab=document.querySelector('.tools .ghost');if(ab){ab.textContent=tab==='link'?'← Home':'Accounts';ab.onclick=()=>go(tab==='link'?'home':'link')}
 $('#scn').textContent=String(Math.max(SC.indexOf(tab),0)+1).padStart(2,'0')+' / '+(tab==='link'?'Accounts':(TABS.find(x=>x[0]===tab)||[0,''])[1]).toUpperCase();
 if(j)celebrate()};
let oc=0,ot=0;M.addEventListener('click',e=>{if(!e.target.closest('#orb'))return;const n=performance.now();oc=n-ot<2500?oc+1:1;ot=n;
 if(oc>=5){oc=0;eg.x=4;pulse=1;const b=$('#orb').getBoundingClientRect();burst(b.left+b.width/2,b.top+b.height/2,1);toast('The orb remembers.')}});
const kk=[38,38,40,40,37,39,37,39,66,65];let ki=0,tb='';
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.metaKey||e.ctrlKey)return;
 ki=e.keyCode===kk[ki]?ki+1:(e.keyCode===kk[0]?1:0);if(ki===kk.length){ki=0;eg.h=12;toast('Rainbow mode ✦')}
 tb=(tb+e.key).slice(-5).toLowerCase();if(tb==='prism'){flip=!flip;toast('Palette flipped')}
 if(e.key==='n'){e.preventDefault();openAdd()}const i=+e.key;if(i>=1&&i<=TABS.length)go(TABS[i-1][0])});
render();
})();
