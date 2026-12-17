/* VideoGPS orbit scene. Deterministic Canvas 2D: every frame is a function of the state passed to draw().
   The world is drawn in a 1600x900 logical frame. The planet's surface is the video; above it, in the order of the
   paper's overview figure, sit the Local Map (clips), the Relation Map (linked episodes) and the World Map
   (episodes in temporal order). The build order is Local, then World, then Relation: pass 1 builds upward
   (video -> Local, then Local -> World), pass 2 comes back down (World -> Relation). drawStack() draws the same hierarchy as an abstract stack of map planes. */
(function(root){
'use strict';
var TAU=Math.PI*2, CX=800, CY=2700, R=1950, TH=0.34;
var DUR=761, NCLIP=77, HH=58;
/* episode spans (seconds) of the recorded Navigable Video Map for VideoMME-v2 question 778-1 */
var EPS=[[0,60],[60,120],[120,170],[170,210],[210,270],[270,310],[310,360],[360,410],[410,460],[460,510],[510,550],[550,580],[580,630],[630,670],[670,720],[720,761]];
/* schematic relation links (episodes that share a series), listed right to left */
var LINKS=[[15,9],[14,8],[13,7],[10,6],[7,4],[6,3],[5,0],[3,1]];
var COL={teal:'45,212,191',blue:'96,165,250',rose:'251,113,133',green:'74,222,128',amber:'251,191,36',ink:'232,238,249',red:'248,113,113',slate:'148,163,184',violet:'196,151,222'};
var MONO='"JetBrains Mono",ui-monospace,Menlo,Consolas,monospace';
function rgba(c,a){return 'rgba('+COL[c]+','+a+')';}
function clamp(x,a,b){return x<a?a:x>b?b:x;}
function seg(x,a,b){return clamp((x-a)/(b-a),0,1);}
function sm(x){x=clamp(x,0,1);return x*x*(3-2*x);}
function lerp(a,b,t){return a+(b-a)*t;}
function bounce(x){x=clamp(x,0,1);var n=7.5625,d=2.75;
  if(x<1/d)return n*x*x;if(x<2/d){x-=1.5/d;return n*x*x+.75;}if(x<2.5/d){x-=2.25/d;return n*x*x+.9375;}x-=2.625/d;return n*x*x+.984375;}
function ang(u){return (u-.5)*2*TH;}
function P(u,h){var a=ang(u),r=R+h;return {x:CX+r*Math.sin(a),y:CY-r*Math.cos(a),a:a};}
/* a point at altitude h that sits straight above the surface point u on screen */
function above(u,h){var sn=clamp((R+20)/(R+h)*Math.sin(ang(u)),-1,1),a=Math.asin(sn),r=R+h;return {x:CX+r*sn,y:CY-r*Math.cos(a),a:a};}
function epU(k){return (EPS[k][0]+EPS[k][1])/2/DUR;}
/* layer altitudes above the surface; hk compresses the stack (hero) */
function layers(hk){var lt=29+15*hk;return {F0:5,F1:29,L0:lt,L1:lt+22,BR:lt+29,R:lt+22+52*hk,W:lt+22+139*hk,hk:hk};}

/* ---- assets ---- */
var IMG={thumb:[],clip:null,sat:null};
function img(src,cb){var i=new Image();i.decoding='async';i.onload=function(){i.ok=true;if(cb)cb();};i.src=src;return i;}
function load(base,cb){
  if(IMG.sat)return;
  for(var k=0;k<16;k++)IMG.thumb.push(img(base+'static/examples/tv-rankings/e'+(k<9?'0':'')+(k+1)+'.jpg',cb));
  IMG.clip=img(base+'static/examples/tv-rankings/clip-0036.jpg',cb);
  IMG.sat=img(base+'static/logos/videogps_satellite.png',cb);
}

/* ---- stars (seeded) ---- */
var STARS=[];(function(){var s=20270117;function rnd(){s=(s*1664525+1013904223)>>>0;return s/4294967296;}
  for(var i=0;i<260;i++)STARS.push({x:rnd(),y:Math.pow(rnd(),1.35),r:.5+rnd()*1.3,p:rnd()*TAU,w:.4+rnd()*1.6,c:rnd()});})();

function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function chip(ctx,x,y,text,col,alpha,align,size){
  if(alpha<=.01)return;size=size||15;ctx.save();ctx.globalAlpha*=alpha;ctx.font='600 '+size+'px '+MONO;
  var w=ctx.measureText(text).width+size*1.5,h=size*1.9,x0=align==='c'?x-w/2:align==='r'?x-w:x;
  rr(ctx,x0,y-h/2,w,h,h/2);ctx.fillStyle='rgba(5,9,20,.86)';ctx.fill();ctx.strokeStyle=rgba(col,.75);ctx.lineWidth=1.3;ctx.stroke();
  ctx.fillStyle=rgba(col,1);ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(text,x0+size*.75,y+1);ctx.restore();}
/* a name tag for the layer that is being built: its step number, then its name */
function tagChip(ctx,x,y,num,text,col,alpha,size,align,lo,hi){
  if(alpha<=.01)return;ctx.save();ctx.globalAlpha*=alpha;ctx.font='700 '+size+'px '+MONO;
  var tw=ctx.measureText(text).width,r=size*.72,h=size*1.9,w=tw+size*2.85,x0=align==='r'?x-w:align==='l'?x:x-w/2;
  if(lo!=null&&hi-lo>w)x0=clamp(x0,lo,hi-w);
  rr(ctx,x0,y-h/2,w,h,h/2);ctx.fillStyle='rgba(5,9,20,.92)';ctx.fill();ctx.strokeStyle=rgba(col,.9);ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle=rgba(col,1);ctx.beginPath();ctx.arc(x0+h/2,y,r,0,TAU);ctx.fill();
  ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#050a17';ctx.fillText(num,x0+h/2,y+size*.06);
  ctx.textAlign='left';ctx.fillStyle=rgba(col,1);ctx.fillText(text,x0+h/2+r+size*.45,y+size*.06);ctx.restore();}
/* a row of chevrons travelling along the radial line at u, upward (dir>0) or downward (dir<0) */
function chevrons(ctx,u,lo,hi,dir,t,col,alpha,n){
  if(alpha<=.01||hi-lo<8)return;n=n||Math.max(2,Math.round((hi-lo)/34));
  for(var j=0;j<n;j++){var ph=(j+(t*.9)%1)/n,h=dir>0?lerp(lo,hi,ph):lerp(hi,lo,ph),p=P(u,h),a=alpha*Math.sin(Math.PI*ph);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.strokeStyle='rgba('+col+','+a+')';ctx.lineWidth=2.4;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();if(dir>0){ctx.moveTo(-7,4);ctx.lineTo(0,-3.5);ctx.lineTo(7,4);}else{ctx.moveTo(-7,-4);ctx.lineTo(0,3.5);ctx.lineTo(7,-4);}ctx.stroke();ctx.restore();}}

function draw(ctx,vw,vh,st){
  var t=st.t||0,s=st.s||1,k=st.zoom||0,z=1+((st.zf||1.9)-1)*k,i,j,p,q,a,g;
  var fade=st.fade==null?1:st.fade, LV=layers(st.hk||1), satH=st.satH||LV.W+195, eff=s*z;
  var A0=-Math.PI/2+ang(0),A1=-Math.PI/2+ang(1);
  ctx.clearRect(0,0,vw,vh);
  /* sky */
  g=ctx.createLinearGradient(0,0,0,vh);g.addColorStop(0,'#040712');g.addColorStop(.6,'#070d1e');g.addColorStop(1,'#0a1430');ctx.fillStyle=g;ctx.fillRect(0,0,vw,vh);
  g=ctx.createRadialGradient(vw*.82,vh*.12,0,vw*.82,vh*.12,vw*.55);g.addColorStop(0,'rgba(56,112,250,.20)');g.addColorStop(1,'rgba(56,112,250,0)');ctx.fillStyle=g;ctx.fillRect(0,0,vw,vh);
  g=ctx.createRadialGradient(vw*.1,vh*.3,0,vw*.1,vh*.3,vw*.5);g.addColorStop(0,'rgba(20,184,166,.15)');g.addColorStop(1,'rgba(20,184,166,0)');ctx.fillStyle=g;ctx.fillRect(0,0,vw,vh);
  g=ctx.createRadialGradient(vw*.55,vh*.02,0,vw*.55,vh*.02,vw*.4);g.addColorStop(0,'rgba(168,85,247,.10)');g.addColorStop(1,'rgba(168,85,247,0)');ctx.fillStyle=g;ctx.fillRect(0,0,vw,vh);
  for(i=0;i<STARS.length;i++){p=STARS[i];a=(.35+.65*(.5+.5*Math.sin(t*p.w+p.p)))*(1-.55*p.y);
    ctx.fillStyle=p.c>.86?'rgba(153,246,228,'+a+')':p.c>.72?'rgba(191,219,254,'+a+')':'rgba(255,255,255,'+a+')';
    ctx.beginPath();ctx.arc(p.x*vw,p.y*vh*.92,p.r,0,TAU);ctx.fill();}
  var sp=(t%13)/1.1;if(sp<1){var sx=vw*(.92-.5*sp),sy=vh*(.05+.2*sp);g=ctx.createLinearGradient(sx,sy,sx+vw*.07,sy-vh*.028);g.addColorStop(0,'rgba(255,255,255,'+(.8*Math.sin(Math.PI*sp))+')');g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.strokeStyle=g;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+vw*.07,sy-vh*.028);ctx.stroke();}

  /* world transform (camera) */
  var F=P(st.focusU==null?.473:st.focusU,st.focusH==null?150:st.focusH), fx=lerp(CX,F.x,k), fy=lerp(CY-R,F.y,k),
      ax=lerp(st.cx,st.zx==null?st.cx:st.zx,k), ay=lerp(st.gy,st.ay==null?st.gy:st.ay,k);
  ctx.save();ctx.translate(ax,ay);ctx.scale(eff,eff);ctx.translate(-fx,-fy);

  /* orbit paths */
  ctx.setLineDash([3,11]);ctx.strokeStyle=rgba('slate',.22);ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(CX,CY,R+satH,-Math.PI/2-.62,-Math.PI/2+.62);ctx.stroke();
  for(i=0;i<2;i++){var oh=satH+150+i*170,ou=((t*(.013-.004*i)+.3+i*.45)%1.6)-.3;ctx.strokeStyle=rgba('slate',.12-.03*i);ctx.beginPath();ctx.arc(CX,CY,R+oh,-Math.PI/2-.62,-Math.PI/2+.62);ctx.stroke();
    q=P(i?1-ou:ou,oh);ctx.fillStyle=i?'rgba(191,219,254,.85)':'rgba(153,246,228,.9)';ctx.beginPath();ctx.arc(q.x,q.y,2.6,0,TAU);ctx.fill();ctx.fillStyle=i?'rgba(191,219,254,.16)':'rgba(153,246,228,.18)';ctx.beginPath();ctx.arc(q.x,q.y,9,0,TAU);ctx.fill();}
  ctx.setLineDash([]);

  /* planet */
  g=ctx.createRadialGradient(CX,CY,R-8,CX,CY,R+110);g.addColorStop(0,'rgba(45,212,191,.40)');g.addColorStop(.22,'rgba(56,150,250,.17)');g.addColorStop(1,'rgba(56,150,250,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(CX,CY,R+110,0,TAU);ctx.arc(CX,CY,R-8,0,TAU,true);ctx.fill();
  g=ctx.createRadialGradient(CX,CY,R-420,CX,CY,R);g.addColorStop(0,'#050a17');g.addColorStop(.72,'#081226');g.addColorStop(1,'#0f2647');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(CX,CY,R,0,TAU);ctx.fill();
  ctx.strokeStyle=rgba('blue',.075);ctx.lineWidth=1;
  for(i=1;i<7;i++){ctx.beginPath();ctx.arc(CX,CY,R-i*i*9,-Math.PI/2-.7,-Math.PI/2+.7);ctx.stroke();}
  for(i=-17;i<=17;i++){a=i*.04;ctx.beginPath();ctx.moveTo(CX+R*Math.sin(a),CY-R*Math.cos(a));ctx.lineTo(CX+(R-330)*Math.sin(a),CY-(R-330)*Math.cos(a));ctx.stroke();}
  ctx.strokeStyle='rgba(140,240,225,.6)';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(CX,CY,R,-Math.PI/2-.7,-Math.PI/2+.7);ctx.stroke();

  /* the video: a film strip on the surface */
  var scan=st.scan||0, hot=st.hotClip==null?-1:st.hotClip, hotA=st.hotA||0;
  ctx.beginPath();ctx.arc(CX,CY,R+LV.F1,A0,A1);ctx.arc(CX,CY,R+LV.F0,A1,A0,true);ctx.closePath();ctx.fillStyle='rgba(13,20,38,.94)';ctx.fill();ctx.strokeStyle=rgba('slate',.5);ctx.lineWidth=1;ctx.stroke();
  ctx.setLineDash([2.6,3.4]);ctx.strokeStyle='rgba(226,232,240,.5)';ctx.lineWidth=2.2;
  ctx.beginPath();ctx.arc(CX,CY,R+LV.F0+3.4,A0,A1);ctx.stroke();ctx.beginPath();ctx.arc(CX,CY,R+LV.F1-3.4,A0,A1);ctx.stroke();ctx.setLineDash([]);
  for(i=0;i<NCLIP;i++){var fa0=-Math.PI/2+ang((i+.1)/NCLIP),fa1=-Math.PI/2+ang((i+.9)/NCLIP);
    ctx.beginPath();ctx.arc(CX,CY,R+LV.F1-7,fa0,fa1);ctx.arc(CX,CY,R+LV.F0+7,fa1,fa0,true);ctx.closePath();
    ctx.fillStyle=i===hot&&hotA>0?rgba('amber',.35+.6*hotA):rgba('slate',.3);ctx.fill();}

  /* Local Map: each clip rises off the film as the pass reaches it */
  for(i=0;i<NCLIP;i++){var um=(i+.5)/NCLIP,m=(scan>=1?1:seg(scan,um-.014,um+.004))*fade;if(m<=0)continue;
    var a0=-Math.PI/2+ang((i+.13)/NCLIP),a1=-Math.PI/2+ang((i+.87)/NCLIP),lo=lerp(LV.F0+7,LV.L0,sm(m)),hi=lerp(LV.F1-7,LV.L1,sm(m));
    if(m<1){q=P(um,LV.F1-6);p=P(um,lo);ctx.strokeStyle=rgba('green',.55*m);ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(p.x,p.y);ctx.stroke();}
    ctx.beginPath();ctx.arc(CX,CY,R+hi,a0,a1);ctx.arc(CX,CY,R+lo,a1,a0,true);ctx.closePath();
    ctx.fillStyle='rgba('+Math.round(lerp(148,74,m))+','+Math.round(lerp(163,222,m))+','+Math.round(lerp(184,128,m))+','+lerp(.2,.66,m)+')';ctx.fill();
    if(scan<1&&scan>0){var d=Math.abs(um-scan);if(d<.035){ctx.fillStyle='rgba(255,255,255,'+(.75*(1-d/.035))+')';ctx.fill();}}
    if(st.rescan!=null){var d2=Math.abs(um-st.rescan);if(d2<.03){ctx.fillStyle='rgba(219,234,254,'+(.9*(1-d2/.03)*fade)+')';ctx.fill();}}
    if(i===hot&&hotA>0){ctx.fillStyle=rgba('amber',hotA);ctx.fill();ctx.strokeStyle=rgba('amber',hotA);ctx.lineWidth=2;ctx.stroke();}}

  /* World Map: clips are abstracted upward into episode cards, joined in temporal order */
  var world=st.world||0, cur=st.cur==null?-1:st.cur, curA=st.curA||0, vis=st.vis==null?-1:st.vis, visA=st.visA||0, AK=[];
  var ww=st.worldW||.28;for(i=0;i<16;i++){var w0=EPS[i][0]/DUR*(1-ww);AK.push(sm(seg(world,w0,w0+ww))*fade);}
  var wl=seg(world,.12,1)*fade;
  if(wl>0){ctx.strokeStyle=rgba('blue',.5*fade);ctx.lineWidth=2;ctx.beginPath();ctx.arc(CX,CY,R+LV.W,-Math.PI/2+ang(epU(0)),-Math.PI/2+ang(lerp(epU(0),epU(15),wl)));ctx.stroke();}
  for(i=0;i<16;i++){var ak=AK[i];if(ak<=.005)continue;
    var u0=EPS[i][0]/DUR,u1=EPS[i][1]/DUR,uc=(u0+u1)/2,h=lerp(LV.L0+11,LV.W,sm(ak)),w=(u1-u0)*2*TH*(R+LV.W)-10;
    /* the clips this episode covers */
    ctx.strokeStyle=rgba('blue',.6*ak);ctx.lineWidth=2;ctx.beginPath();ctx.arc(CX,CY,R+LV.BR,-Math.PI/2+ang(u0)+.0025,-Math.PI/2+ang(u1)-.0025);ctx.stroke();
    p=P(uc,h);var cs=Math.cos(p.a),sn=Math.sin(p.a),bl={x:p.x-w/2*cs-HH/2*sn,y:p.y-w/2*sn+HH/2*cs},br={x:p.x+w/2*cs-HH/2*sn,y:p.y+w/2*sn+HH/2*cs},f0=P(u0+.003,LV.BR),f1=P(u1-.003,LV.BR);
    if(h-HH/2>LV.BR+4){var live=ak<1?1:0,fa=(live?.2:.07)*ak;
      ctx.beginPath();ctx.moveTo(f0.x,f0.y);ctx.lineTo(bl.x,bl.y);ctx.lineTo(br.x,br.y);ctx.lineTo(f1.x,f1.y);ctx.closePath();
      g=ctx.createLinearGradient(f0.x,f0.y,bl.x,bl.y);g.addColorStop(0,rgba('green',fa));g.addColorStop(1,rgba('blue',fa*1.3));ctx.fillStyle=g;ctx.fill();
      ctx.strokeStyle=rgba('blue',(live?.5:.2)*ak);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(f0.x,f0.y);ctx.lineTo(bl.x,bl.y);ctx.moveTo(f1.x,f1.y);ctx.lineTo(br.x,br.y);ctx.stroke();
      if(live){for(j=0;j<3;j++){var pr=((t*.8+j/3+i*.17)%1),e0=P(lerp(u0,u1,.2+.3*j),LV.BR),e1={x:lerp(bl.x,br.x,.2+.3*j),y:lerp(bl.y,br.y,.2+.3*j)};
        ctx.fillStyle='rgba(191,219,254,'+(.95*Math.sin(Math.PI*pr))+')';ctx.beginPath();ctx.arc(lerp(e0.x,e1.x,pr),lerp(e0.y,e1.y,pr),2.4,0,TAU);ctx.fill();}}}
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.globalAlpha*=ak;
    var isCur=i===cur?curA:0,isVis=i===vis?visA:0;
    if(isCur>0){ctx.shadowColor=rgba('amber',.9);ctx.shadowBlur=26*isCur;}
    rr(ctx,-w/2,-HH/2,w,HH,7);ctx.fillStyle='#0b1428';ctx.fill();ctx.shadowBlur=0;
    ctx.save();rr(ctx,-w/2,-HH/2,w,HH,7);ctx.clip();
    var im=IMG.thumb[i];if(im&&im.ok){var sc=Math.max(w/im.width,HH/im.height),iw=im.width*sc,ih=im.height*sc;ctx.drawImage(im,-iw/2,-ih/2,iw,ih);
      ctx.fillStyle='rgba(5,9,20,'+lerp(.3,.0,Math.max(isCur,isVis*.5))+')';ctx.fillRect(-w/2,-HH/2,w,HH);}
    ctx.restore();
    rr(ctx,-w/2,-HH/2,w,HH,7);ctx.lineWidth=isCur>0?3:1.8;ctx.strokeStyle=isCur>0?rgba('amber',lerp(.8,1,isCur)):isVis>0?rgba('teal',.9):rgba('blue',.8);ctx.stroke();
    if(eff>=.42){var tg='E'+(i+1);ctx.font='600 11px '+MONO;var tw=ctx.measureText(tg).width+9;rr(ctx,-w/2+4,-HH/2+4,tw,15,4);ctx.fillStyle='rgba(5,9,20,.82)';ctx.fill();
      ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle=isCur>0?rgba('amber',1):rgba('blue',1);ctx.fillText(tg,-w/2+8.5,-HH/2+12);}
    ctx.restore();}
  for(i=0;i<15;i++){var dk=Math.min(AK[i],AK[i+1]);if(dk>.9){q=P(EPS[i][1]/DUR,LV.W);ctx.fillStyle='#0b1428';ctx.strokeStyle=rgba('blue',.9*fade);ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(q.x,q.y,3.2,0,TAU);ctx.fill();ctx.stroke();}}

  /* Relation Map: interpretation comes down from each World Map episode, then links related episodes */
  var rel=st.rel||0, relDim=st.relDim==null?1:st.relDim, RK=[], TR=[], ra=fade*relDim;
  for(i=0;i<16;i++){TR.push((1-epU(i))*.7);RK.push(rel>=1?1:seg(rel,TR[i],TR[i]+.16));}
  if(rel>0){ctx.save();ctx.lineCap='round';
    for(i=0;i<LINKS.length;i++){var L=LINKS[i],ua=epU(L[0]),ub=epU(L[1]),lf=rel>=1?1:sm(seg(rel,TR[L[0]]+.16,TR[L[1]]+.2));if(lf<=0)continue;
      var up=i%2===0,B=LV.hk*(up?Math.min(40,14+85*Math.abs(ua-ub)):-Math.min(32,12+70*Math.abs(ua-ub))),n=Math.max(2,Math.round(40*lf));
      ctx.beginPath();for(j=0;j<=n;j++){var tt=lf*j/n;q=P(lerp(ua,ub,tt),LV.R+B*Math.sin(Math.PI*tt));if(j)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);}
      ctx.shadowColor=rgba('rose',.9);ctx.shadowBlur=10;ctx.strokeStyle=rgba('rose',.82*ra);ctx.lineWidth=2;ctx.stroke();ctx.shadowBlur=0;
      if(lf>=1){var ph=(t*.22+i*.37)%1;q=P(lerp(ua,ub,ph),LV.R+B*Math.sin(Math.PI*ph));ctx.fillStyle='rgba(255,228,233,'+(.95*ra)+')';ctx.beginPath();ctx.arc(q.x,q.y,3,0,TAU);ctx.fill();}}
    for(i=0;i<16;i++){var rk=RK[i];if(rk<=0||AK[i]<.5)continue;var uc2=epU(i),sl=sm(seg(rk,0,.7)),pop=sm(seg(rk,.55,1)),hT=LV.W-HH/2-2,hB=LV.R+8;
      p=P(uc2,hT);q=P(uc2,lerp(hT,hB,sl));ctx.setLineDash([3,4]);ctx.strokeStyle=rgba('violet',.8*ra);ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.setLineDash([]);
      if(rk<1){ctx.fillStyle='rgba(255,236,244,'+ra+')';ctx.shadowColor=rgba('rose',1);ctx.shadowBlur=10;ctx.beginPath();ctx.arc(q.x,q.y,3.4,0,TAU);ctx.fill();ctx.shadowBlur=0;}
      else if(!st.still){var pd=(t*.3+i*.19)%1;q=P(uc2,lerp(hT,hB,pd));ctx.fillStyle='rgba(233,213,255,'+(.6*ra*Math.sin(Math.PI*pd))+')';ctx.beginPath();ctx.arc(q.x,q.y,2,0,TAU);ctx.fill();}
      if(pop>0){p=P(uc2,LV.R);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.scale(lerp(.4,1,pop),lerp(.4,1,pop));ctx.globalAlpha*=pop*fade*lerp(.55,1,relDim);
        rr(ctx,-13,-7,26,14,7);ctx.fillStyle='rgba(58,14,30,.95)';ctx.fill();ctx.strokeStyle=rgba('rose',.95);ctx.lineWidth=1.5;ctx.stroke();
        ctx.fillStyle=rgba('rose',1);ctx.beginPath();ctx.arc(-5,0,2.2,0,TAU);ctx.arc(5,0,2.2,0,TAU);ctx.fill();ctx.fillRect(-5,-.7,10,1.4);ctx.restore();}}
    ctx.restore();}

  /* layer labels along the left end of each layer */
  var lab=st.lab==null?1:st.lab;
  function label(h,text,col,al){if(al<=.01)return;var o=P(-.012,h);ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.a);ctx.globalAlpha*=al;ctx.font='600 13px '+MONO;ctx.textAlign='right';ctx.textBaseline='middle';ctx.fillStyle=rgba(col,.95);ctx.fillText(text,0,0);ctx.restore();}
  label((LV.F0+LV.F1)/2,'VIDEO','slate',lab*fade);
  label((LV.L0+LV.L1)/2,'LOCAL MAP','green',lab*sm(seg(scan,.02,.12))*fade);
  label(LV.R,'RELATION MAP','rose',lab*sm(seg(rel,.05,.3))*fade);
  label(LV.W,'WORLD MAP','blue',lab*sm(seg(world,.05,.3))*fade);

  /* retrieval: every retry lands next to the last one */
  var retr=st.retr||0;
  if(retr>0){var rA=st.retrA==null?1:st.retrA, us=[.300,.318,.287], lb=['query','retry 1','retry 2'];
    for(i=0;i<3;i++){var fr=sm(seg(retr,.08+i*.27,.3+i*.27));if(fr<=0)continue;p=P(us[i],17);q=P(us[i],17+lerp(260,0,fr));
      ctx.strokeStyle=rgba('red',.55*rA);ctx.lineWidth=1.4;ctx.setLineDash([4,6]);ctx.beginPath();ctx.moveTo(P(us[i],290).x,P(us[i],290).y);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.setLineDash([]);
      if(fr>=1){for(var r2=0;r2<2;r2++){var rp=((t*.6+i*.31+r2*.5)%1);ctx.strokeStyle=rgba('red',(1-rp)*.8*rA);ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,8+rp*34,0,TAU);ctx.stroke();}}
      ctx.fillStyle=rgba('red',rA);ctx.beginPath();ctx.arc(q.x,q.y,6,0,TAU);ctx.fill();
      chip(ctx,P(us[i],300+i*34).x,P(us[i],300+i*34).y,lb[i],'red',fr*rA,'c',14);}
    var fm=sm(seg(retr,.75,1));if(fm>0){p=P(.69,96);ctx.save();ctx.globalAlpha*=fm*rA;ctx.setLineDash([5,6]);ctx.strokeStyle=rgba('amber',.9);ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,34+3*Math.sin(t*2),0,TAU);ctx.stroke();ctx.setLineDash([]);
      ctx.font='700 30px '+MONO;ctx.fillStyle=rgba('amber',1);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',p.x,p.y+2);ctx.restore();
      chip(ctx,p.x,p.y-62,'missing evidence','amber',fm*rA,'c',14);}}

  /* satellite, beam and the direction of the current pass */
  var satA=st.satA==null?1:st.satA;
  if(satA>0){var su=st.satU==null?.5:st.satU, bob=6*Math.sin(t*1.3), S=above(su,satH+bob), beam=(st.beam||0)*satA, bh=st.beamH==null?LV.F1:st.beamH, bw=st.beamW==null?.02:st.beamW, sw=st.satW||150, bc=st.beamCol||'teal';
    if(beam>0){var b0=P(su-bw,bh),b1=P(su+bw,bh),top=above(su,satH+bob-sw*.3);
      g=ctx.createLinearGradient(top.x,top.y,(b0.x+b1.x)/2,(b0.y+b1.y)/2);g.addColorStop(0,rgba(bc,.03));g.addColorStop(1,rgba(bc,.36*beam));
      ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(top.x,top.y);ctx.lineTo(b0.x,b0.y);ctx.lineTo(b1.x,b1.y);ctx.closePath();ctx.fill();
      ctx.strokeStyle=rgba(bc,.95*beam);ctx.lineWidth=3;ctx.shadowColor=rgba(bc,1);ctx.shadowBlur=14;ctx.beginPath();ctx.moveTo(b0.x,b0.y);ctx.lineTo(b1.x,b1.y);ctx.stroke();ctx.shadowBlur=0;
      for(i=0;i<3;i++){var pw2=((t*.55+i/3)%1);ctx.strokeStyle=rgba(bc,(1-pw2)*.6*beam);ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(S.x,S.y,sw*.4+pw2*sw*.47,Math.PI/2+S.a-.5,Math.PI/2+S.a+.5);ctx.stroke();}
      var fl=st.flow||0;if(fl)chevrons(ctx,su,st.flowLo==null?LV.F1+4:st.flowLo,st.flowHi==null?LV.L1+30:st.flowHi,fl,t,fl>0?'204,251,241':'255,228,233',beam*Math.abs(fl));}
    ctx.save();ctx.translate(S.x,S.y);ctx.rotate(S.a+.05*Math.sin(t*.9));ctx.globalAlpha*=satA;
    g=ctx.createRadialGradient(0,0,sw*.07,0,0,sw*.8);g.addColorStop(0,'rgba(94,234,212,.28)');g.addColorStop(1,'rgba(94,234,212,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,sw*.8,0,TAU);ctx.fill();
    var si=IMG.sat;if(si&&si.ok){var sh=sw*si.height/si.width;ctx.drawImage(si,-sw/2,-sh/2,sw,sh);}
    else{ctx.fillStyle='#cbd5e1';rr(ctx,-22,-18,44,36,8);ctx.fill();ctx.fillStyle='#60a5fa';ctx.fillRect(-70,-12,40,24);ctx.fillRect(30,-12,40,24);}
    ctx.restore();
    /* what this pass is building, named under the satellite (only where it can be read) */
    var tg2=st.tag;if(tg2&&tg2.a>.01){var room=satH-sw*.3-5-(LV.W+HH/2+3),ts=Math.min(13*clamp(.9/eff,1,1.7),room/1.9),xl=fx+(8-ax)/eff,xh=fx+(vw-8-ax)/eff,tp;
      if(ts*eff>=8.4){tp=above(su,satH-sw*.3-5-ts*.95);tagChip(ctx,tp.x,tp.y,tg2.n,tg2.text,tg2.col,tg2.a*satA*fade,ts,'c',xl,xh);}
      /* no room under the satellite (short windows): the tag trails beside it instead */
      else if(eff>=.3){ts=10.5/eff;tp=above(su,satH);var dr=tg2.dir<0?-1:1;tagChip(ctx,tp.x-dr*(sw*.5+10),tp.y,tg2.n,tg2.text,tg2.col,tg2.a*satA*fade,ts,dr>0?'r':'l',xl,xh);}}}

  /* agents: one pin marks the current position on the World Map */
  var anchor=st.anchor||0, nav=st.nav||0, e7=epU(6), e8=epU(7), HP=LV.W+HH/2+6;
  if(anchor>0){var agA=st.agentA==null?1:st.agentA, un=lerp(e7,e8,nav), hn=HP+38*Math.sin(Math.PI*nav), drop=(1-bounce(anchor))*190;
    if(nav>0){ctx.save();ctx.lineCap='round';ctx.strokeStyle=rgba('teal',.95*agA);ctx.lineWidth=3;ctx.shadowColor=rgba('teal',1);ctx.shadowBlur=12;ctx.setLineDash([9,8]);ctx.lineDashOffset=-t*26;
      ctx.beginPath();for(i=0;i<=24;i++){var tn=nav*i/24;q=P(lerp(e7,e8,tn),HP+38*Math.sin(Math.PI*tn));if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);}ctx.stroke();ctx.restore();
      q=P(e7,HP);ctx.fillStyle=rgba('teal',agA);ctx.beginPath();ctx.arc(q.x,q.y,5,0,TAU);ctx.fill();ctx.strokeStyle='rgba(5,9,20,.9)';ctx.lineWidth=2;ctx.stroke();}
    p=P(un,hn+drop);
    if(anchor>=1){var pp=(t*.7)%1,base=P(un,hn);ctx.strokeStyle=rgba('teal',(1-pp)*.75*agA);ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(base.x,base.y,10+pp*30,(10+pp*30)*.42,base.a,0,TAU);ctx.stroke();}
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.globalAlpha*=agA*seg(anchor,0,.15);ctx.shadowColor=rgba('teal',1);ctx.shadowBlur=18;
    ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-5,-9,-17,-18,-17,-31);ctx.arc(0,-31,17,Math.PI,0);ctx.bezierCurveTo(17,-18,5,-9,0,0);ctx.closePath();
    g=ctx.createLinearGradient(0,-48,0,0);g.addColorStop(0,'#5eead4');g.addColorStop(1,'#0d9488');ctx.fillStyle=g;ctx.fill();ctx.shadowBlur=0;
    ctx.fillStyle='#04121a';ctx.beginPath();ctx.arc(0,-31,6.5,0,TAU);ctx.fill();ctx.restore();
    var cp=P(un,hn+70);
    chip(ctx,cp.x,cp.y-(st.chipLift||0),nav>.02?(nav>=1?'NAVIGATION AGENT · now at E8':'NAVIGATION AGENT · temporal → next'):'ANCHOR AGENT · start at E7','teal',agA*seg(anchor,.75,1)*(1-(st.chipHide||0)),'c',13);}

  /* visual inspection: descend World -> Relation -> Local -> source frames, then read the frame */
  var ins=st.inspect||0;
  if(ins>0){var cu=(36+.5)/NCLIP, dd=sm(seg(ins,0,.22)), fz=sm(seg(ins,.2,.5)), pw=264, ph2=148.5, pc=P(.478,LV.W+155), px=pc.x-pw/2, py=pc.y-ph2/2;
    var path=[P(e8,LV.W-HH/2),P(e8,LV.R),P(cu,LV.L1+3),P(cu,(LV.F0+LV.F1)/2)],len=[0],tot=0;
    for(i=1;i<path.length;i++){tot+=Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y);len.push(tot);}
    var dl=dd*tot,hd=path[0];ctx.save();ctx.lineCap='round';ctx.strokeStyle=rgba('amber',.9);ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.shadowColor=rgba('amber',1);ctx.shadowBlur=8;ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);
    for(i=1;i<path.length;i++){if(dl>=len[i]){ctx.lineTo(path[i].x,path[i].y);hd=path[i];}else if(dl>len[i-1]){var fq=(dl-len[i-1])/(len[i]-len[i-1]);hd={x:lerp(path[i-1].x,path[i].x,fq),y:lerp(path[i-1].y,path[i].y,fq)};ctx.lineTo(hd.x,hd.y);break;}}
    ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#fff7d6';ctx.beginPath();ctx.arc(hd.x,hd.y,4.2,0,TAU);ctx.fill();ctx.restore();
    if(dd>0&&dd<1)chevrons(ctx,e8,LV.R+12,LV.W-HH/2-6,-1,t,'254,243,199',.9,2);
    var c0=path[3];
    if(fz>0){ctx.save();ctx.globalAlpha*=fz;
      ctx.strokeStyle=rgba('amber',.45);ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(c0.x,c0.y);ctx.lineTo(px,py+ph2);ctx.moveTo(c0.x,c0.y);ctx.lineTo(px+pw,py+ph2);ctx.stroke();
      var cxp=px+pw/2,cyp=py+ph2/2,zs=lerp(.25,1,sm(fz));ctx.translate(cxp,cyp);ctx.scale(zs,zs);ctx.translate(-cxp,-cyp);
      ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=30;rr(ctx,px,py,pw,ph2,8);ctx.fillStyle='#0b1220';ctx.fill();ctx.shadowBlur=0;
      ctx.save();rr(ctx,px,py,pw,ph2,8);ctx.clip();if(IMG.clip&&IMG.clip.ok)ctx.drawImage(IMG.clip,px,py,pw,ph2);
      var sl2=seg(ins,.45,.72);if(sl2>0&&sl2<1){var sy2=py+ph2*sl2;g=ctx.createLinearGradient(0,sy2-26,0,sy2);g.addColorStop(0,rgba('amber',0));g.addColorStop(1,rgba('amber',.38));ctx.fillStyle=g;ctx.fillRect(px,sy2-26,pw,26);ctx.fillStyle=rgba('amber',1);ctx.fillRect(px,sy2-1,pw,2);}
      var lk=sm(seg(ins,.72,.86));if(lk>0){ctx.fillStyle='rgba(5,9,20,'+(.5*lk)+')';ctx.fillRect(px,py,pw,ph2*.765);ctx.fillRect(px+pw*.49,py+ph2*.765,pw*.51,ph2*.235);}
      ctx.restore();
      rr(ctx,px,py,pw,ph2,8);ctx.strokeStyle=rgba('amber',.95);ctx.lineWidth=2;ctx.stroke();
      if(lk>0){var bx=px+2,by=py+ph2*.772,bw2=pw*.485,bh2=ph2*.078,e=lerp(10,0,lk);ctx.strokeStyle=rgba('green',lk);ctx.lineWidth=2.4;ctx.shadowColor=rgba('green',1);ctx.shadowBlur=10;ctx.strokeRect(bx-e,by-e,bw2+2*e,bh2+2*e);ctx.shadowBlur=0;}
      ctx.restore();
      chip(ctx,pc.x,py-17,'VISUAL-INSPECTION AGENT · clip 0036 · 11 frames','amber',fz,'c',11.5);}
    var an=st.answer||0;if(an>0)chip(ctx,pc.x,py+ph2+19-(1-sm(an))*8,'ANSWER  E · The Walking Dead  ✓','green',sm(an),'c',13);}
  ctx.restore();
  if(st.inset)drawStack(ctx,st,st.inset);
}

