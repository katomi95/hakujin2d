let mode='home',win=0,best=0,round,reel=0,running=true,rate=.5,muted=false,ctx,epoch=0,last=0,pausedAt=null;
const tick=()=>performance.now()/1000, storeKey='hakujin.record.v1', speeds=[.25,.5,1];
try{best=Number(localStorage.getItem(storeKey))||0;muted=localStorage.getItem('hakujin.mute')==='1'}catch{}
function soundUI(){
  $('sound').classList.toggle('is-off',muted);
  $('sound').setAttribute('aria-label',muted?'音を入れる':'音を切る')
}
function unlock(){
  if(muted)return;
  try{ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume()}catch{}
}
// Only non-musical game effects. Filtered air, wooden footfall and a metallic impact.
function fx(id){
  if(!ctx||muted)return;
  const now=ctx.currentTime;
  function burst(low,high,dur,vol,attack=.003){
    const src=ctx.createBufferSource(),len=Math.ceil(ctx.sampleRate*dur),buf=ctx.createBuffer(1,len,ctx.sampleRate),x=buf.getChannelData(0);
    for(let i=0;i<len;i++)x[i]=(Math.random()-.5)*2;
    src.buffer=buf;
    const f=ctx.createBiquadFilter(),g=ctx.createGain();
    f.type='bandpass';f.Q.value=1.8;f.frequency.setValueAtTime(low,now);f.frequency.exponentialRampToValueAtTime(high,now+dur);
    g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(vol,now+attack);g.gain.exponentialRampToValueAtTime(.0001,now+dur);
    src.connect(f).connect(g).connect(ctx.destination);src.start()
  }
  function ring(freq,tail,dur,level){
    const s=ctx.createOscillator(),g=ctx.createGain();s.frequency.setValueAtTime(freq,now);s.frequency.exponentialRampToValueAtTime(tail,now+dur);
    g.gain.setValueAtTime(level,now);g.gain.exponentialRampToValueAtTime(.0001,now+dur);s.connect(g).connect(ctx.destination);s.start();s.stop(now+dur);
  }
  if(id==='step'){burst(650,70,.14,.55);ring(124,38,.26,.21)}
  if(id==='cut'){burst(4600,180,.42,.55,.11);ring(2580,2220,.2,.04)}
  if(id==='grab'){burst(2600,260,.25,.94);ring(152,35,.43,.32);[982,1956,3223,4822].forEach((f,i)=>ring(f,f*.983,1.2-i*.14,.075/(i+1)))}
  if(id==='miss'){
    burst(3200,120,.17,.93);burst(720,80,.27,.91,.009);ring(198,42,.23,.48);
    // Short metallic wobble after the wooden thunk.
    const spring=ctx.createOscillator(),g=ctx.createGain();
    spring.frequency.setValueAtTime(337,now+.05);
    for(let i=1;i<=13;i++)spring.frequency.linearRampToValueAtTime(500+(i%2?1:-1)*231*Math.exp(-.25*i),now+.05+i*.037);
    g.gain.setValueAtTime(.115,now+.05);g.gain.exponentialRampToValueAtTime(.0001,now+.59);
    spring.connect(g).connect(ctx.destination);spring.start(now+.05);spring.stop(now+.6)
  }
  if(id==='slide')burst(2400,760,.205,.34,.055);
  if(id==='plant'){burst(775,220,.116,.53);ring(115,50,.15,.17)}
  if(id==='shout'){ring(185,73,.25,.27);burst(1520,410,.18,.63);ring(318,1120,.115,.16)}
  if(id==='pop'){ring(302,1078,.135,.19);burst(1160,2690,.097,.29)}
}
const lineFor=won=>won?retort:punchline, cueFor=won=>won?retortTime:shoutTime;
function sayLine(won){
  $('line').textContent=lineFor(won);fx(won?'shout':'pop')
}
function steps(previous,now){
  if(now<0||now-previous>.22)return;
  for(const at of footfalls){
    if(previous<at-.137&&now>=at-.137)fx('slide');
    if(previous<at&&now>=at)fx('plant')
  }
}
function retreatSteps(previous,now){
  if(now-previous>.21)return;
  if(previous<.88&&now>=.88)fx('slide');
  for(const at of [1.06,1.34])if(previous<at&&now>=at)fx('plant')
}
function show(next){
  $('line').textContent='';
  mode=next;$('app').dataset.mode=mode;
  for(let key of ['home','intro','replay','play'])$(key).hidden=mode!==key;
  $('best').textContent=best;
  document.activeElement?.blur()
}
function title(){endScore();intro=null;win=0;show('home')}
function start(origin=null){
  if($('info').open)$('info').close();
  const opening=origin!==null;
  if(!opening){endScore();unlock();fx('step')}
  const speed=Math.min(win,9),duration=1.4-.057*speed,wait=.58+Math.random()*1.34,hit=opening?origin+OP.hit:tick()+wait+duration;
  round={start:opening?origin+OP.duel:tick(),opening,hit,duration,press:null,success:false,delay:.4-speed*.006,goal:.18,window:.133-speed*.0085,done:false,
    feint:win>=2&&wait>1&&Math.random()<.45,flashed:false,impact:false,spoke:false};
  $('result').hidden=true;
  $('count').textContent=(['一','二','三','四','五','六','七','八','九','十'][win]||String(win+1))+'ノ太刀';
  $('signal').textContent='刃が光ったら、タップ または スペース';
  show('play')
}
function tap(){
  if(mode!=='play'||round.done||round.press!==null)return;
  const now=tick(),t=now-round.hit;
  if(t>=0){
    if(t<.30){round.press=t;round.error=t+round.goal}
    return;
  }
  round.press=t;
  round.error=t+round.goal;round.success=Math.abs(round.error)<=round.window;
  // On a false start skip waiting, while preserving the actual strike and the measured error.
  if(t < -round.duration-.06){
    round.hit=now+round.duration+.06;
    if(round.opening)endScore();
    round.press=-round.duration-.06;
  }
}
function finish(){
  const won=round.success,err=round.error;
  round.done=true;
  if(won)win++;
  const record=win>best;
  if(record){best=win;try{localStorage.setItem(storeKey,String(best))}catch{}}
  $('verdict').textContent=won?(Math.abs(err)<.035?'見切り':'成功'):(round.press===null?'一閃':err<0?'早すぎる':'遅すぎる');
  $('verdict').style.color=won?'#aa271c':'#181724';
  $('detail').textContent=round.press===null?'刃の光を合図に、掌を合わせよ':(won?win+' 本連取'+(record?'　最高記録':''):'狙いより '+Math.round(Math.abs(err)*1000)+' ms '+(err<0?'早い':'遅い'));
  $('signal').textContent=won?'狙いとの差　'+(err<0?'−':'+')+Math.round(Math.abs(err)*1000)+' ms':'連続成功　'+win+' 本';
  $('result').classList.toggle('defeat',!won);
  $('again').textContent=won?'次の一太刀':'再挑戦';
  if(!won)win=0;
  $('result').hidden=false
}
const takes={
  success:{success:true,press:-.2}, early:{success:false,press:-.50},
  late:{success:false,press:-.015}, none:{success:false,press:null}
};
let take=takes.success;
const replayEnd=()=>take.success?successEnd:246, impactFrame=()=>take.success?102:108, shoutFrame=()=>Math.ceil(102+60*cueFor(take.success));
function chooseTake(key){
  take=takes[key];
  // Compare the same instant when paused. A playing demonstration starts from its stance.
  reel=running?0:Math.min(reel,replayEnd());
  $('line').textContent=reel>=shoutFrame()?lineFor(take.success):'';
  for(const button of $('outcomes').children)
    button.setAttribute('aria-pressed',String(button.dataset.take===key));
  $('seek').max=replayEnd();
  $('replay').style.setProperty('--impact',impactFrame()/replayEnd());
  $('replay').style.setProperty('--shout',shoutFrame()/replayEnd());
  $('stop').textContent=take.success?'接触で止める':'刺さる瞬間';
}
function run(state){
  running=state;
  $('toggle').classList.toggle('is-off',!state);
  $('toggle').setAttribute('aria-label',state?'一時停止':'再生')
}
function seek(n){
  reel=Math.max(0,Math.min(replayEnd(),n));run(false);
  $('line').textContent=reel>=shoutFrame()?lineFor(take.success):'';
}
function playback(){
  unlock();show('replay');rate=.5;$('speed').textContent='0.5×';run(true);chooseTake('success')
}
function info(rules){
  $('rules').hidden=!rules;$('sources').hidden=rules;
  $('info').showModal();$('info').scrollTop=0
}
function act(){
  if(mode==='home')openDuel();
  else if(mode==='intro')skipOpening();
  else if(mode==='replay'){if(reel>=replayEnd()){reel=0;$('line').textContent=''}run(!running)}
  else if(round.done)start();else tap()
}
$('start').onclick=$('begin').onclick=openDuel;
$('skip').onclick=skipOpening;
$('again').onclick=()=>start();
$('how').onclick=()=>info(true);$('credits').onclick=()=>info(false);
$('closeInfo').onclick=()=>$('info').close();
$('demo').onclick=playback;
for(const button of $('outcomes').children)button.onclick=()=>chooseTake(button.dataset.take);
for(let e of document.querySelectorAll('.leave'))e.onclick=title;
$('toggle').onclick=act;
$('prev').onclick=()=>seek(Math.round(reel)-1);
$('next').onclick=()=>seek(Math.round(reel)+1);
$('seek').oninput=e=>seek(+e.target.value);
$('speed').onclick=()=>{rate=speeds[(speeds.indexOf(rate)+1)%3];$('speed').textContent=rate+'×'};
$('stop').onclick=()=>seek(impactFrame());
$('sound').onclick=()=>{
  muted=!muted;soundUI();
  if(!muted){unlock();if(scoreOrigin!=null&&tick()-scoreOrigin<10.4)playDrums();else fx('step')}
  else{stopDrums();if(ctx)ctx.suspend()}
  try{localStorage.setItem('hakujin.mute',muted?'1':'0')}catch{}
};
if(!document.fullscreenEnabled)$('expand').hidden=true;
$('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
document.onfullscreenchange=()=>$('expand').setAttribute('aria-label',document.fullscreenElement?'全画面を終了':'全画面表示');
$('app').addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||e.target.closest('button,dialog,input'))return;
  if(mode==='play'&&!round.done){tap();e.preventDefault()}
});
document.addEventListener('keydown',e=>{
  if($('info').open)return;
  if(e.key==='Escape'){title();return}
  if(mode==='replay'&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();seek(Math.round(reel)+(e.key==='ArrowLeft'?-1:1));return
  }
  if(mode==='replay'&&['Home','End'].includes(e.key)){
    e.preventDefault();seek(e.key==='Home'?0:replayEnd());return
  }
  if(!['Space','Enter'].includes(e.code))return;
  if(e.target.closest('button')&&e.target.matches(':focus-visible')&&mode!=='play'&&e.code==='Enter')return;
  e.preventDefault();if(!e.repeat)act()
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pausedAt=tick();stopDrums()}
  else if(pausedAt!==null){
    const d=tick()-pausedAt;epoch+=d;last=tick();
    if(mode==='play'){round.hit+=d;round.start+=d}
    if(mode==='intro')intro.start+=d;
    if(scoreOrigin!=null){scoreOrigin+=d;playDrums()}
    pausedAt=null
  }
});
function renderReplay(frame,variant=takes.success){
  const t=(frame-102)/60,opts={breath:frame/60+.3,duration:1.4,...variant};
  draw(duel(t,opts),opts.breath,'replay',opts);
}
function renderPlay(now){
  let t=now-round.hit;
  // Even a last-moment success must leave enough visible frames for the hands to close.
  // Preserve input scoring in real time, while slowing only the last portion of the cut.
  if(round.success && round.press>-.145){
    const extra=.145+round.press;
    t=t>=extra?t-extra:mix(round.press,0,norm(round.press,extra,t));
  }
  if(t>=-round.delay&&!round.flashed){round.flashed=true;fx('cut')}
  // On a miss the tip travels past the empty gap before it bites into the crown.
  const strikeAt=round.success?0:strikeTime,stop=round.success?.082:.047;
  const visual=t>strikeAt?Math.max(strikeAt,t-stop):t;
  if(visual>=strikeAt&&!round.impact){
    round.impact=true;fx(round.success?'grab':'miss');
    $('signal').textContent='';
  }
  if(round.success&&!round.spoke)steps(round.previous??visual,visual);
  if(!round.success&&!round.done)retreatSteps(round.previous??visual,visual);
  round.previous=visual;
  if(visual>=cueFor(round.success)&&!round.spoke){round.spoke=true;sayLine(round.success)}
  if(t>=(round.success?2.87:1.85)&&!round.done)finish();
  const fake=round.feint?ramp(-.86,-.61,t+round.duration)*(1-ramp(-.61,-.26,t+round.duration)):0;
  const opts={duration:round.duration,spacing:1-ramp(0,.55,now-round.start),press:round.press,success:round.success,breath:now-epoch,feint:fake};
  if(round.opening){
    const age=now-round.start+OP.duel;
    opts.spacing=1-ramp(OP.cut,OP.duel+.37,age);
    opts.gale=age;opts.breath=age;
  }
  const cue=(t+round.delay)/.22;
  draw(duel(visual,opts),opts.breath,'play',opts,cue>=0?(1-ramp(.25,1,cue)):0);
}
function animate(){
  const now=tick(),diff=now-last;last=now;
  if(!document.hidden){
    if(mode==='home'){
      const phase=now-epoch;
      draw(duel(-2,{breath:phase}),phase,'home')
    }else if(mode==='intro')renderIntro(now);
    else if(mode==='play')renderPlay(now);
    else{
      if(running){
        const old=reel;reel+=Math.min(diff,.12)*rate*60;
        if(old<impactFrame()&&reel>=impactFrame())fx(take.success?'grab':'miss');
        (take.success?steps:retreatSteps)((old-102)/60,(reel-102)/60);
        if(old<shoutFrame()&&reel>=shoutFrame())sayLine(take.success);
        if(reel>replayEnd()){reel=0;$('line').textContent=''}
      }
      $('seek').value=Math.round(reel);
      $('frame').textContent=String(Math.round(reel)+1).padStart(3,'0')+' / '+(replayEnd()+1);
      renderReplay(reel,take)
    }
  }
  requestAnimationFrame(animate)
}
async function boot(){
  await Promise.all([bg.decode(),document.fonts.load('78px Yuji').catch(()=>{})]);$('app').style.setProperty('--paper','url('+bg.src+')');calligraphy();makeOpeningArt();soundUI();title();
  epoch=last=tick();animate()
}
boot()
