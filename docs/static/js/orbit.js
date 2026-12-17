/* VideoGPS orbit scene. Deterministic Canvas 2D: every frame is a function of the state passed to draw().
   The world is drawn in a 1600x900 logical frame: a planet whose surface is the video timeline (Local Map clips),
   episode cards floating above it (World Map) and links between far-apart episodes (Relation Map). */
(function(root){
'use strict';
var TAU=Math.PI*2, CX=800, CY=2700, R=1950, TH=0.34;
var DUR=761, NCLIP=77;
/* episode spans (seconds) of the recorded Navigable Video Map for VideoMME-v2 question 778-1 */
var EPS=[[0,60],[60,120],[120,170],[170,210],[210,270],[270,310],[310,360],[360,410],[410,460],[460,510],[510,550],[550,580],[580,630],[630,670],[670,720],[720,761]];
/* schematic relation links (episodes that share a series) */
var LINKS=[[15,9],[14,8],[13,7],[10,6],[7,4],[6,3],[5,0],[3,1]];
var COL={teal:'45,212,191',blue:'96,165,250',rose:'251,113,133',green:'74,222,128',amber:'251,191,36',ink:'232,238,249',red:'248,113,113',slate:'148,163,184'};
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
function epU(k){return (EPS[k][0]+EPS[k][1])/2/DUR;}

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
function arcPt(a,b,t,hs){var ua=epU(a),ub=epU(b);return P(lerp(ua,ub,t),128+(46+300*Math.abs(ub-ua))*Math.sin(Math.PI*t)*hs);}

function draw(ctx,vw,vh,st){
  var t=st.t||0,s=st.s||1,k=st.zoom||0,z=1+.9*k,hs=st.relH==null?1:st.relH,i,p,q,a,g;
  var fade=st.fade==null?1:st.fade, satH=st.satH||330;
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
  var F=P(st.focusU==null?.473:st.focusU,110), fx=lerp(CX,F.x,k), fy=lerp(CY-R,F.y,k), ax=st.cx, ay=lerp(st.gy,st.ay==null?st.gy:st.ay,k);
  ctx.save();ctx.translate(ax,ay);ctx.scale(s*z,s*z);ctx.translate(-fx,-fy);

  /* orbit path */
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

  /* Local Map: source-frame ticks and clip cells on the surface */
  var scan=st.scan||0, hot=st.hotClip==null?-1:st.hotClip, hotA=st.hotA||0;
  ctx.setLineDash([2,5]);ctx.strokeStyle=rgba('slate',.35);ctx.lineWidth=3;ctx.beginPath();ctx.arc(CX,CY,R+5,-Math.PI/2+ang(0),-Math.PI/2+ang(1));ctx.stroke();ctx.setLineDash([]);
  for(i=0;i<NCLIP;i++){var um=(i+.5)/NCLIP,m=(scan>=1?1:seg(scan,um-.012,um+.004))*fade,a0=-Math.PI/2+ang((i+.13)/NCLIP),a1=-Math.PI/2+ang((i+.87)/NCLIP);
    ctx.beginPath();ctx.arc(CX,CY,R+33,a0,a1);ctx.arc(CX,CY,R+11,a1,a0,true);ctx.closePath();
    ctx.fillStyle=m>0?'rgba('+Math.round(lerp(148,74,m))+','+Math.round(lerp(163,222,m))+','+Math.round(lerp(184,128,m))+','+lerp(.13,.62,m)+')':rgba('slate',.13);ctx.fill();
    if(scan<1&&scan>0){var d=Math.abs(um-scan);if(d<.035){ctx.fillStyle='rgba(255,255,255,'+(.75*(1-d/.035))+')';ctx.fill();}}
    if(i===hot&&hotA>0){ctx.fillStyle=rgba('amber',hotA);ctx.fill();ctx.strokeStyle=rgba('amber',hotA);ctx.lineWidth=2;ctx.stroke();}}

  /* World Map: episode cards */
  var world=st.world||0, cur=st.cur==null?-1:st.cur, curA=st.curA||0, vis=st.vis==null?-1:st.vis, visA=st.visA||0;
  for(i=0;i<16;i++){var ak=sm(seg(world,i/16*.72,i/16*.72+.28))*fade;if(ak<=.005)continue;
    var u0=EPS[i][0]/DUR,u1=EPS[i][1]/DUR,uc=(u0+u1)/2,h=lerp(30,92,sm(ak)),w=(u1-u0)*2*TH*(R+92)-10,hh=58;
    ctx.strokeStyle=rgba('blue',.55*ak);ctx.lineWidth=2;ctx.beginPath();ctx.arc(CX,CY,R+41,-Math.PI/2+ang(u0)+.0025,-Math.PI/2+ang(u1)-.0025);ctx.stroke();
    p=P(uc,h);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.globalAlpha*=ak;
    ctx.strokeStyle=rgba('blue',.4);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,hh/2);ctx.lineTo(0,h-41);ctx.stroke();
    var isCur=i===cur?curA:0,isVis=i===vis?visA:0;
    if(isCur>0){ctx.shadowColor=rgba('amber',.9);ctx.shadowBlur=26*isCur;}
    rr(ctx,-w/2,-hh/2,w,hh,7);ctx.fillStyle='#0b1428';ctx.fill();ctx.shadowBlur=0;
    ctx.save();rr(ctx,-w/2,-hh/2,w,hh,7);ctx.clip();
    var im=IMG.thumb[i];if(im&&im.ok){var sc=Math.max(w/im.width,hh/im.height),iw=im.width*sc,ih=im.height*sc;ctx.drawImage(im,-iw/2,-ih/2,iw,ih);
      ctx.fillStyle='rgba(5,9,20,'+lerp(.34,.0,Math.max(isCur,isVis*.5))+')';ctx.fillRect(-w/2,-hh/2,w,hh);}
    ctx.restore();
    rr(ctx,-w/2,-hh/2,w,hh,7);ctx.lineWidth=isCur>0?3:1.8;ctx.strokeStyle=isCur>0?rgba('amber',lerp(.8,1,isCur)):isVis>0?rgba('teal',.9):rgba('blue',.8);ctx.stroke();
    ctx.font='600 13px '+MONO;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=isCur>0?rgba('amber',1):rgba('blue',.95);ctx.fillText('E'+(i+1),0,hh/2+13);
    ctx.restore();}

  /* Relation Map: links between episodes */
  var rel=st.rel||0, relDim=st.relDim==null?1:st.relDim;
  if(rel>0){ctx.save();ctx.lineCap='round';
    for(i=0;i<LINKS.length;i++){var f=sm(seg(rel,i*.085,i*.085+.36))*1;if(f<=0)continue;var L=LINKS[i],n=Math.max(2,Math.round(44*f));
      ctx.beginPath();for(var j=0;j<=n;j++){q=arcPt(L[0],L[1],f*j/n,hs);if(j)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);}
      ctx.shadowColor=rgba('rose',.9);ctx.shadowBlur=12;ctx.strokeStyle=rgba('rose',.8*fade*relDim);ctx.lineWidth=2.2;ctx.stroke();ctx.shadowBlur=0;
      q=arcPt(L[0],L[1],0,hs);ctx.fillStyle=rgba('rose',fade*relDim);ctx.beginPath();ctx.arc(q.x,q.y,4,0,TAU);ctx.fill();
      if(f>=1){q=arcPt(L[0],L[1],1,hs);ctx.beginPath();ctx.arc(q.x,q.y,4,0,TAU);ctx.fill();
        var tt=(t*.22+i*.37)%1;q=arcPt(L[0],L[1],tt,hs);ctx.fillStyle='rgba(255,228,233,'+(.95*fade*relDim)+')';ctx.beginPath();ctx.arc(q.x,q.y,3.2,0,TAU);ctx.fill();}}
    ctx.restore();}

  /* layer labels along the left end of each layer */
  var lab=st.lab==null?1:st.lab;
  function label(h,text,col,al){if(al<=.01)return;var o=P(-.012,h);ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.a);ctx.globalAlpha*=al;ctx.font='600 14px '+MONO;ctx.textAlign='right';ctx.textBaseline='middle';ctx.fillStyle=rgba(col,.95);ctx.fillText(text,0,0);ctx.restore();}
  label(22,'LOCAL MAP · 77 CLIPS','green',lab*sm(seg(scan,.02,.12))*fade);
  label(92,'WORLD MAP · 16 EPISODES','blue',lab*sm(seg(world,.05,.3))*fade);
  label(168,'RELATION MAP','rose',lab*sm(seg(rel,.05,.3))*fade);

  /* retrieval: every retry lands next to the last one */
  var retr=st.retr||0;
  if(retr>0){var rA=st.retrA==null?1:st.retrA, us=[.300,.318,.287], lb=['query','retry 1','retry 2'];
    for(i=0;i<3;i++){var fr=sm(seg(retr,.08+i*.27,.3+i*.27));if(fr<=0)continue;p=P(us[i],22);q=P(us[i],22+lerp(260,0,fr));
      ctx.strokeStyle=rgba('red',.55*rA);ctx.lineWidth=1.4;ctx.setLineDash([4,6]);ctx.beginPath();ctx.moveTo(P(us[i],290).x,P(us[i],290).y);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.setLineDash([]);
      if(fr>=1){for(var r2=0;r2<2;r2++){var ph=((t*.6+i*.31+r2*.5)%1);ctx.strokeStyle=rgba('red',(1-ph)*.8*rA);ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,8+ph*34,0,TAU);ctx.stroke();}}
      ctx.fillStyle=rgba('red',rA);ctx.beginPath();ctx.arc(q.x,q.y,6,0,TAU);ctx.fill();
      chip(ctx,P(us[i],300+i*34).x,P(us[i],300+i*34).y,lb[i],'red',fr*rA,'c',14);}
    var fm=sm(seg(retr,.75,1));if(fm>0){p=P(.69,92);ctx.save();ctx.globalAlpha*=fm*rA;ctx.setLineDash([5,6]);ctx.strokeStyle=rgba('amber',.9);ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,34+3*Math.sin(t*2),0,TAU);ctx.stroke();ctx.setLineDash([]);
      ctx.font='700 30px '+MONO;ctx.fillStyle=rgba('amber',1);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',p.x,p.y+2);ctx.restore();
      chip(ctx,p.x,p.y-62,'missing evidence','amber',fm*rA,'c',14);}}

  /* satellite and beam */
  var satA=st.satA==null?1:st.satA;
  if(satA>0){var su=st.satU==null?.5:st.satU, bob=6*Math.sin(t*1.3), S=P(su,satH+bob), beam=(st.beam||0)*satA, bh=st.beamH==null?14:st.beamH, bw=st.beamW==null?.02:st.beamW;
    if(beam>0){var b0=P(su-bw,bh),b1=P(su+bw,bh),top=P(su,satH+bob-46);
      g=ctx.createLinearGradient(top.x,top.y,(b0.x+b1.x)/2,(b0.y+b1.y)/2);g.addColorStop(0,rgba('teal',.02));g.addColorStop(1,rgba('teal',.34*beam));
      ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(top.x,top.y);ctx.lineTo(b0.x,b0.y);ctx.lineTo(b1.x,b1.y);ctx.closePath();ctx.fill();
      ctx.strokeStyle=rgba('teal',.9*beam);ctx.lineWidth=3;ctx.shadowColor=rgba('teal',1);ctx.shadowBlur=14;ctx.beginPath();ctx.moveTo(b0.x,b0.y);ctx.lineTo(b1.x,b1.y);ctx.stroke();ctx.shadowBlur=0;
      for(i=0;i<3;i++){var pr=((t*.55+i/3)%1);ctx.strokeStyle=rgba('teal',(1-pr)*.6*beam);ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(S.x,S.y,60+pr*70,Math.PI/2+S.a-.5,Math.PI/2+S.a+.5);ctx.stroke();}}
    ctx.save();ctx.translate(S.x,S.y);ctx.rotate(S.a+.05*Math.sin(t*.9));ctx.globalAlpha*=satA;
    g=ctx.createRadialGradient(0,0,10,0,0,120);g.addColorStop(0,'rgba(94,234,212,.28)');g.addColorStop(1,'rgba(94,234,212,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,120,0,TAU);ctx.fill();
    var si=IMG.sat;if(si&&si.ok){var sw=st.satW||150,sh=sw*si.height/si.width;ctx.drawImage(si,-sw/2,-sh/2,sw,sh);}
    else{ctx.fillStyle='#cbd5e1';rr(ctx,-22,-18,44,36,8);ctx.fill();ctx.fillStyle='#60a5fa';ctx.fillRect(-70,-12,40,24);ctx.fillRect(30,-12,40,24);}
    ctx.restore();}

  /* agents: one pin marks the current position on the map */
  var anchor=st.anchor||0, nav=st.nav||0, e7=epU(6), e8=epU(7);
  if(anchor>0){var agA=st.agentA==null?1:st.agentA, un=lerp(e7,e8,nav), hn=127+38*Math.sin(Math.PI*nav), drop=(1-bounce(anchor))*190;
    if(nav>0){ctx.save();ctx.lineCap='round';ctx.strokeStyle=rgba('teal',.95*agA);ctx.lineWidth=3;ctx.shadowColor=rgba('teal',1);ctx.shadowBlur=12;ctx.setLineDash([9,8]);ctx.lineDashOffset=-t*26;
      ctx.beginPath();for(i=0;i<=24;i++){var tn=nav*i/24;q=P(lerp(e7,e8,tn),127+38*Math.sin(Math.PI*tn));if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);}ctx.stroke();ctx.restore();
      q=P(e7,127);ctx.fillStyle=rgba('teal',agA);ctx.beginPath();ctx.arc(q.x,q.y,5,0,TAU);ctx.fill();ctx.strokeStyle='rgba(5,9,20,.9)';ctx.lineWidth=2;ctx.stroke();}
    p=P(un,hn+drop);
    if(anchor>=1){var pp=(t*.7)%1,base=P(un,hn);ctx.strokeStyle=rgba('teal',(1-pp)*.75*agA);ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(base.x,base.y,10+pp*30,(10+pp*30)*.42,base.a,0,TAU);ctx.stroke();}
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.globalAlpha*=agA*seg(anchor,0,.15);ctx.shadowColor=rgba('teal',1);ctx.shadowBlur=18;
    ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-5,-9,-17,-18,-17,-31);ctx.arc(0,-31,17,Math.PI,0);ctx.bezierCurveTo(17,-18,5,-9,0,0);ctx.closePath();
    g=ctx.createLinearGradient(0,-48,0,0);g.addColorStop(0,'#5eead4');g.addColorStop(1,'#0d9488');ctx.fillStyle=g;ctx.fill();ctx.shadowBlur=0;
    ctx.fillStyle='#04121a';ctx.beginPath();ctx.arc(0,-31,6.5,0,TAU);ctx.fill();ctx.restore();
    var cp=P(un,hn+70);
    chip(ctx,cp.x,cp.y-(st.chipLift||0),nav>.02?(nav>=1?'NAVIGATION AGENT · now at E8':'NAVIGATION AGENT · temporal → next'):'ANCHOR AGENT · start at E7','teal',agA*seg(anchor,.75,1)*(1-(st.chipHide||0)),'c',13);}

  /* visual inspection: descend to the clip, open its source frames */
  var ins=st.inspect||0;
  if(ins>0){var cu=(36+.5)/NCLIP, c0=P(cu,33), fz=sm(seg(ins,.18,.5)), pw=264, ph2=148.5, pc=P(.478,322), px=pc.x-pw/2, py=pc.y-ph2/2;
    ctx.strokeStyle=rgba('amber',.75*sm(seg(ins,0,.2)));ctx.lineWidth=1.6;ctx.setLineDash([4,5]);q=P(e8,63);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(c0.x,c0.y);ctx.stroke();ctx.setLineDash([]);
    if(fz>0){ctx.save();ctx.globalAlpha*=fz;
      ctx.strokeStyle=rgba('amber',.45);ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(c0.x,c0.y);ctx.lineTo(px,py+ph2);ctx.moveTo(c0.x,c0.y);ctx.lineTo(px+pw,py+ph2);ctx.stroke();
      var cxp=px+pw/2,cyp=py+ph2/2,zs=lerp(.25,1,sm(fz));ctx.translate(cxp,cyp);ctx.scale(zs,zs);ctx.translate(-cxp,-cyp);
      ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=30;rr(ctx,px,py,pw,ph2,8);ctx.fillStyle='#0b1220';ctx.fill();ctx.shadowBlur=0;
      ctx.save();rr(ctx,px,py,pw,ph2,8);ctx.clip();if(IMG.clip&&IMG.clip.ok)ctx.drawImage(IMG.clip,px,py,pw,ph2);
      var sl=seg(ins,.45,.72);if(sl>0&&sl<1){var sy=py+ph2*sl;g=ctx.createLinearGradient(0,sy-26,0,sy);g.addColorStop(0,rgba('amber',0));g.addColorStop(1,rgba('amber',.38));ctx.fillStyle=g;ctx.fillRect(px,sy-26,pw,26);ctx.fillStyle=rgba('amber',1);ctx.fillRect(px,sy-1,pw,2);}
      var lk=sm(seg(ins,.72,.86));if(lk>0){ctx.fillStyle='rgba(5,9,20,'+(.5*lk)+')';ctx.fillRect(px,py,pw,ph2*.765);ctx.fillRect(px+pw*.49,py+ph2*.765,pw*.51,ph2*.235);}
      ctx.restore();
      rr(ctx,px,py,pw,ph2,8);ctx.strokeStyle=rgba('amber',.95);ctx.lineWidth=2;ctx.stroke();
      if(lk>0){var bx=px+2,by=py+ph2*.772,bw2=pw*.485,bh2=ph2*.078,e=lerp(10,0,lk);ctx.strokeStyle=rgba('green',lk);ctx.lineWidth=2.4;ctx.shadowColor=rgba('green',1);ctx.shadowBlur=10;ctx.strokeRect(bx-e,by-e,bw2+2*e,bh2+2*e);ctx.shadowBlur=0;}
      ctx.restore();
      chip(ctx,pc.x,py-17,'VISUAL-INSPECTION AGENT · clip 0036 · 11 frames','amber',fz,'c',11.5);}
    var an=st.answer||0;if(an>0)chip(ctx,pc.x,py+ph2+20-(1-sm(an))*8,'ANSWER  E · The Walking Dead  ✓','green',sm(an),'c',13);}
  ctx.restore();
}

