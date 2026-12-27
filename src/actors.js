// Ink drawing primitives. Clothing folds are constructed on the moving joints.
const ink='#141725', coal='#0b101c', pale='#ffe7bf', gold='#ddaf6a', red='#ab2921',
  light='#ffe6bd', skin='#d29972', sienna='#95563f', shade='#663b36';
const path=(d,f,s,w=2)=>{
  const p=new Path2D(d);
  if(f){c.fillStyle=f;c.fill(p)}
  if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
};
function poly(pts,f,s,w){path('M'+pts.join('L')+'Z',f,s,w)}
function stroke(pts,s,w=1){path('M'+pts.join('L'),null,s,w)}
function oval(x,y,a,b,f,rot=0,s,w=1){
  c.beginPath();c.ellipse(x,y,a,b,rot,0,2*pi); if(f){c.fillStyle=f;c.fill()}
  if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}
}
function local(p,r=0,sx=1,sy=1){c.save();c.translate(...p);c.rotate(r);c.scale(sx,sy)}
function crest(x,y,r,color=gold){
  local([x,y],0,r/10,r/10);
  oval(0,0,10,10,null,0,color,1.6);
  for(let i=0;i<5;i++){
    path('M0 -1 Q-6 -4 -2 -8 L0 -6 L2 -8 Q6 -4 0 -1',color);
    c.rotate(2*pi/5)
  }
  oval(0,0,1.4,1.4,color);c.restore();
}
function tabi(ankle,face,rear,lift){
  local(ankle,face*lift,face,1);
  path('M-15 -35 L13 -33 L11 -7 Q15 1 37 6 Q48 7 46 15 Q35 21 18 19 L-19 17 Q-22 12 -17 2Z',rear?'#888485':'#ddd1bd',coal,2.6);
  path('M-17 -10 L1 -14 L-13 2 L20 5 L8 11 L-20 12Z',rear?'#534e56':'#9d9594');
  path('M-20 9 Q7 15 46 10 Q51 12 46 17 Q8 23 -21 17Z','#7e5439',coal,2.5);
  path('M-20 10 Q9 16 46 11 M-9 0 L-4 12 M-9 0 L26 12',null,gold,2.4);
  path('M-16 -12 L12 -18 M-17 -18 L10 -23 M-19 -6 L12 -12 M-9 -2 L27 10 L12 0 M9 1 L-7 11',null,ink,2.5);
  for(let i=-17;i<45;i+=5)stroke([[i,13],[i+2,16]],coal,1.5);
  c.restore();
}
function pleats(body,face,front,wind,phase){
  const a=face===1,[x,y]=body.hip,[k,p]=front?body.front:body.back;
  local(body.hip,0,face,1);
  const X=(p[0]-x)*face,Y=p[1]-y,K=(k[0]-x)*face,H=k[1]-y,
    W=wind+sin(phase*3+(front?0:2))*4,R=X+62+(front?0:7),L=X-60-W*.4;
  const base=a?(front?'#1c2433':'#101522'):(front?'#263751':'#17243b'),
    mid=a?'#30384a':'#3d5772',glint=a?'#59606a':'#6f8595';
  const outer='M-40 -15 Q'+[K-72-W,H-6]+' '+[L,Y-31]+' l-10 15 q30 15 54 8 l24 5 L'+[R,Y-18]+' q-7 -12 -6 -24 Q'+[K+56,H+10]+' '+[K+49,H-11]+' Q'+[K+11,H*.38]+' 36 -10Z';
  path(outer,base,coal,3.6);
  c.save();c.clip(new Path2D(outer));
  path('M-45 -17 Q'+[K-64-W,H*.9]+' '+[L-4,Y]+' L'+[L+38,Y]+' Q'+[K-26,H+31]+' 2 4 L-15 -32Z',coal);
  path('M30 -4 Q'+[K+60,H-7]+' '+[R,Y+5]+' L'+[R-27,Y]+' Q'+[K+40,H]+' 0 -17Z',front?mid:ink);
  for(let j=0;j<7;j++){
    const sx=-35+j*11,ex=L+(R-L)*(j+.3)/7,km=K-47+13*j;
    path('M'+[sx,-8]+' Q'+[km,H-20]+' '+[ex-10,Y-3]+' L'+[ex+8,Y+4]+' Q'+[km+12,H-4]+' '+[sx,-8],j%3===1?mid:coal);
    path('M'+[sx+2,10]+' Q'+[km+4,H-16]+' '+[ex+2,Y-26],null,front?glint:mid,j%2?1.5:.7);
    if(j%2===0)path('M'+[km-3,H+14]+' L'+[ex+2,Y-12]+' l4 -3Z',glint)
  }
  path('M-36 -10 Q-12 20 25 45 L-8 12 L24 25 L15 5Z',ink);
  if(front)path('M'+[K+49,H-10]+' l-37 20 32 -11 -24 21 41 -25','#09091e70');
  path('M'+[L-10,Y-20]+' q46 12 82 6 l44 -11',null,'#a698814f',2);
  c.restore();c.restore();
}
function bodyCloth(b,face,wind,phase){
  const a=face===1,j=b.hip,p=b.shoulder,r=dir(j,p)+pi/2;
  local(j,r,face,length2(j,p)/140);
  const main=a?'#222939':'#f6e9ce',mid=a?'#38404f':'#dcbfa1',low=a?'#101524':'#a37964';
  // Swallow-tail flaps and the loose upper kimono.
  path('M-52 -144 Q-68 -110 -54 -78 Q-55 -43 '+[-76-wind,-23]+' L-52 -26 L-62 3 L-29 -11 L-16 -87Z',low,ink,2.8);
  path('M-27 -174 Q-36 -159 -53 -145 Q-63 -120 -44 -78 L-50 -64 L-38 -26 L-51 -13 Q-3 1 47 -8 L35 -26 L40 -59 Q60 -106 43 -142 L21 -171Z',main,ink,3.3);
  path('M-41 -144 Q-27 -159 -17 -163 L-30 -115 L-18 -49 L-43 -101 L-38 -58 L-21 -36 L-43 -42 Q-54 -123 -41 -144Z',mid);
  path('M-22 -171 Q13 -125 38 -51 L50 -133 L17 -179Z',a?coal:'#4d4243',ink);
  path('M-24 -166 Q9 -123 37 -65 L46 -117 L24 -159 L11 -143Z',a?'#535467':'#e5ceaa');
  path('M-17 -163 L34 -89 L40 -116 L10 -150Z',a?coal:ink);
  path('M-20 -164 Q15 -121 33 -69 L42 -105 L29 -59 L-18 -11 L-31 -24 L23 -64 Q12 -111 -34 -155Z',mid,ink,2.3);
  path('M-32 -154 Q10 -121 30 -64 L-23 -15 M-36 -77 L15 -42 M-43 -63 L-18 -50',null,a?'#716d69':'#fff8e7',2);
  path('M-47 -68 L3 -31 L-41 -42 L-8 -24 L-34 -34 L-39 -25 L32 -28 L45 -52 L13 -36 L30 -58 L7 -42Z',low);
  // Obi, cord and knot
  path('M-45 -40 Q7 -29 42 -42 L43 -5 Q1 6 -46 -4Z',a?'#161924':'#93251e',coal,3);
  path('M-44 -35 Q6 -25 42 -37 M-45 -9 Q11 -4 42 -12',null,a?'#696267':'#f05734',2);
  path('M-48 -24 Q-12 -15 45 -25 L45 -19 Q-17 -10 -48 -18Z',a?'#81553b':'#c33823',ink,1.4);
  path('M-45 -23 Q-14 -14 46 -24 M-46 -18 Q-5 -11 44 -20',null,gold,1.5);
  path('M-24 -25 L-9 -22 L-11 -10 L-25 -13Z',a?gold:red,ink);
  c.restore();
}
function streams(origin,face,phase,strength,bright){
  const alpha=sin(phase*4)*7;
  local(origin,0,face,1);
  for(let j=0;j<2;j++){
    const L=-(j?128:177)-strength*31,Y=alpha*(j?-1:1)+j*28-13-strength*31,
      mid=sin(phase*4-.4+j*1.6)*15-16*strength,curve='M0 0 C-44 -8 -55 '+(mid+1)+' -90 '+mid+' S'+[L+30,Y+19]+' '+[L,Y];
    path(curve+' l19 13 -15 2 Q'+[L+28,Y+26]+' '+[-84,mid+12]+' T0 13Z',bright?(j?'#951c1d':'#ca3021'):(j?'#1e2435':ink),coal,1.6);
    path(curve,null,bright?'#fa7141':'#737582',1.7)
  }
  c.restore();
}
// The eye stays frozen for the comic pause. The jaw animates independently.
function startled(b,t){
  const blink=1-ramp(.265,.319,t)+ramp(.679,.71,t)*(1-ramp(.713,.762,t)),
    panic=b.shout, gape=b.mouth, white='#fffcee';
  path('M9 -5 L27 -6 L30 6 L17 11 L11 19 L12 4Z',skin);
  if(blink>.65){
    path('M12 -5 L26 1 L11 5',null,coal,3.3);
    path('M27 13 L22 15 L19 12 L14 16',null,coal,2.4);
  }else{
    oval(21,.7,9+panic,8+panic,white,-.14,coal,2.2);
    oval(22+1.4*panic,-.5+panic*1.5,1.95,2.5,coal);
    path('M8 -8 Q15 -15 26 -11 L29 -9 Q18 -11 8 -5Z',coal);
    path('M12 6 l-4 4 M16 8 l-3 4',null,'#7e402b',1.4);
    if(!panic){
      path('M20 15 Q23 13 31 16',null,coal,2.1);
    }else{
      local([24,11],-.08,.64+.48*gape,.2+1.06*gape);
      path('M-13 11 Q-7 -3 9 0 Q16 3 15 12 Q14 22 7 24 Q-8 26 -13 11Z','#491f24',coal,2.6);
      path('M-9 7 Q1 0 10 2 L11 6 Q1 4 -9 9Z',white);
      path('M-7 18 Q-4 11 4 14 Q11 12 12 18 Q5 27 -7 18Z','#eb8064');
      path('M-5 20 Q1 24 10 20 Q5 25 -5 20Z',white);
      c.restore();
    }
  }
  if(t>.27){
    local([-3,9+9*ramp(.35,.71,t)+panic*2],.17);
    path('M0 -9 Q-8 2 -5 5 Q0 11 4 6 Q7 3 0 -9Z','#a8d9dc',coal,1.55);
    oval(1,2.5,1.6,2.4,white);c.restore();
  }
}
// Tight jaw on the approach, then an indignant shout.
function indignant(b){
  const v=b.glare;if(!v)return;
  c.save();c.globalAlpha*=v;
  const open=b.jaw;
  path('M10 -5 L28 -6 L30 6 L18 11 L12 21 L12 4Z',skin);
  path('M9 -3 L27 0 L29 5 L19 7 L14 6Z','#fffbea',coal,1.7);
  oval(23,2.6,2.65,3.17,coal);
  path('M6 -10 Q16 -7 31 -1 L28 2 Q13 -2 6 -10Z',coal);
  path('M8 4 L13 8 L10 7 M19 9 L25 7 L24 8',ink);
  path('M4 5 L8 7 M6 10 L10 12 M10 12 L13 14',null,'#aa4230',1.25);
  if(open<.18){
    path('M12 19 Q21 12 31 13 L29 18 L19 18Z','#fff4d5',coal,1.75);
    stroke([[25,14],[24,17]],shade,1)
  }else{
    local([24,12],-.18,.98+open*.21,.19+open*.91);
    path('M-12 9 Q-6 -1 9 0 Q17 3 16 13 Q15 21 8 23 Q-6 24 -12 9Z','#491b25',coal,2.4);
    path('M-9 7 Q-1 1 10 2 L12 6 Q1 5 -9 10Z','#fffbef');
    path('M-4 17 Q0 11 6 14 Q13 11 13 17 Q9 25 -4 17Z','#e86d52');
    path('M-3 19 Q6 23 12 18 Q6 25 -3 19Z','#fff8dc');
    c.restore()
  }
  local([-20,-28],.14,.63+.29*b.shout+.08*open,.63+.29*b.shout+.08*open);
  const vein='M-14 -4 Q-4 -2 -5 -14 M4 -13 Q3 -4 13 -5 M13 4 Q3 2 5 13 M-5 13 Q-3 4 -14 5';
  path(vein,null,'#fff2ca',6);path(vein,null,'#ca2519',3.8);
  c.restore();c.restore()
}
// Expose a little more of the swordsman's face as the brim kicks up.
function disbelief(b,t){
  const v=b.fear,jolt=b.startle;
  c.save();c.globalAlpha*=v;
  const wash=c.createLinearGradient(0,-27,0,14);
  wash.addColorStop(0,'#1a2f54');wash.addColorStop(.62,'#6294ae');wash.addColorStop(1,'#afd2cc');
  path('M-27 -21 Q-12 -36 14 -31 L29 -21 L30 -7 L28 -4 L36 7 L31 10 L17 11 L-5 6 L-27 -3Z',wash);
  path('M29 -5 L35 6 L30 7 M-8 -1 L-12 1 L-3 6 L1 5','#b4d9dc');
  // Brush marks taper down the temple, leaving the whites clear.
  for(let i=0;i<9;i++){
    const x=-23+i*5.4;
    path('M'+[x,-21]+' l3 -3 -2 '+(18+(i*7)%10)+'Z','#16233ee6');
  }
  local([18,-.6],-.065,1+.11*jolt,1+.16*jolt);
  path('M-12 -10 Q-5 -17 7 -14 L13 -12 Q2 -12 -10 -6Z',coal);
  oval(2,0,12.7,10.1,'#fffcef',0,coal,2.6);
  oval(5.5+sin(86*t)*.75,.6+cos(93*t)*.6,2.25,2.8,coal);
  path('M-9 7 Q-5 12 4 12 M-14 -4 L-17 -7 M-14 0 L-17 2',null,'#243354',1.6);
  c.restore();
  path('M-23 2 Q-2 12 30 10 L34 13 L28 30 Q9 42 -13 28Z','#151d30',coal,2);
  path('M-10 10 L27 14 L-3 16 L18 23 L2 22 L13 30 L-14 19Z','#344360');
  path('M-4 18 L14 19 L6 21 M22 17 L29 15 L25 21','#657289');
  function drop(x,y,angle,size){
    local([x,y],angle,size,size);
    path('M0 -13 Q-8 -2 -7 5 Q-6 13 1 12 Q9 11 7 3 Q6 -1 0 -13Z','#89cbdf',coal,1.9);
    oval(-2.4,3,2.1,4,'#efffff',.22);c.restore();
  }
  drop(-6,-5+8*ramp(.83,1.64,t),.26,.78);
  drop(-21,-9+6*ramp(1.14,2.16,t),.14,.54);
  c.restore()
}
function coldSweat(b,t){
  const v=b.fear,age=t-.82;
  local(b.head);
  c.globalAlpha*=v;
  // A short spray on the recoil, followed by the slower cold sweat.
  for(let i=0;i<4;i++){
    const u=norm(i*.047,.51+i*.047,age);
    if(u===0||u===1)continue;
    local([-34-u*(77+i*14),-5-u*(123-i*31)+u*u*88],1.9-i*.35,sin(pi*u)*1.18,sin(pi*u)*1.18);
    path('M0 -14 Q-10 3 -5 8 Q1 14 6 8 Q10 4 0 -14Z','#8acfe3',ink,1.9);
    oval(-1,3,2.5,4,'#fff');c.restore()
  }
  const hold=ramp(1.04,1.36,t);
  c.globalAlpha*=hold;
  for(let i=0;i<6;i++){
    const x=-104+i*9,y=-56+(i%3)*9+sin(51*t+i)*2,d=46+(i*23)%32;
    path('M'+[x,y]+' l'+[3+i%2,3]+' l'+[-1,d]+' l-3 -15 Z',i%2?'#202740':'#35476c');
  }
  for(let i=0;i<2;i++){
    const x=-54-i*15,y=7+8*i+6*sin(5.1*t+i);
    local([x,y],.32,.88-i*.23,.88-i*.23);
    path('M1 -13 Q-8 -2 -7 7 Q-6 14 1 13 Q10 11 7 3Z','#83bdd6',coal,2);
    oval(-2,4,2.3,4,'#fff');c.restore();
  }
  c.restore()
}
function portrait(b,face,m,phase){
  const a=face===1;
  const tilt=b.tilt??(a?.08+(b.nod??.14*m.miss)+.036*m.load:-.035-.12*m.lift+.08*m.brace);
  if(a&&b.fear)coldSweat(b,m.t);
  local(b.head,tilt,face,1);
  path('M-24 3 L-32 44 Q-7 61 22 43 L18 16Z',sienna,ink,2.7);
  path('M-11 19 L13 43 L21 15',shade);
  // Sharp, turned profile
  path('M-29 5 Q-39 -24 -12 -34 Q18 -43 30 -20 L31 -6 L28 -4 L37 8 L31 10 L31 14 L28 16 L30 18 L28 21 Q31 31 19 30 L0 25 L-19 9Z',a?'#976449':skin,coal,2.5);
  path('M-21 -19 L31 -15 L24 -6 L30 -1 L19 0 L6 7 L17 10 L20 22 L27 22 L26 28 L10 25 L-13 14Z',sienna);
  path('M6 2 L23 -1 L31 -2 L23 4 L17 4 L23 2Z',light);
  path('M26 -8 L29 -4 L23 0 L18 -1 L8 -9 L20 -4Z',coal);
  path('M10 -2 L27 0 L26 4 L21 4 L23 1Z',ink);
  path('M29 -2 L36 7 L28 7 M27 11 L31 11 L31 14 L22 14',light);
  path('M18 14 L31 13 L28 15 L23 15 M28 18 L24 18 L27 19 M7 4 L15 7 L13 7',coal);
  if(a){
    path('M-26 -6 L6 3 L30 4 L35 12 L28 32 L6 45 L-29 29Z','#191d29',coal,2.6);
    path('M0 12 L30 6 L3 17 L28 14 L2 29 L21 27 L10 35 L-9 25Z','#394051');
    path('M-34 13 L-20 25 L-13 -10Z',coal);
    path('M-42 31 Q-25 19 3 34 L27 26 L37 40 L26 54 L-5 48 L-38 53Z','#6e231f',coal);
    path('M-34 32 L-13 31 L16 40 L32 33 M-33 43 L-8 39 L6 45',null,'#c24b32',2.3);
    path('M12 -3 L29 -3 L24 1 L20 1Z','#ffc773');
    if(b.released){
      oval(22,0,7.8,5,'#fffddd',-.1,coal,1.8);oval(25,-1.7*(b.stare||0),2,2.9,coal);
    }
    if(b.fear)disbelief(b,m.t);
    // Woven travelling hat, warm rim on the lit edge.
    const stare=b.stare||0,fear=b.fear||0,jolt=b.startle||0;
    local([1-5*fear,-16-8*stare-12*fear-6*jolt],.025-.052*stare-.066*fear-.11*jolt);
    path('M-89 9 Q-9 28 86 6 Q21 -15 -4 -42Z',coal,ink,2.3);
    path('M-90 9 Q-62 -3 -12 -47 L5 -49 Q34 -26 88 7 Q-15 -3 -90 9Z','#25212a',coal,3);
    path('M-82 5 L-13 -45 L-37 -13 L-5 -46 L-10 -14 L4 -45 L37 -6 L17 -34 L78 3Z','#51423b');
    for(let i=-10;i<=10;i++){
      let x=i*7.65;
      path('M'+[-3+i*.76,-46+Math.abs(i)*.33]+' Q'+[x*.55,-17]+' '+[x,4+Math.abs(i)*.2],null,i%3?coal:'#b48951',i%3?1.5:1.1)
    }
    path('M-57 -11 Q-9 -18 58 -11 M-31 -28 Q-2 -31 29 -27',null,'#171725',2.5);
    path('M-91 9 Q-15 -4 88 7 M-87 11 Q-21 2 83 9',null,'#c5914d',2.3);
    path('M-9 -46 Q-2 -54 9 -44Z',gold,ink);
    c.restore();
    if(b.alarm){
      c.save();c.globalAlpha=b.alarm;
      oval(22,1,7.8,4.5,'#fffddd',-.1,coal,1.6);oval(25,2,2.1,3.05,coal);
      local([-4,9+6*ramp(1.80,2.54,m.t)],.25);
      path('M0 -9 Q-8 3 -5 6 Q0 11 4 6 Q7 2 0 -9Z','#aadae3',coal,1.6);
      oval(1,2.5,1.7,2.4,'#fff');c.restore();c.restore()
    }
    path('M-59 '+(2-5*stare-7*fear)+' Q-42 53 0 45 M-45 '+(-1-5*stare-8*fear)+' Q-23 59 20 43',null,'#b5854a',1.4);
  }else{
    const sw=sin(phase*4)*8-13*m.lift+(b.impact||0)*36-12*(b.shout||0);
    path('M-16 -22 Q-66 -62 -87 '+(-7+sw)+' Q-107 '+(25+sw)+' -153 '+(3+sw)+' Q-110 '+(42+sw)+' -72 6 L-91 25 Q-62 14 -49 0 L-29 -2Z',ink,coal,2.8);
    for(let j=0;j<6;j++)path('M-25 -21 Q-55 '+(-47+j*4)+' -84 '+(-12+sw+j*4)+' Q-105 '+(18+sw+j*3)+' '+[-155+j*8,sw+j*6],null,j%2?'#414659':coal,1.6);
    path('M-33 -15 Q-31 -48 8 -38 L4 -44 Q24 -40 36 -26 L32 -32 Q47 -22 38 -6 L32 -16 L34 -2 L22 -16 L10 -8 L3 8 L-1 0 L-11 24 L-17 10 L-33 30 L-28 15 L-40 19 L-34 3 L-46 7 L-37 -16 L-51 -13 L-34 -29Z',ink,coal,2.2);
    path('M-33 -21 Q-11 -45 16 -33 L-5 -32 L-26 -20 L-7 -25 L-31 -12 M11 -33 L26 -29 L36 -16 L19 -27Z','#3b4658');
    path('M-4 1 C-15 -15 -21 8 -7 12 L-2 10',skin,ink,1.7);
    path('M-2 -2 L-11 -3 L-6 7 L-8 2 L-4 3 M21 -18 L14 0 L18 -10 L8 -5 L16 -21',ink);
    path('M-39 -21 Q-9 -12 31 -21 L32 -13 Q-1 -1 -39 -11Z','#bc2b22',ink,1.6);
    path('M-37 -19 Q-4 -11 30 -19',null,'#f0623b',2);
    path('M-27 4 Q-35 31 -50 33 M27 -26 Q39 -5 36 3 M-20 -16 Q-3 -4 -4 16 M1 -18 L2 9',null,coal,2.1);
    if(b.mouth!==undefined)startled(b,m.t);
    if(b.glare)indignant(b);
    path('M-20 26 L6 43 L24 33 L31 46 L13 53 L-28 37Z','#f4deba',ink);
  }
  c.restore()
}
function sleeve(b,near,face,m,phase){
  const a=face===1,[elbow,wrist,palm]=near?b.near:b.far,
    sh=add(b.shoulder,(near?-7:9)*face,near?1:-5),
    mid=a?(near?'#30394a':'#161c2a'):(near?'#f4e4c7':'#c5ab8d'),
    dark=a?'#151b2a':'#a47d67',highlight=a?'#525866':'#fff5d9';
  // Forearm and lacquered gauntlets
  local(elbow,dir(elbow,wrist),length2(elbow,wrist)/90,face);
  path('M-9 -15 Q12 -25 37 -20 L102 -8 L104 7 L52 14 Q21 25 -8 14Z',a?'#202636':skin,coal,2.6);
  path('M13 9 L64 6 L97 0 L96 8 L10 21Z',a?coal:sienna);
  path('M26 -21 Q54 -15 81 -14 L85 12 L29 19 L23 6Z',a?'#353640':'#d6cdb8',coal,2.3);
  for(let j=0;j<7;j++){
    let x=26+j*8,y=19-j*.94;
    path('M'+[x,-y]+' l8 0 '+[j%2?-4:5,y*2-2]+' l-8 1Z',a?ink:(j%3?'#d9cbb1':'#f8eac7'),a?'#9b7250':'#846b5f',1.3)
  }
  path('M28 6 L82 4 L82 11 L26 19Z','#0a0c1955');
  if(a){
    path('M32 -14 L79 -9 L77 5 L33 8Z','#222533',coal);
    for(let j=0;j<5;j++)oval(35+j*10,-5,1.45,2,gold)
  }
  c.restore();
  // A hanging sleeve is suspended from the upper arm. Its lower edge lags the cut.
  const tilt=dir(sh,elbow),L=Math.max(55,length2(sh,elbow)),drift=sin(phase*4)*4-28*(a?m.load:m.lift)-10*m.shock;
  local(sh,tilt,1,face);
  const dx=(cos(tilt)*drift+sin(tilt)*39),dy=Math.max(16,face*(-sin(tilt)*drift+cos(tilt)*56)),
    drop=[L+dx,dy+15], root=[dx*.82-8,dy*.72+19],
    end=[L+8,-21],corner=[L+12,14];
  path('M-27 -8 Q-23 -39 10 -34 Q35 -34 '+end+' L'+corner+' L'+drop+' Q'+[L*.4+dx,dy+31]+' '+root+' Q-22 27 -27 -8Z',mid,coal,3.1);
  path('M-17 10 L'+[L-6,13]+' L'+[L-26,6]+' L'+corner+' L'+drop+' Q'+[L*.4+dx,dy+31]+' '+root+'Z',dark);
  path('M-17 -18 Q-9 -36 21 -28 L'+[L-9,-20]+' L19 -21Z',highlight);
  path('M-14 3 L'+[L-10,10]+' L12 10 L'+[L-17,18]+' L-5 17 M12 -13 L'+[L-2,-14]+' L38 -10Z',dark);
  path('M'+[L+5,-21]+' L'+[L+7,14]+' L'+[drop[0]-5,drop[1]],null,a?'#a17d53':'#725443',2.1);
  path('M-16 8 Q12 18 '+[drop[0]-14,drop[1]-7]+' L'+[L*.65+dx,dy+16]+' L5 15Z',a?'#262d3d':'#d0ab84');
  path('M'+[L-13,4]+' L'+[L+dx-12,dy+9]+' L'+[L+dx-21,dy+3]+'Z',a?coal:'#c29872');
  if(near)crest(9,-6,12,a?'#dfbc85':'#4d4250');
  c.restore();
}
function fist(hand,sword,near){
  local(hand,sword.angle,1,1);
  path('M-14 -6 L-9 -11 Q-6 -13 -1 -11 L10 -10 Q17 -8 15 1 L13 9 L6 12 L-12 10Z',aSkin(near),coal,2);
  for(let j=0;j<4;j++){
    let x=-13+j*6.8;
    path('M'+[x,-5]+' q4 -4 7 0 l-1 11 q-2 4 -6 0Z',near?'#c9926c':'#ac7556',shade,1.35)
  }
  path('M-12 -6 Q1 -12 7 -7 L13 -2 L8 0 L2 -3 L-7 1Z',skin,shade,1.5);
  path('M-11 -7 L1 -9 M11 -4 L10 3',null,pale,1.4);c.restore()
}
function aSkin(n){return n?skin:sienna}
function palmArt(p,near,m,open){
  const r=open??m.b[near?'nearAngle':'farAngle']??(-(near?.47:.25)*(1-m.lock)-.48*m.lock);
  local(p,r,(open===undefined?1:-1)*(near?1:.94),1);
  path('M-6 24 Q-7 15 -12 4 L-18 -6 Q-20 -12 -16 -12 Q-12 -11 -9 -6 L-11 -23 L7 -22 Q13 -21 13 -9 L14 4 L12 23Z',near?skin:'#b57556',coal,2.3);
  for(let j=0;j<4;j++){
    const x=-10+j*5.85,d=[32,37,34,27][j],s=(j-1.5)*(1+2*(1-m.lock));
    path('M'+[x,-10]+' L'+[x+s-1,-d+4]+' q2 -7 5 -2 L'+[x+5,-11],near?'#e3ae83':'#b47452',ink,1.55);
    stroke([[x+s,-d+10],[x+s+3,-d+10]],shade,.8)
  }
  path('M-16 -10 Q-14 -12 -8 -2 L-3 0 M-7 -13 L-5 -1 M-1 -12 L-1 -3 M6 -11 L5 5',null,near?pale:skin,1.3);
  path('M-5 17 L7 4 L12 -10 L13 6 L10 21 L1 21Z',near?sienna:shade);
  path('M-6 19 L11 17 L13 28 L-4 30Z','#dfc8a1',ink,1.6);
  c.restore()
}
function katana(s,m,phase){
  local(s.guard,s.angle);
  path('M-86 -6 Q-59 -8 -1 -6 L0 7 L-86 6Z',red,coal,2.2);
  for(let i=-81;i<-7;i+=9)path('M'+[i,0]+' l5 -5 4 5 -4 5Z',coal,gold,.6);
  path('M-88 -7 h6 v14 h-6Z M-9 -7 h9 v14 h-9Z',gold,coal);
  path('M0 -6 Q148 -6 266 -11 Q257 -1 244 0 Q152 8 0 7Z','#fbfaff',coal,2.6);
  path('M0 -5 Q150 -6 264 -10 L234 -5 Q91 1 0 -1Z','#6c7c92');
  path('M7 3 Q96 3 248 -3',null,'#c3d7df',1.8);
  path('M2 -7 L19 -7 L19 7 L2 7Z',gold,coal,1.4);
  oval(0,0,5,21,'#69513c',0,coal,2.2);oval(1,-1,2,18,gold);oval(2,0,1.6,11,coal);
  const glint=(phase*0.53)%2.45;
  if(mode==='home' && glint<1){
    const f=m.u>.34?norm(.34,.91,m.u):glint;
    local([25+222*f,spine(25+222*f)]);
    c.globalAlpha*=.92*sin(pi*f);
    path('M-51 0 L-5 -3 L0 -21 L3 -3 L50 0 L3 3 L0 21 L-5 3Z','#ffffff');
    c.restore()
  }
  c.restore();
}
function scene(m,phase,spacing){
  const {a,b,sword}=m,embedded=!m.success&&m.t>=strikeTime;
  function gripArt(near){
    const arm=near?a.near:a.far;
    if(a.released)palmArt(arm[2],near,m,arm[3]);
    else fist(arm[2],sword,near)
  }
  for(let [body,f] of [[b,-1],[a,1]]){
    const left=f===1,wind=left?38*m.load+10*m.shock:9*m.brace+14*m.lift+82*Math.abs(body.backPitch||0);
    c.save();c.translate((left?-26:75)*spacing,0);
    for(let j of ['back','front']){
      const p=body[j][1];
      oval(p[0],785,89,j==='front'?8:6,'#10112580');
      tabi(p,f,j==='back',body[j+'Pitch']??(left?(j==='front'?-.21*sin(pi*m.step):.18*m.load):0))
    }
    pleats(body,f,false,wind,phase);
    local(body.hip,0,f,1);
    path('M-46 -12 Q-59 47 -78 74 L-40 65 L-24 73 L65 89 L40 -14Z',left?'#121726':'#1a2a42');
    path('M-15 2 L-50 68 L12 26 L-33 74 L45 38Z',coal);
    path('M-41 -3 Q-52 45 -71 66 L-55 35 L-61 63 L-36 4Z',left?'#282d3c':'#304360');c.restore();
    pleats(body,f,true,wind*.55,phase);
    streams(add(body.head,-f*25,left?37:-15),f,phase,left?m.load:m.lift,!left);
    sleeve(body,false,f,m,phase);
    if(!left)palmArt(b.far[2],false,m);
    bodyCloth(body,f,wind,phase);
    // Occlude the last segment inside the hair. The guard follows the head.
    if(!left&&embedded)katana(sword,m,phase);
    portrait(body,f,m,phase);c.restore()
  }
  c.save();c.translate(-26*spacing,0);
  if(!embedded)katana(sword,m,phase);
  gripArt(false);
  sleeve(a,true,1,m,phase);gripArt(true);
  c.restore();c.save();c.translate(75*spacing,0);
  sleeve(b,true,-1,m,phase);palmArt(b.near[2],true,m);c.restore()
}
