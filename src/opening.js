// Timings measured from the first downbeat. The last drum and the first catch coincide.
const OP={turn:3.325,cut:6.64,duel:7.40,hit:9.4,
  verses:['何事も皆偽りの世の中に','死ぬるばかりぞ誠なりける']};
const drumTrack="/*TAIKO*/";
let intro=null,scoreBuffer=null,scorePlay=null,scoreRequest=0,scoreOrigin=null;
function loadDrums(decoder=ctx){
  if(!decoder)return;
  scoreBuffer??=decoder.decodeAudioData(Uint8Array.from(atob(drumTrack.split(',')[1]),v=>v.charCodeAt(0)).buffer)
}
function stopDrums(){
  ++scoreRequest;
  if(scorePlay){scorePlay.stop();scorePlay.disconnect();scorePlay=null}
}
async function playDrums(){
  stopDrums();
  if(!ctx||muted||document.hidden||scoreOrigin==null)return;
  const request=scoreRequest;
  try{
    loadDrums();
    const data=await scoreBuffer;
    if(request!==scoreRequest||scoreOrigin==null)return;
    const age=tick()-scoreOrigin,offset=age<.04?0:age;
    if(offset>=data.duration)return;
    const src=ctx.createBufferSource(),amp=ctx.createGain();
    src.buffer=data;
    // Leave space for the cue and the ringing steel just before contact.
    const now=ctx.currentTime;
    amp.gain.setValueAtTime(offset<8.65?.73:.49,now);
    if(offset<8.65)amp.gain.setValueAtTime(.73,now+8.65-offset);
    if(offset<9)amp.gain.linearRampToValueAtTime(.49,now+9-offset);
    src.connect(amp).connect(ctx.destination);
    src.onended=()=>{src.disconnect();amp.disconnect();if(scorePlay===src)scorePlay=null};
    scorePlay=src;src.start(0,offset)
  }catch{scoreBuffer=null}
}
function endScore(){stopDrums();scoreOrigin=null}
function openDuel(){
  if($('info').open)$('info').close();
  unlock();show('intro');
  intro={start:tick()};scoreOrigin=intro.start;
  playDrums();renderIntro(intro.start)
}
function skipOpening(){
  if(mode!=='intro')return;
  endScore();intro=null;start()
}
function renderIntro(now){
  const t=now-intro.start;
  if(t>=OP.duel){
    const origin=intro.start;
    intro=null;start(origin);renderPlay(now);return
  }
  const verse=t<OP.cut?OP.verses[+(t>=OP.turn)]:'';
  if($('line').textContent!==verse)$('line').textContent=verse;
  drawIntro(t)
}
// All title art is generated at display resolution, then reused between cuts.
function sheet(w,h,paint){
  const layer=document.createElement('canvas');layer.width=w;layer.height=h;
  const scene=c;c=layer.getContext('2d');c.lineCap='round';c.lineJoin='round';
  try{paint()}finally{c=scene}
  return layer
}
const panels=[],writing=[],shards=[];
function inkLandscape(right){
  const rand=randomStream(351+right);
  c.fillStyle='#0d1220';c.fillRect(0,0,1600,900);
  c.save();if(right){c.translate(1600,0);c.scale(-1,1)}
  c.globalAlpha=.26;
  c.drawImage(bg,0,-30,1740,1090);
  c.restore();
  const sky=c.createLinearGradient(0,0,0,900);
  sky.addColorStop(0,'#0c0c1c72');sky.addColorStop(.49,'#0b1121db');
  sky.addColorStop(.78,'#10152830');sky.addColorStop(1,'#050c17c9');
  c.fillStyle=sky;c.fillRect(0,0,1600,900);
  // Scarlet moon and a dry, irregular gilt edge.
  local([right?1225:348,438],-.22);
  const sun=c.createLinearGradient(0,-380,0,380);
  sun.addColorStop(0,'#ee6139');sun.addColorStop(.42,'#b62519');sun.addColorStop(1,'#43161f');
  oval(0,0,359,359,sun);
  for(let j=0;j<47;j++){
    const radius=341+rand()*43,start=rand()*2*pi;
    c.beginPath();c.arc(0,0,radius,start,start+rand()*1.8+.06);
    c.lineWidth=rand()*3+.4;c.strokeStyle=j%5?'#a322209c':'#ffc987cd';c.stroke()
  }
  for(let j=0;j<690;j++){
    const a=rand()*2*pi,r=348+rand()**4*65;
    oval(r*cos(a),r*sin(a),.35+rand()*3,rand()*1.8,j%4?'#9e2b28':'#ffcc87',a+pi/2)
  }
  c.restore();
  // Faint flecks of gold leaf and fibres in the ink.
  for(let j=0;j<5100;j++){
    const x=rand()*1600,y=rand()*900,r=rand();
    c.fillStyle=j%12?'#080d1f34':'#ffcf8d66';
    c.fillRect(x,y,1+r*r*5,rand()*1.6+.35);
  }
  for(let j=0;j<8;j++){
    const x=rand()*1600,y=rand()*860;
    for(let k=0;k<22;k++){
      const d=rand()**3*133,a=rand()*pi*2;
      oval(x+d*cos(a),y+d*sin(a),rand()*3.6,rand()*1.5,'#f7bc6680',a)
    }
  }
  const tone=c.createRadialGradient(800,410,300,800,410,915);
  tone.addColorStop(0,'#06081700');tone.addColorStop(1,'#03040d96');
  c.fillStyle=tone;c.fillRect(0,0,1600,900)
}
function paintVerse(n){
  const rand=randomStream(19211+n),str=OP.verses[n],offsets=[0,3,7,str.length];
  for(let column=0;column<3;column++){
    const x=(n?653:1345)-column*190,sy=(n?149:180)+column*(n?78:95);
    const letters=str.slice(offsets[column],offsets[column+1]);
    const tile=sheet(190,667,()=>{
      [...letters].forEach((ch,k)=>{
        const kanji=ch.charCodeAt(0)>0x4000,accent=ch==='偽'||ch==='誠';
        const size=accent?136:kanji?123:106;
        local([95+(rand()-.5)*7,85+114*k+(!n&&column===1&&k>0?19:0)+(!n&&column===0&&k>0?9:0)],(rand()-.5)*.066);
        c.font=size+'px Yuji,serif';c.textAlign='center';c.textBaseline='middle';
        c.shadowColor='#070914';c.shadowBlur=11;c.shadowOffsetY=5;
        c.fillStyle=accent?'#ffc16b':'#fff1d0';
        c.fillText(ch,0,0);c.shadowColor='transparent';
        c.fillText(ch,0,0);
        c.restore()
      })
    });
    writing.push({n,column,x,y:sy,tile})
  }
}
function titlePortrait(t,n){
  const first=!n,face=first?1:-1,progress=clamp(t/3.35);
  const start=1-ramp(0,.28,t),focus=ramp(.14,2.9,t);
  const scale=(first?6.23:7.67)*(1+.055*progress+.06*start);
  const x=first?252+28*progress-44*start:1264-57*progress+48*start,
    y=(first?527:468)+4*sin(t*3)+start*27;
  const body={head:[0,0],shoulder:[-17*face,56],hip:[-48*face,184],
    tilt:face*(.12-.155*focus),near:[[-20*face,150],[-2*face,232],[8*face,245]]};
  const m={load:0,lift:0,miss:0,shock:0,success:true,t:-1};
  local([x,y],0,scale,scale);
  streams([-face*25,first?37:-15],face,t,.7,!first);
  bodyCloth(body,face,0,t);
  portrait(body,face,m,t);
  sleeve(body,true,face,m,t);
  // Ink the pupils in the close view and narrow the eyelids on the beat.
  local(body.head,body.tilt,face,1);
  const gaze=ramp(.12,.95,t);
  if(first){
    c.globalAlpha=gaze;
    path('M9 -1 L29 -1 Q24 5 17 3Z','#f5bb72',coal,.86);
    oval(22.8,.85,2.3,1.95,coal);oval(24,.4,.6,.6,'#fff9da')
  }else{
    local([22,1],.035,1,.42+.58*gaze);
    path('M-11 -4 L7 -1 L5 3 Q-3 5 -11 -4Z','#fff2ce',coal,1.02);
    oval(1.8,.23,2.54,2.65,'#54251c',0,coal,.76);
    oval(2.7,.5,1.28,1.77,coal);oval(2.86,-.78,.72,.72,'#ffe8ac');
    path('M-13 -7 L8 -2 L7 -.2 L-8 -3Z',coal);
    c.restore()
  }
  c.restore();
  // An amber glint as the eyes rise.
  const blink=Math.pow(Math.max(0,sin((t-1.05)*pi/.63)),3)*(1-ramp(1.67,1.81,t));
  if(blink>0){
    local([face*22,body.tilt*face*22+1]);
    c.globalAlpha=blink*.8;glow(0,0,9,'#ff9825ab');
    path('M-15 0 L-1 -.7 L0 -4 L1 -.7 L17 0 L1 1 L0 4 L-1 1Z','#fff6cf');c.restore()
  }
  c.restore()
}
function drawPanel(t,n){
  const duration=t-(n?OP.turn:0),p=clamp(duration/3.34);
  const jolt=1-ramp(0,.21,duration);
  const z=1.05-.035*p+.033*jolt;
  local([800,450],0,z,z);c.drawImage(panels[n],-800,-450);c.restore();
  titlePortrait(duration,n);
  const v=c.createLinearGradient(0,617,0,900);
  v.addColorStop(0,'#080c1900');v.addColorStop(1,'#080a175f');
  c.fillStyle=v;c.fillRect(0,600,1600,300);
  whirl(t,'ink');
  for(const item of writing){
    if(item.n!==n)continue;
    const speed=duration-item.column*.255;
    if(speed<0)continue;
    const reveal=ramp(-.045,.42,speed),float=1-ramp(0,.35,speed);
    local([item.x+(n?-1:1)*(13*float+8*p),item.y-9*p+12*float]);
    c.beginPath();c.rect(-97,-85,196,667*reveal);c.clip();
    c.drawImage(item.tile,-95,-85);
    c.restore()
  }
}
// Prepaint small, two-tone petals. Angular velocity, lift and streamwise
// acceleration are evaluated from time, so scrubbing needs no particle history.
const petalsRng=randomStream(8828);
const fall=Array.from({length:788},(_,i)=>{
  const r=petalsRng;
  return [r()*2110,r()*1170,r()*2*pi,r(),r(),r()*5+1,i%6]
});
function makeOpeningArt(){
  // Predecode off the audio output path, so the first hit is ready on tap.
  try{
    loadDrums(new OfflineAudioContext(2,1,48000));
    scoreBuffer.catch(()=>{scoreBuffer=null})
  }catch{}
  for(let i=0;i<2;i++){
    panels.push(sheet(1600,900,()=>inkLandscape(i)));
    paintVerse(i)
  }
  const pinks=['#f6a8b1','#ffdcdd','#e55573','#d64256','#ff9d9f','#f67e94'];
  pinks.forEach((color,i)=>shards.push(sheet(80,54,()=>{
    local([40,27],0,34,26);
    path('M-1 .06 Q-.65 -.83 .28 -.82 Q.8 -.79 1 -.38 L.68 -.10 L1 .15 Q.52 .89 -.12 .65 Q-.54 .55 -1 .06Z',color,i===1?'#e999a1':'#bd3359',.038);
    path('M-1 .06 Q-.44 -.86 .29 -.8 Q.76 -.76 .98 -.38 L.64 -.14 Q-.26 -.41 -1 .06Z','#fff5ecab');
    path('M-.9 .08 Q-.02 -.25 .68 -.1 Q.02 -.03 -.9 .08Z','#ce204862');
    path('M-.91 .1 Q.18 .9 .95 .15 Q.56 .93 -.22 .62Z','#af284457');
    c.restore()
  })))
}
function whirl(t,layer){
  const ink=layer==='ink',near=layer==='near',time=t-OP.cut;
  if(!ink&&(time<-.3||time>=4.45))return;
  const gust=ink?.08+.48*ramp(5.45,6.7,t):1-ramp(2.15,4.28,time),
    start=ink?0:near?540:0,end=ink?56:near?fall.length:540,
    opacity=ink?.81:ramp(-.3,.17,time)*gust;
  if(!opacity)return;
  const origin=c.getTransform();
  c.save();
  const advance=ink?t*.204+1.1*ramp(5.6,6.9,t):time+.44*ramp(-.32,.8,time)+.39*ramp(1.13,2.91,time);
  for(let i=start;i<end;i++){
    const [ox,oy,a,depth,wind,v,col]=fall[i];
    const velocity=ink?290+wind*480:(near?1200:636)*(1+wind*.77),
      angle=a+advance*(2.51+wind*3.5),
      travel=ox-advance*velocity+cos(angle)*69,
      x=((travel%2110)+2110)%2110-255,
      spin=a+t*v*(ink?.6:2.1),
      wave=sin(advance*2.91+ox*.0055+oy*.0081)*127,
      fallY=oy+advance*(210+v*54)+wave+(ink?56:108)*sin(angle)+x*(ink?-.23:-.14),
      y=((fallY%1170)+1170)%1170-135;
    if(x<-85||y<-82||x>1688||y>982)continue;
    const size=ink?5+depth**3*18:near?8+depth**4*33:3+11*depth**2,
      thin=.09+.68*Math.abs(sin(spin*.82)),roll=sin(spin)*1.37+angle*.21,
      w=2.2*size,h=thin*1.8*size;
    let alpha=opacity;
    if(ink){
      if((x>804)===(t<OP.turn))alpha*=.29;
    }else if(near){
      // The gale can cross the frame, but leave the hands and the flash readable.
      const dist=Math.hypot((x-825)/565,(y-402)/236);
      alpha*=mix(.10,1,ramp(.63,1.22,dist))*(.95-.25*ramp(1.5,2.4,time));
    }else alpha*=.47+depth*.51;
    c.setTransform(origin);c.translate(x,y);c.rotate(roll);c.globalAlpha=alpha;
    c.drawImage(shards[col],-w*.5,-h*.5,w,h)
  }
  c.restore();
  if(layer==='far')billow(t)
}
// Two gust fronts sweep in opposing arcs across the opening of the shot.
function billow(t){
  const life=t-OP.cut;
  if(life<-.12||life>2.24)return;
  const transform=c.getTransform();
  c.save();
  for(let i=0;i<414;i++){
    const [ox,oy,a,depth,wind,v,col]=fall[i],curl=i<280?1:-1,
      age=life-(curl===1?-.08:.65),u=(age-.00019*ox)*(.76+v*.085),
      x=1900-2340*u;
    if(x<-105||x>1705)continue;
    const angle=5*u+a,scale=1.1-.4*u,
      y=(curl===1?533:381)+curl*(205*sin(5.9*u+.4)+123*cos(2.5*u+1.1))+
        (oy-585)*(.09+.15*wind)+68*sin(angle),
      rot=sin(v*age+a)*1.25-.4,
      size=(7+depth**4*26)*scale,
      alpha=(1-ramp(1.50,2.24,life))*(.48+.51*wind);
    if(y<-85||y>985)continue;
    c.setTransform(transform);c.translate(x,y);c.rotate(rot);
    c.globalAlpha=alpha*mix(.37,1,ramp(.12,.65,life));
    const h=size*(.14+.59*Math.abs(sin(3*angle)));
    c.drawImage(shards[col],-size,-h,2*size,2*h)
  }
  c.restore()
}
function bladeCut(t){
  if(t<-.115||t>.24)return;
  const length=ramp(-.115,.027,t),fade=1-ramp(.014,.235,t);
  local([800,442],-.235);
  c.globalAlpha=fade;
  const to=-970+length*2070;
  path('M-1090 -3 Q-400 -14 '+[to,-4]+' L'+[to,9]+' Q-430 16 -1090 1Z','#ce341eee');
  poly([[-945,2],[to-12,-7],[to+132,0],[to-141,5]],'#fff6d4');
  glow(to,0,141,'#ffcb70ed');
  path('M'+[to-260,0]+' l251 -9 9 -90 10 90 222 9 -220 5 -12 87 -9 -82Z','#fff');
  c.restore()
}
function drawIntro(t){
  c.setTransform(stage.width/1600,0,0,stage.height/900,0,0);
  c.lineCap='round';c.lineJoin='round';
  if(t<OP.cut){
    drawPanel(t,+(t>=OP.turn));
    bladeCut(t-OP.turn);
    if(t>OP.cut-.3)whirl(t,'near')
  }else{
    drawOpFight(t);
  }
  bladeCut(t-OP.cut)
}
function drawOpFight(t){
  const u=t-OP.hit,opts={...takes.success,duration:1.4,breath:t,gale:t,spacing:1-ramp(OP.cut,OP.duel+.37,t)},
    cue=(u+.40)/.22;
  draw(duel(u,opts),t,'play',opts,cue>=0?1-ramp(.25,1,cue):0)
}
function renderOpeningMovie(t){
  if(t<OP.duel)drawIntro(t);else drawOpFight(t);
}