/* ---- the Navigable Video Map as an abstract stack of map planes (as in the paper's overview figure):
        video at the bottom, then Local, Relation and World Map; pass 1 climbs the left side, pass 2 comes down the right ---- */
function drawStack(ctx,st,b){
  var al=b.a==null?1:b.a;if(al<=.01)return;
  var t=st.t||0,fade=st.fade==null?1:st.fade,u=Math.min(b.w/270,b.h/292),W=206*u,dy=54*u,i,j,g;
  var e1x=.70*W,e1y=.085*W,e2x=.30*W,e2y=-.15*W,ox=b.x+(b.w-W)/2,y0=b.y+(b.h-292*u)/2+62*u+.15*W;
  var scan=(st.scan||0)*fade,world=(st.world||0)*fade,rel=(st.rel||0)*fade;
  function PL(pl,a,c){return {x:ox+a*e1x+c*e2x,y:y0+pl*dy+a*e1y+c*e2y};}
  function quad(pl,a0,c0,a1,c1){var p=PL(pl,a0,c0);ctx.beginPath();ctx.moveTo(p.x,p.y);p=PL(pl,a1,c0);ctx.lineTo(p.x,p.y);p=PL(pl,a1,c1);ctx.lineTo(p.x,p.y);p=PL(pl,a0,c1);ctx.lineTo(p.x,p.y);ctx.closePath();}
  ctx.save();ctx.globalAlpha*=al;ctx.lineJoin='round';
  if(b.bg!==false){rr(ctx,b.x,b.y,b.w,b.h,14*u);ctx.fillStyle='rgba(6,11,24,.6)';ctx.fill();ctx.strokeStyle=rgba('slate',.18);ctx.lineWidth=1;ctx.stroke();}
  ctx.font='600 '+(9*u)+'px '+MONO;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=rgba('slate',.9);ctx.fillText('NAVIGABLE VIDEO MAP',b.x+b.w/2,b.y+(b.h-292*u)/2+13*u);
  var on=[sm(seg(world,0,.25)),sm(seg(rel,0,.25)),sm(seg(scan,0,.2)),1],cols=['blue','rose','green','slate'],names=['WORLD MAP','RELATION MAP','LOCAL MAP','VIDEO'];
  var WN=[[.1,.56],[.3,.4],[.5,.62],[.7,.42],[.9,.56]],LN=[.1,.26,.42,.58,.74,.9];
  /* planes, bottom to top */
  for(i=3;i>=0;i--){var o=on[i];quad(i,0,0,1,1);
    g=ctx.createLinearGradient(ox,y0+i*dy+e2y,ox,y0+i*dy+e1y);g.addColorStop(0,rgba(cols[i],.10+.20*o));g.addColorStop(1,rgba(cols[i],.04+.10*o));ctx.fillStyle=g;ctx.fill();
    ctx.setLineDash(o<.5?[3*u,3*u]:[]);ctx.strokeStyle=rgba(cols[i],.3+.6*o);ctx.lineWidth=1.3*u;ctx.stroke();ctx.setLineDash([]);
    ctx.strokeStyle=rgba(cols[i],.07+.1*o);ctx.lineWidth=1;ctx.beginPath();
    for(j=1;j<4;j++){var p0=PL(i,j/4,0),p1=PL(i,j/4,1);ctx.moveTo(p0.x,p0.y);ctx.lineTo(p1.x,p1.y);p0=PL(i,0,j/4);p1=PL(i,1,j/4);ctx.moveTo(p0.x,p0.y);ctx.lineTo(p1.x,p1.y);}ctx.stroke();
    var lp=PL(i,.1,0);ctx.save();ctx.translate(lp.x,lp.y+8.5*u);ctx.rotate(Math.atan2(e1y,e1x));ctx.font='600 '+(8.6*u)+'px '+MONO;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle=rgba(cols[i],.5+.5*o);ctx.fillText(names[i],0,0);ctx.restore();}
  /* video: a film strip */
  quad(3,.05,.3,.95,.7);ctx.fillStyle='rgba(13,20,38,.95)';ctx.fill();ctx.strokeStyle=rgba('slate',.7);ctx.lineWidth=1*u;ctx.stroke();
  ctx.setLineDash([2*u,2*u]);ctx.strokeStyle='rgba(226,232,240,.6)';ctx.lineWidth=1.6*u;
  var q0=PL(3,.07,.36),q1=PL(3,.93,.36);ctx.beginPath();ctx.moveTo(q0.x,q0.y);ctx.lineTo(q1.x,q1.y);q0=PL(3,.07,.64);q1=PL(3,.93,.64);ctx.moveTo(q0.x,q0.y);ctx.lineTo(q1.x,q1.y);ctx.stroke();ctx.setLineDash([]);
  var ins=st.inspect||0,dd=sm(seg(ins,0,.22));
  for(j=0;j<8;j++){quad(3,.08+j*.105,.43,.08+j*.105+.085,.57);ctx.fillStyle=(j===6&&dd>=1)?rgba('amber',.95):rgba('slate',.4);ctx.fill();}
  /* Local Map: clips along the video */
  var lv=[];for(j=0;j<6;j++)lv.push(seg(scan,j/6*.85,j/6*.85+.14));
  ctx.strokeStyle=rgba('green',.7);ctx.lineWidth=1.3*u;ctx.beginPath();for(j=0;j<6;j++){var lq=PL(2,LN[j],.5);if(lv[j]<=0)break;if(j)ctx.lineTo(lq.x,lq.y);else ctx.moveTo(lq.x,lq.y);}ctx.stroke();
  for(j=0;j<6;j++){if(lv[j]<=0)continue;var ln=PL(2,LN[j],.5),lf0=PL(3,.08+(j+1)*.105+.04,.5);
    ctx.setLineDash([1.5*u,2.5*u]);ctx.strokeStyle=rgba('green',.5*lv[j]);ctx.lineWidth=1*u;ctx.beginPath();ctx.moveTo(lf0.x,lf0.y);ctx.lineTo(ln.x,lerp(lf0.y,ln.y,lv[j]));ctx.stroke();ctx.setLineDash([]);
    ctx.globalAlpha=al*lv[j];rr(ctx,ln.x-5*u,ln.y-3.6*u,10*u,7.2*u,2*u);ctx.fillStyle=(j===4&&dd>=.75)?rgba('amber',1):rgba('green',.95);ctx.fill();ctx.strokeStyle='rgba(5,9,20,.8)';ctx.lineWidth=1;ctx.stroke();ctx.globalAlpha=al;}
  /* abstraction: Local -> World (rising, dotted) */
  var wv=[];for(j=0;j<5;j++)wv.push(seg(world,j/5*.8,j/5*.8+.22));
  for(j=0;j<5;j+=2){if(wv[j]<=0)continue;var la=PL(2,LN[j===0?0:j===2?2:5],.5),wa=PL(0,WN[j][0],WN[j][1]);
    ctx.setLineDash([1.5*u,3*u]);ctx.strokeStyle=rgba('teal',.75);ctx.lineWidth=1.3*u;ctx.beginPath();ctx.moveTo(la.x,la.y-4*u);ctx.lineTo(lerp(la.x,wa.x,wv[j]),lerp(la.y-4*u,wa.y,wv[j]));ctx.stroke();ctx.setLineDash([]);
    if(world<1){var pu=(t*.7+j*.2)%1;ctx.fillStyle='rgba(204,251,241,'+(.9*Math.sin(Math.PI*pu)*wv[j])+')';ctx.beginPath();ctx.arc(lerp(la.x,wa.x,pu*wv[j]),lerp(la.y-4*u,wa.y,pu*wv[j]),1.9*u,0,TAU);ctx.fill();}}
  /* World Map: episodes joined in temporal order */
  ctx.strokeStyle=rgba('blue',.95);ctx.lineWidth=1.8*u;ctx.beginPath();var wp=world*4;
  for(j=0;j<5;j++){var wq=PL(0,WN[j][0],WN[j][1]);if(j===0)ctx.moveTo(wq.x,wq.y);else if(wp>=j)ctx.lineTo(wq.x,wq.y);else if(wp>j-1){var wr=PL(0,WN[j-1][0],WN[j-1][1]);ctx.lineTo(lerp(wr.x,wq.x,wp-j+1),lerp(wr.y,wq.y,wp-j+1));break;}else break;}
  if(world>0)ctx.stroke();
  for(j=0;j<5;j++){if(wv[j]<=0)continue;var wn=PL(0,WN[j][0],WN[j][1]);ctx.globalAlpha=al*sm(wv[j]);ctx.fillStyle='#0b1428';ctx.strokeStyle=rgba('blue',1);ctx.lineWidth=1.6*u;ctx.beginPath();ctx.arc(wn.x,wn.y,3.4*u,0,TAU);ctx.fill();ctx.stroke();ctx.globalAlpha=al;}
  /* interpretation: World -> Relation (descending, dashed), then links between related episodes */
  var rv=[];for(j=0;j<5;j++)rv.push(rel>=1?1:seg(rel,(4-j)/5*.75,(4-j)/5*.75+.2));
  var RL=[[4,2],[3,1],[2,0]];
  for(i=0;i<RL.length;i++){var lf=rel>=1?1:sm(seg(rel,(4-RL[i][1])/5*.75+.1,(4-RL[i][1])/5*.75+.25));if(lf<=0)continue;
    var ra=PL(1,WN[RL[i][0]][0],WN[RL[i][0]][1]),rb=PL(1,WN[RL[i][1]][0],WN[RL[i][1]][1]),mx=(ra.x+rb.x)/2,my=(ra.y+rb.y)/2-(i===1?-9:11)*u,ex=lerp(ra.x,rb.x,lf),ey=lerp(ra.y,rb.y,lf);
    ctx.strokeStyle=rgba('rose',.95);ctx.lineWidth=1.5*u;ctx.beginPath();ctx.moveTo(ra.x,ra.y);ctx.quadraticCurveTo(lerp(ra.x,mx,lf),lerp(ra.y,my,lf),ex,ey);ctx.stroke();
    if(lf>=1){var an=Math.atan2(rb.y-my,rb.x-mx);ctx.fillStyle=rgba('rose',1);ctx.beginPath();ctx.moveTo(rb.x,rb.y);ctx.lineTo(rb.x-9*u*Math.cos(an-.45),rb.y-9*u*Math.sin(an-.45));ctx.lineTo(rb.x-9*u*Math.cos(an+.45),rb.y-9*u*Math.sin(an+.45));ctx.closePath();ctx.fill();}}
  for(j=0;j<5;j++){if(rv[j]<=0)continue;var wt=PL(0,WN[j][0],WN[j][1]),rn=PL(1,WN[j][0],WN[j][1]),sl=sm(seg(rv[j],0,.7)),pop=sm(seg(rv[j],.55,1));
    if(j%2===1||j===4){ctx.setLineDash([3*u,2.5*u]);ctx.strokeStyle=rgba('violet',.9);ctx.lineWidth=1.3*u;ctx.beginPath();ctx.moveTo(wt.x,wt.y+4*u);ctx.lineTo(wt.x,lerp(wt.y+4*u,rn.y-4*u,sl));ctx.stroke();ctx.setLineDash([]);
      var pd=rv[j]<1?sl:(t*.5+j*.23)%1;ctx.fillStyle='rgba(255,236,244,'+(rv[j]<1?1:.8*Math.sin(Math.PI*pd))+')';ctx.beginPath();ctx.arc(wt.x,lerp(wt.y+4*u,rn.y-4*u,pd),1.9*u,0,TAU);ctx.fill();}
    if(pop>0){ctx.globalAlpha=al*pop;rr(ctx,rn.x-5.5*u,rn.y-3.8*u,11*u,7.6*u,2.4*u);ctx.fillStyle='rgba(58,14,30,.96)';ctx.fill();ctx.strokeStyle=rgba('rose',1);ctx.lineWidth=1.3*u;ctx.stroke();ctx.globalAlpha=al;}}
  /* the passes: 1-2 climb the left side (abstraction), 3 comes down the right (interpretation) */
  function swoosh(x0,yA,x1,yB,bx,c0,c1,state,dir,num){
    var a2=state===0?.22:state===1?1:.72,mx2=(x0+x1)/2+bx,my2=(yA+yB)/2;
    g=ctx.createLinearGradient(0,yA,0,yB);g.addColorStop(0,rgba(c0,a2));g.addColorStop(1,rgba(c1,a2));
    ctx.lineCap='round';ctx.strokeStyle=g;ctx.lineWidth=5*u;ctx.beginPath();ctx.moveTo(x0,yA);ctx.quadraticCurveTo(mx2,my2,x1,yB);ctx.stroke();
    if(state===1){ctx.setLineDash([3*u,8*u]);ctx.lineDashOffset=-t*26*u;ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=2*u;ctx.beginPath();ctx.moveTo(x0,yA);ctx.quadraticCurveTo(mx2,my2,x1,yB);ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0;}
    var an2=Math.atan2(yB-my2,x1-mx2);ctx.fillStyle=rgba(c1,a2);ctx.beginPath();ctx.moveTo(x1+7*u*Math.cos(an2),yB+7*u*Math.sin(an2));ctx.lineTo(x1-6*u*Math.cos(an2-.9),yB-6*u*Math.sin(an2-.9));ctx.lineTo(x1-6*u*Math.cos(an2+.9),yB-6*u*Math.sin(an2+.9));ctx.closePath();ctx.fill();
    ctx.fillStyle=rgba(c0,Math.max(a2,.55));ctx.beginPath();ctx.arc(x0,yA,6.4*u,0,TAU);ctx.fill();ctx.fillStyle='#050a17';ctx.font='700 '+(8.4*u)+'px '+MONO;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(num,x0,yA+.6*u);}
  var yV=y0+3*dy,yL=y0+2*dy,yW=y0,yR=y0+dy,xr=ox+W,rc=e1y+e2y;
  var s1=scan<=0?0:scan<1?1:2,s2=world<=0?0:world<1?1:2,s3=rel<=0?0:rel<1?1:2;
  swoosh(ox+5*u,yV+3*u,ox+3*u,yL+7*u,-30*u,'slate','green',s1,-1,'1');
  swoosh(ox+1*u,yL-6*u,ox+3*u,yW+7*u,-34*u,'green','blue',s2,-1,'2');
  swoosh(xr-1*u,yW+rc+2*u,xr-3*u,yR+rc-6*u,30*u,'blue','rose',s3,1,'3');
  if(u>=.62){ctx.font='600 '+(8.4*u)+'px '+MONO;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.save();ctx.translate(ox-23*u,(yL+yW)/2+2*u);ctx.rotate(-Math.PI/2);ctx.fillStyle=rgba(s1||s2?'teal':'slate',s1===1||s2===1?1:.7);ctx.fillText('BOTTOM-UP →',0,0);ctx.restore();
    ctx.save();ctx.translate(xr+23*u,(yW+yR)/2+rc);ctx.rotate(Math.PI/2);ctx.fillStyle=rgba(s3?'rose':'slate',s3===1?1:.7);ctx.fillText('TOP-DOWN →',0,0);ctx.restore();}
  /* satellite above the stack */
  var si=IMG.sat,sx=ox+.5*W,sy=y0+e2y-13*u+1.5*u*Math.sin(t*1.3);if(si&&si.ok){var sw=50*u,sh=sw*si.height/si.width;ctx.drawImage(si,sx-sw/2,sy-sh/2,sw,sh);}
  /* the agent: a pin on the World Map; inspection descends through every layer to the frames */
  var anchor=st.anchor||0,nav=st.nav||0,agA=(st.agentA==null?1:st.agentA);
  if(anchor>0){var n2=PL(0,WN[2][0],WN[2][1]),n3=PL(0,WN[3][0],WN[3][1]),ax2=lerp(n2.x,n3.x,nav),ay2=lerp(n2.y,n3.y,nav)-(1-bounce(anchor))*26*u-7*u*Math.sin(Math.PI*nav);
    if(ins>0){var pth=[n3,PL(1,WN[3][0],WN[3][1]),PL(2,LN[4],.5),PL(3,.08+6*.105+.04,.5)],ln2=[0],tot=0;
      for(j=1;j<4;j++){tot+=Math.hypot(pth[j].x-pth[j-1].x,pth[j].y-pth[j-1].y);ln2.push(tot);}
      var dl=dd*tot,hd=pth[0];ctx.strokeStyle=rgba('amber',.95);ctx.lineWidth=1.6*u;ctx.setLineDash([3*u,2.5*u]);ctx.beginPath();ctx.moveTo(pth[0].x,pth[0].y);
      for(j=1;j<4;j++){if(dl>=ln2[j]){ctx.lineTo(pth[j].x,pth[j].y);hd=pth[j];}else if(dl>ln2[j-1]){var fq=(dl-ln2[j-1])/(ln2[j]-ln2[j-1]);hd={x:lerp(pth[j-1].x,pth[j].x,fq),y:lerp(pth[j-1].y,pth[j].y,fq)};ctx.lineTo(hd.x,hd.y);break;}}
      ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#fff7d6';ctx.beginPath();ctx.arc(hd.x,hd.y,2.6*u,0,TAU);ctx.fill();}
    ctx.globalAlpha=al*Math.max(agA,ins>0?.9:0)*seg(anchor,0,.15);ctx.fillStyle=rgba('teal',1);ctx.shadowColor=rgba('teal',1);ctx.shadowBlur=8*u;
    ctx.beginPath();ctx.moveTo(ax2,ay2-3*u);ctx.bezierCurveTo(ax2-2*u,ay2-6*u,ax2-6*u,ay2-9*u,ax2-6*u,ay2-13.5*u);ctx.arc(ax2,ay2-13.5*u,6*u,Math.PI,0);ctx.bezierCurveTo(ax2+6*u,ay2-9*u,ax2+2*u,ay2-6*u,ax2,ay2-3*u);ctx.closePath();ctx.fill();ctx.shadowBlur=0;
    ctx.fillStyle='#04121a';ctx.beginPath();ctx.arc(ax2,ay2-13.5*u,2.3*u,0,TAU);ctx.fill();ctx.globalAlpha=al;}
  ctx.restore();
}

/* ---- state for the scroll tour: p = step index + fraction ---- */
function tourState(p,t){
  p=clamp(p,0,6.999);var i=Math.floor(p),f=p-i,LV=layers(1),st={t:t,lab:1,satH:LV.W+195},top=LV.W+HH/2+2;
  st.retr=i===0?seg(f,.05,.8):i===1?1:0;st.retrA=i===0?1:i===1?1-sm(seg(f,0,.18)):0;
  st.scan=i<1?0:i===1?sm(seg(f,.1,.82)):1;
  st.worldW=.14;st.world=i<2?0:1;
  st.rel=i<3?0:i===3?seg(f,.05,.82):1;
  st.zoom=i<4?0:i===4?sm(seg(f,.02,.4)):1;
  st.anchor=i<4?0:i===4?seg(f,.36,.66):1;
  st.nav=i<5?0:i===5?sm(seg(f,.12,.62)):1;
  st.inspect=i<6?0:seg(f,.04,.44);st.answer=i<6?0:seg(f,.46,.58);
  st.relDim=1-.45*st.zoom;st.lab=1-st.zoom;
  /* satellite */
  if(i===0){st.satU=0;st.beam=0;st.satA=0;}
  else if(i===1){st.satA=seg(f,0,.1);st.satU=lerp(0,1,sm(seg(f,.1,.82)));st.beam=seg(f,.06,.14)*(1-seg(f,.84,.92));st.scan=clamp(st.satU,0,1);if(f>.82)st.scan=1;st.flow=1;st.flowHi=LV.L1+34;st.beamCol='green';st.tag={n:'1',text:'LOCAL MAP \u2191',col:'green',a:st.beam};}
  else if(i===2){/* the satellite comes back and reads the Local Map from the start; episodes rise behind it */
    var g2=(f-.17)/.6;st.satU=f<.17?lerp(1,0,sm(seg(f,.02,.15))):clamp(g2,0,1);st.world=clamp(g2*(1-st.worldW),0,1);
    st.beam=seg(f,.15,.21)*(1-seg(f,.79,.87));st.beamCol='blue';st.beamH=LV.L1+2;st.beamW=.026;st.flow=1;st.flowLo=LV.L1+8;st.flowHi=LV.W-HH/2-8;
    if(st.beam>0)st.rescan=st.satU;st.tag={n:'2',text:'WORLD MAP \u2191',col:'blue',a:st.beam};}
  else if(i===3){st.satU=lerp(1,0,seg(f,.05,.82));st.beam=seg(f,.04,.12)*(1-seg(f,.84,.92));st.beamH=top;st.beamW=.03;st.flow=-1;st.flowLo=top+8;st.flowHi=st.satH-64;st.beamCol='rose';st.tag={n:'3',text:'RELATION MAP \u2193',col:'rose',a:st.beam,dir:-1};}
  else if(i===4){st.satU=lerp(0,.44,sm(seg(f,.0,.4)));st.beam=.5*seg(f,.3,.45);st.beamH=top;st.beamW=.012;}
  else if(i===5){st.satU=lerp(.44,.473,st.nav);st.beam=.5;st.beamH=top;st.beamW=.012;}
  else{st.satU=lerp(.473,.52,sm(seg(f,0,.2)));st.beam=.35*(1-sm(seg(f,.1,.3)));st.beamH=top;st.beamW=.012;st.satA=1-sm(seg(f,.1,.3));}
  /* card states */
  if(i===4){st.cur=6;st.curA=seg(f,.6,.75);}
  else if(i===5){if(st.nav<.9){st.cur=6;st.curA=1-seg(st.nav,.55,.9);}else{st.cur=7;st.curA=seg(st.nav,.9,1);}st.vis=6;st.visA=seg(st.nav,.5,.9);}
  else if(i===6){st.cur=7;st.curA=1;st.vis=6;st.visA=1;st.hotClip=36;st.hotA=sm(seg(st.inspect,.16,.24));st.chipHide=sm(seg(f,.04,.12));st.agentA=1-sm(seg(f,.04,.14));}
  return st;
}

/* ---- state for the looping hero: Local Map, then World Map (pass 1, bottom-up), then Relation Map (pass 2, top-down),
        then the agents. st.ph names the phase for the status line ---- */
function heroState(t){
  var L=34,u=t%L,LV=layers(.8),st={t:t,lab:0,hk:.8,satH:LV.W+122,satW:128,worldW:.14},top=LV.W+HH/2+2;
  st.fade=1-sm(seg(u,30.5,32.6));
  if(u<6.9){/* 1 · Local Map: left to right over the video */
    st.ph=0;st.satU=lerp(-.04,1.04,seg(u,.4,6.6));st.scan=u>=6.4?1:clamp(st.satU,0,1);
    st.beam=seg(u,.4,1.1)*(1-seg(u,6,6.6));st.beamCol='green';st.flow=1;st.flowHi=LV.L1+30;st.tag={n:'1',text:'LOCAL MAP \u2191',col:'green',a:st.beam};}
  else if(u<14.5){/* 2 · World Map: back to the start, then over the Local Map; episodes rise behind the beam */
    st.ph=1;st.scan=1;var g=(u-8)/5.7;st.satU=u<8?lerp(1.04,-.04,sm(seg(u,6.9,7.9))):lerp(-.04,1.04,clamp(g,0,1));
    st.world=clamp(lerp(-.04,1.04,Math.max(g,0))*(1-st.worldW),0,1);
    st.beam=seg(u,8,8.6)*(1-seg(u,13.3,13.9));st.beamCol='blue';st.beamH=LV.L1+2;st.beamW=.026;st.flow=1;st.flowLo=LV.L1+8;st.flowHi=LV.W-HH/2-8;
    if(st.beam>0)st.rescan=st.satU;st.tag={n:'2',text:'WORLD MAP \u2191',col:'blue',a:st.beam};}
  else{st.scan=1;st.world=1;
    if(u<20.6){/* 3 · Relation Map: right to left, coming down from the World Map */
      st.ph=2;st.satU=lerp(1.04,-.04,seg(u,14.7,20.4));st.rel=seg(u,14.9,20.2);
      st.beam=seg(u,14.8,15.4)*(1-seg(u,19.8,20.4));st.beamCol='rose';st.beamH=top;st.beamW=.03;st.tag={n:'3',text:'RELATION MAP \u2193',col:'rose',a:st.beam,dir:-1};}
    else{/* the agents */
      st.rel=1;st.satU=lerp(-.04,.44,sm(seg(u,20.6,23.2)));st.beam=.45*seg(u,23,23.6)*st.fade;st.beamH=top;st.beamW=.012;
      st.anchor=seg(u,23.2,24.4);st.nav=sm(seg(u,25.6,27.4));st.agentA=st.fade;st.ph=u<25.4?3:u<30.4?4:5;
      if(u>=23.2){st.satU=lerp(.44,.473,st.nav);if(st.nav<.9){st.cur=6;st.curA=seg(u,24.2,24.8)*(1-seg(st.nav,.55,.9))*st.fade;}else{st.cur=7;st.curA=seg(st.nav,.9,1)*st.fade;}st.vis=6;st.visA=seg(st.nav,.5,.9)*st.fade;}}}
  st.satA=1-sm(seg(u,31.2,32.8));st.chipHide=1;
  return st;
}

root.Orbit={load:load,draw:draw,drawStack:drawStack,tourState:tourState,heroState:heroState,layers:layers};
})(window);
