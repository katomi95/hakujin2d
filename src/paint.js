const $=id=>document.getElementById(id),stage=$('stage');
let c=stage.getContext('2d',{alpha:false});
function randomStream(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}
function calligraphy(){
  const main=c;c=$('mark').getContext('2d');c.scale(2,2);
  const rand=randomStream(192),black='#12141e';
  const g=c.createLinearGradient(0,65,0,315);
  g.addColorStop(0,'#c22616');g.addColorStop(1,'#e54b28a6');
  oval(218,192,144,144,g);
  for(let j=0;j<1900;j++){
    let t=rand()*pi*2,d=143+rand()*4;
    oval(218+cos(t)*d,192+sin(t)*d,rand()*1.45,rand()*1.5,'#be30228c')
  }
  c.globalCompositeOperation='destination-out';
  for(let i=0;i<650;i++){
    let y=rand()*250+60;
    oval(192+rand()*250,y,rand()*28,rand()*.85,'#0002');
  }
  c.globalCompositeOperation='source-over';
  // Pressure and dry bristles along a hand drawn centreline.
  function brush(points){
    const p=[],along=[];
    for(let i=1;i<points.length;i++){
      const [x,y,w]=points[i-1],[tx,ty,tw]=points[i],l=Math.ceil(Math.hypot(x-tx,y-ty)/2);
      for(let j=0;j<l;j++){
        const u=j/l;p.push([mix(x,tx,u),mix(y,ty,u),mix(w,tw,u)])
      }
    }
    for(let i=0;i<p.length;i++){
      const d=dir(p[Math.max(0,i-3)],p[Math.min(i+3,p.length-1)])+pi/2;
      along.push(d)
    }
    const track=(s,noise)=>p.map(([x,y,w],i)=>at([x,y],w*s+rand()*noise,along[i]));
    poly([...track(-.8,2),...track(.78,2).reverse()],black);
    for(let n=0;n<35;n++){
      let s=(rand()>.5?1:-1)*(.66+rand()*.46),pts=track(s,1.7);
      stroke(pts.slice(Math.floor(rand()*.12*p.length),Math.ceil((.75+rand()*.25)*p.length)),n%4?black:'#29212bc9',rand()*1.9)
    }
    for(let n=0;n<16;n++){
      let [x,y,w]=p[Math.floor(rand()*p.length)];
      oval(x+(rand()-.5)*(w+17)*2.5,y+(rand()-.5)*(w+10)*2,rand()*2.1,rand()*2,black)
    }
  }
  // 白
  brush([[250,14,1],[258,24,16],[250,40,18],[218,75,11],[182,98,.4]]);
  brush([[127,92,1],[148,98,15],[165,114,17],[175,188,14],[177,230,16],[175,249,1]]);
  brush([[150,107,2],[182,100,11],[265,83,12],[298,75,19],[317,85,19],[311,125,17],[302,209,19],[294,238,17],[279,247,.4]]);
  brush([[161,161,2],[203,147,10],[241,138,14],[266,144,.5]]);
  brush([[164,225,3],[205,215,12],[270,204,15],[299,213,6]]);
  // 刃
  brush([[109,306,.5],[135,314,16],[206,304,10],[320,279,16],[346,293,22],[339,342,17],[323,416,20],[303,468,24],[284,489,19],[267,479,11],[235,444,.2]]);
  brush([[226,307,.5],[244,324,21],[235,355,16],[207,410,12],[166,463,8],[99,503,.2]]);
  brush([[147,355,1],[187,366,10],[230,382,13],[261,401,19],[276,417,13],[277,430,.3]]);
  c=main
}
const rng=randomStream(113);
const petals=Array.from({length:78},(_,i)=>[rng()*1930,rng()*1010,rng()*pi*2,24+rng()*45,2+rng()*5+(i>71?4:0)]);
function sakura(phase,m,front){
  const impulse=m.success&&m.t>0?1-Math.exp(-4*m.t):0;
  for(let i=front?55:0;i<(front?petals.length:55);i++){
    const [x,y,a,v,r]=petals[i],z=a+phase*.87,sp=impulse*sin(a*73)*v;
    const xx=((x+phase*v+54*sin(z)+sp*3+1910)%1910)-150,
      yy=((y+phase*v*.57+sin(1.6*z)*28-sp+1040)%1040)-70;
    local([xx,yy],z*1.91,r,r*(.14+Math.abs(sin(phase*2+a))*.55));
    c.globalAlpha=front?.91:.69;
    path('M-1 0 Q-.55 -1.4 1 -.5 L.57 -.09 L1 .25 Q.12 1.15 -1 0Z',i%3?'#ed8884':'#ffb7b4','#ab353d88',.12);
    path('M-1 0 Q-.55 -1.05 1 -.5 L.57 -.09Z','#ffe3dd');
    c.restore()
  }
}
function glow(x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#ffec9b00');
  oval(x,y,r,r,g)
}
function impact(m,phase){
  const t=m.t;
  if(t<0 || t>.57 || !m.success)return;
  const [x,y]=m.sword.contact,q=1-t/.57;
  local([x,y]);const random=randomStream(105);
  c.globalAlpha=q*q;
  if(t<.125){
    glow(0,0,110,'#ffffffed');
    path('M-190 48 L-12 -3 L-44 -115 L4 -10 L200 -57 L14 4 L47 113 L-3 9Z','#fffce2');
    oval(0,0,32+t*520,32+t*520,null,0,'#fff5cf',3)
  }
  for(let i=0;i<53;i++){
    let a=random()*2*pi,d=20+(47+random()*260)*(1-q*q);
    const p=at([0,178*t*t],d,a);
    stroke([p,at(p,4+random()*25*q,a)],i%2?'#ffbe4f':'#fff9df',1+random()*3.5);
    if(i%3===1)glow(p[0],p[1],16,'#ff9835')
  }
  c.restore()
}
function flash(m,v){
  const s=m.sword, p=at(s.guard,200,s.angle,-6);
  local(p,s.angle);
  c.globalAlpha*=v;
  glow(0,0,113,'#e67927ed');
  glow(0,0,180,'#fff5d7');
  path('M-202 0 L-10 -10 L0 -91 L10 -10 L178 -1 L9 9 L0 86 L-9 10Z','#fff');
  path('M-53 -55 L0 -7 L54 -56 L7 0 L58 52 L0 5 L-58 52 L-6 0Z','#fff');
  c.restore()
}
function bonk(m){
  const t=m.t-strikeTime;
  if(t<0||t>.59)return;
  const focus=add(m.b.head,-15,-34);
  local(focus);
  if(t<.146){
    const k=1-ramp(.028,.146,t);
    c.globalAlpha=k;
    const burst=[];
    for(let j=0;j<24;j++){
      const r=(j%2===0?69+43*sin(41*j+2):26)*(1+t*4);
      burst.push(at([0,0],r,j*pi/12+.07))
    }
    glow(0,0,125,'#ffc634e6');
    poly(burst,'#ffd76b',coal,2.3);
    c.scale(.7,.7);poly(burst,'#fff9d8');c.scale(1/.7,1/.7);
  }
  if(t>.016){
    c.globalAlpha=1-ramp(.29,.46,t);
    for(let j=0;j<4;j++){
      const rot=[-3,-2.1,-1.02,-.36][j],
        d=45+(j%2?89:120)*ramp(0,.29,t),
        p=at([0,t*t*290],d,rot);
      local(p,(j%2?1:-1)*t*6);
      const star=[];
      for(let i=0;i<10;i++)star.push(at([0,0],(i%2?7:17)*(j%2?1:.76),i*pi/5));
      poly(star,'#ffd044',coal,2.6);
      stroke([[-4,0],[1,-4]],'#fff7df',2.5);c.restore()
    }
  }
  c.restore();
  if(t>.13){
    local(m.a.head);
    c.globalAlpha=ramp(.13,.19,t)*(1-ramp(.4,.59,t));
    path('M-51 -67 L-77 -104 L-62 -110Z M-26 -72 L-31 -126 L-14 -125Z M-5 -72 L13 -110 L26 -103Z',coal);
    c.restore()
  }
}
function balloon(m){
  const b=m.b,t=m.t;if(!b.shout)return;
  const spring=b.shout*(1+.055*Math.exp(-13*Math.max(0,t-.813))*sin(35*(t-.776))),
    origin=[1257,215], end=add(b.head,43,-37);
  // Scale out from the speaker, keeping the tail anchored at his temple.
  const width=.92, height=.96;
  local(between(end,origin,spring),0,width*spring,height*spring);
  const tip=[(end[0]-origin[0])/width,(end[1]-origin[1])/height];
  const contour='M-172 68 Q-220 43 -209 -13 Q-201 -71 -143 -88 L-151 -106 L-104 -98 Q-37 -127 48 -107 L78 -124 L82 -106 Q155 -101 185 -55 L209 -63 L199 -33 Q231 14 191 57 L198 76 L169 74 Q117 115 54 105 L36 121 L13 108 Q-48 119 -96 100 L'+tip+' L-132 91 Q-148 87 -172 68Z';
  c.save();c.translate(4,6);path(contour,'#582b23a6');c.restore();
  path(contour,'#fff9e7',coal,5.8);
  path('M-187 -34 Q-179 -56 -154 -65 M119 86 Q150 77 165 57 M-85 -91 Q-58 -102 -34 -99',null,coal,2.5);
  c.rotate(-.057);c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=c.strokeStyle=coal;c.lineWidth=1.5;
  c.font='78px Yuji, "Yu Mincho", serif';
  const rows=[punchline.slice(0,4),punchline.slice(4)];
  rows.forEach((s,i)=>{
    const x=i?12:-5,y=i?35:-42;
    c.strokeText(s,x,y);c.fillText(s,x,y)
  });
  c.restore()
}
// Stage the retort in a close two-shot. Keep both palms, the guard and both
// faces in the frame even on portrait displays.
function retortBalloon(m){
  if(!m.b.shout)return;
  const elapsed=m.t-retortTime,
    pop=m.b.shout*(1+.045*Math.exp(-12*Math.max(0,elapsed-.08))*sin(33*(elapsed-.045))),
    anchor=add(m.b.head,37,-40),center=[838,310],
    origin=between(anchor,center,pop),
    tail=[anchor[0]-center[0],anchor[1]-center[1]];
  local(origin,0,pop,pop);
  const d='M-164 14 L-144 1 L-177 -35 L-140 -31 L-145 -55 L-101 -47 L-89 -67 L-57 -51 L-25 -71 L-9 -53 L42 -68 L51 -51 L94 -74 L104 -52 L146 -47 L143 -33 L183 -26 L159 -10 L177 8 L146 13 L158 42 L119 34 L109 54 L72 42 L56 64 L25 48 L-10 66 L-32 49 L-51 58 L-64 40 L'+tail+' L-97 44 L-144 61 L-134 45 L-169 44 L-148 25Z';
  c.save();c.translate(3,4);path(d,'#8c2e22');c.restore();
  path(d,'#fff8dd',coal,3.5);
  c.rotate(-.084);
  c.font='57px Yuji, "Yu Mincho", serif';c.lineWidth=1.5;
  c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<retort.length;i++){
    local([-109+i*56,-2+(i%2?2:0)],i===4?.11:0,i===0?1.095:1,i===0||i===4?1.17:1);
    c.fillStyle=c.strokeStyle=i===4?'#ba2b1e':coal;
    c.strokeText(retort[i],0,0);c.fillText(retort[i],0,0);c.restore()
  }
  c.restore()
}
function advanceAccents(m){
  for(let i=0;i<footfalls.length;i++){
    const age=m.t-footfalls[i];if(age<-.068||age>.23)continue;
    const foot=m.b[i%2?'back':'front'][1];
    local(foot);c.globalAlpha=.92*ramp(-.068,.015,age)*(1-ramp(.04,.23,age));
    for(let j=0;j<4;j++){
      const x=50+10*j+age*(200+j*84),y=10-j*3-21*age*(j+1);
      path('M'+[x,y]+' l'+[33+j*7,-2-j]+' l'+[-26-j*5,4+j]+'Z','#ffe5b5');
      oval(x+43+j*5,y-j*1.8,2.4,1.5,pale)
    }
    c.restore()
  }
  const age=m.t-retortTime;
  if(age<0||age>.73)return;
  local(m.a.head);
  c.globalAlpha=ramp(.02,.14,age)*(1-ramp(.32,.73,age));
  path('M-27 -64 L-52 -94 L-37 -99Z M-8 -71 L-13 -118 L3 -118Z M11 -68 L25 -101 L38 -93Z',coal);
  c.restore();
  local(m.b.head);
  c.globalAlpha=ramp(0,.08,age)*(1-ramp(.20,.46,age));
  path('M-46 13 L-101 12 L-91 20Z M-47 20 L-89 28 L-80 33Z M-47 27 L-69 38 L-63 39Z','#a52a20');
  c.restore()
}
function draw(m,phase,mode,options={},light=0){
  const s=m.sword, t=m.t, playing=mode==='play',replay=mode==='replay';
  c.setTransform(stage.width/1600,0,0,stage.height/900,0,0);
  c.lineCap='round';c.lineJoin='round';
  const walk=m.success?ramp(.23,1.61,t):0,
    close=m.success?ramp(1.54,1.92,t):0,
    zoom=mode==='home'?1:1+.04*ramp(.2,1,m.u)+(m.success?
      .13*ramp(-.17,.18,t)-.09*ramp(.24,.52,t)+.775*close+.048*close*(1-ramp(1.92,2.085,t)):
      .017*ramp(.1,.25,t)+.014*ramp(.72,.85,t));
  c.save();
  const shake=m.success?(playing&&t>=0?Math.exp(-20*t)*8:0):
    (playing||running)&&t>=strikeTime?Math.exp(-19*(t-strikeTime))*11:0;
  c.translate(800+shake*sin(t*148),472+shake*cos(t*173));c.scale(zoom,zoom);
  c.translate(-800+57*walk+74*close,-472+34*close);
  c.drawImage(bg,0,0,1600,900);
  if(playing&&light>0){c.fillStyle='rgba(19,16,37,'+(.16*light)+')';c.fillRect(0,0,1600,900)}
  sakura(phase,m,false);
  if(options.gale!=null)whirl(options.gale,'far');
  if(m.u>.47 && (t<0||(!m.success&&t<strikeTime))){
    let a=[],b=[];
    for(let n=0;n<=8;n++){
      let o=duel(t-n*.011,options).sword;
      a.push(o.tip);b.push(at(o.guard,31,o.angle))
    }
    const g=c.createLinearGradient(...a[0],...a[8]);g.addColorStop(0,'#fffffff0');g.addColorStop(1,'#e8f2ff00');
    poly([...a,...b.reverse()],g);stroke(a,'#fff9e99e',2);
  }
  scene(m,phase,mode==='home'?1:(options.spacing||0));
  if(light>0)flash(m,light);
  if(playing || (replay&&running&&t>.012))impact(m,phase);
  if(!m.success&&(playing||running))bonk(m);
  if(m.success&&t>.5)advanceAccents(m);
  sakura(phase,m,true);
  if(options.gale!=null)whirl(options.gale,'near');
  if(m.success)retortBalloon(m);else balloon(m);
  c.restore()
}