/* ---- state for the scroll tour: p = step index + fraction ---- */
function tourState(p,t){
  p=clamp(p,0,6.999);var i=Math.floor(p),f=p-i,st={t:t,lab:1,satH:330};
  st.retr=i===0?seg(f,.05,.8):i===1?1:0;st.retrA=i===0?1:i===1?1-sm(seg(f,0,.18)):0;
  st.scan=i<1?0:i===1?sm(seg(f,.1,.82)):1;
  st.world=i<2?0:i===2?sm(seg(f,.05,.78)):1;
  st.rel=i<3?0:i===3?seg(f,.05,.82):1;
  st.zoom=i<4?0:i===4?sm(seg(f,.02,.4)):1;
  st.anchor=i<4?0:i===4?seg(f,.36,.66):1;
  st.nav=i<5?0:i===5?sm(seg(f,.12,.62)):1;
  st.inspect=i<6?0:seg(f,.04,.44);st.answer=i<6?0:seg(f,.46,.58);
  st.relDim=1-.65*st.zoom;st.lab=1-st.zoom;
  /* satellite */
  if(i===0){st.satU=-.04;st.beam=0;st.satA=0;}
  else if(i===1){st.satA=seg(f,0,.1);st.satU=lerp(-.04,1.04,sm(seg(f,.1,.82)));st.beam=seg(f,.06,.14)*(1-seg(f,.84,.92));st.scan=clamp((st.satU-0)/1,0,1);if(f>.82)st.scan=1;}
  else if(i===2){st.satU=1.04;st.beam=0;}
  else if(i===3){st.satU=lerp(1.04,-.04,seg(f,.05,.82));st.beam=seg(f,.04,.12)*(1-seg(f,.84,.92));st.beamH=124;st.beamW=.03;}
  else if(i===4){st.satU=lerp(-.04,.44,sm(seg(f,.0,.4)));st.beam=.5*seg(f,.3,.45);st.beamH=124;st.beamW=.012;}
  else if(i===5){st.satU=lerp(.44,.473,st.nav);st.beam=.5;st.beamH=124;st.beamW=.012;}
  else{st.satU=lerp(.473,.52,sm(seg(f,0,.2)));st.beam=.35*(1-sm(seg(f,.1,.3)));st.beamH=124;st.beamW=.012;st.satA=1-sm(seg(f,.1,.3));}
  /* card states */
  if(i===4){st.cur=6;st.curA=seg(f,.6,.75);}
  else if(i===5){if(st.nav<.9){st.cur=6;st.curA=1-seg(st.nav,.55,.9);}else{st.cur=7;st.curA=seg(st.nav,.9,1);}st.vis=6;st.visA=seg(st.nav,.5,.9);}
  else if(i===6){st.cur=7;st.curA=1;st.vis=6;st.visA=1;st.hotClip=36;st.hotA=sm(seg(f,.04,.2));st.chipHide=sm(seg(f,.08,.25));}
  return st;
}

/* ---- state for the looping hero ---- */
function heroState(t){
  var L=30,u=t%L,st={t:t,lab:0,satH:236,relH:.5,satW:128};
  st.fade=1-sm(seg(u,26.5,28.6));
  st.satU=u<10?lerp(-.2,1.2,seg(u,.4,10)):u<16.5?lerp(1.2,-.2,seg(u,10.4,16.2)):lerp(-.2,.44,sm(seg(u,16.6,19.4)));
  st.scan=u<10?clamp(st.satU,0,1):1;if(u>=9.2)st.scan=1;
  st.world=sm(seg(u,2.2,10.6));
  st.rel=u<10.4?0:seg(u,10.6,16);
  st.beam=u<10?seg(u,.4,1.2)*(1-seg(u,9.2,10)):u<16.4?seg(u,10.6,11.2)*(1-seg(u,15.6,16.3)):.45*seg(u,19,19.6)*st.fade;
  if(u>=10){st.beamH=124;st.beamW=u<16.5?.03:.012;}
  st.anchor=seg(u,19.2,20.4);st.nav=sm(seg(u,21.6,23.4));st.agentA=st.fade;
  if(u>=19.2){st.satU=lerp(.44,.473,st.nav);if(st.nav<.9){st.cur=6;st.curA=seg(u,20.2,20.8)*(1-seg(st.nav,.55,.9))*st.fade;}else{st.cur=7;st.curA=seg(st.nav,.9,1)*st.fade;}st.vis=6;st.visA=seg(st.nav,.5,.9)*st.fade;}
  st.satA=1-sm(seg(u,27.2,28.8));st.chipHide=1;
  return st;
}

root.Orbit={load:load,draw:draw,tourState:tourState,heroState:heroState};
})(window);
