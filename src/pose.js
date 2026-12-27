// World space is a 1600 by 900 proscenium. Times are seconds from blade arrest.
const pi=Math.PI, cos=Math.cos, sin=Math.sin, clamp=x=>Math.min(1,Math.max(0,x)),
  mix=(a,b,t)=>a+(b-a)*t, norm=(a,b,x)=>clamp((x-a)/(b-a)),
  ease=t=>t*t*(3-2*t), ramp=(a,b,x)=>ease(norm(a,b,x)),
  add=([x,y],u,v)=>[x+u,y+v], at=([x,y],d,t,o=0)=>[x+d*cos(t)-o*sin(t),y+d*sin(t)+o*cos(t)],
  between=([x,y],[u,v],s)=>[mix(x,u,s),mix(y,v,s)], dir=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0]),
  length2=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
function sample(rows,progress){
  let t=clamp(progress)*(rows.length-1),i=Math.min(Math.floor(t),rows.length-2),s=t-i;
  const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(i+2,rows.length-1)];
  return b.map((v,j)=>{
    return mix(v,c[j],ease(s))+s*(1-s)*.5*((1-s)*(c[j]-a[j])-s*(d[j]-v));
  });
}
// Projected two-bone solve. The hands are end effectors, never children of the sleeves.
function bend(p,q,a,b,side){
  const dist=Math.max(.01,length2(p,q)),h=(a*a+dist*dist-b*b)/(2*dist);
  return at(p,h,dir(p,q),side*Math.sqrt(Math.max(0,a*a-h*h)));
}
function leg(hip,foot,face){
  const d=length2(hip,foot), h=(127*127+d*d-119*119)/(2*d);
  // Ease out the projected knee bend near full extension.
  const v=127*127-h*h, knee=.68*Math.sqrt(.5*(v+Math.hypot(v,900)));
  return [at(hip,h,dir(hip,foot),-face*knee),foot]
}
function arms(s,w,h,side,depth){
  return [bend(s,w,96-depth,95-depth,side),w,h]
}
const bladeLength=266, catchDist=213, spine=d=>-11*(d/bladeLength)**2;
function swordAt(guard,angle,distance=catchDist){
  return {guard,angle,tip:at(guard,bladeLength,angle,spine(bladeLength)),end:at(guard,-87,angle),
    contact:at(guard,distance,angle,spine(distance))};
}
// Motion after an uncaught strike. Key times are seconds relative to the
// catch. Shape-preserving interpolation prevents overshoot at planted joints.
function motion(keys,t){
  const i=keys.findIndex(k=>k[0]>t);
  if(i<1)return keys[i===0?0:keys.length-1].slice(1);
  const a=keys[i-2],b=keys[i-1],c=keys[i],d=keys[i+1],dt=c[0]-b[0],u=(t-b[0])/dt;
  const tangent=(v,w)=>v*w<=0?0:2*v*w/(v+w);
  return b.slice(1).map((v,k)=>{
    const j=k+1,slope=(c[j]-v)/dt,
      m=a?tangent(slope,(v-a[j])/(b[0]-a[0])):0,
      n=d?tangent(slope,(d[j]-c[j])/(d[0]-c[0])):0;
    return mix(v,c[j],ease(u))+dt*u*(1-u)*((1-u)*m-u*n);
  })
}
const strikeTime=.10, shoutTime=.74, punchline='死ぬかと思った！';
const followThrough=[
  // Pelvis dx/dy, forward lean, guard dx/dy, blade rotation, nod.
  [0,0,0,0,0,0,0,0],[.056,11,1,12,28,-30,9,0],
  [.10,25,4,25,55,-42,28,.05],[.17,35,13,34,55,-42,28,.16],
  [.245,22,5,13,55,-42,28,.065],[.39,-21,-9,-38,55,-42,28,-.27],
  [.54,-15,1,-24,55,-42,28,-.12],[.70,-15,1,-23,55,-42,28,-.13],
  [.86,-21,-5,-32,55,-42,28,-.23],[1.13,-14,0,-19,55,-42,28,-.075],
  [1.5,-12,2,-17,55,-42,28,-.02],[1.89,-12,2,-17,55,-42,28,-.03]
];
// A short squash, a silent take, and the second jump when he finds his voice.
// Hip, shoulder, head, chin angle. The two feet stay planted.
const surprise=[
  [.10,1120,585,1078,457,1052,401,.045],
  [.19,1130,624,1082,506,1056,463,-.21],
  [.31,1135,596,1104,463,1082,404,.10],
  [.43,1136,600,1111,467,1096,408,.035],
  [.62,1136,600,1111,467,1096,408,.035],
  [.72,1136,611,1105,479,1081,424,-.07],
  [.847,1132,573,1128,436,1122,374,.30],
  [.976,1130,584,1117,448,1100,388,.155],
  [1.135,1129,578,1120,441,1109,380,.26],
  [1.31,1131,587,1114,452,1095,394,.105],
  [1.455,1128,574,1121,438,1114,377,.265],
  [1.69,1130,589,1111,454,1091,396,.085],
  [1.93,1130,588,1112,453,1093,394,.115]
];
const hilt=[
  // Angle and tip offset in head space. Recoil decays around the inserted tip.
  [.10,8,-16.06,-36.87],[.155,14,4,-7],[.205,23,20,8],
  [.348,69,20,8],[.43,53,20,8],[.51,62,20,8],[.59,57,20,8],
  [.65,59,20,8],[.72,62,20,8],[.858,48,20,8],[.98,56,20,8],
  [1.14,51,20,8],[1.32,57,20,8],[1.49,50,20,8],[1.69,56,20,8],[1.9,54,20,8]
];
function stuck(t){
  const [x,y,u,v,h,k,tilt]=motion(surprise,t),head=[h,k],
    [degrees,dx,dy]=motion(hilt,t),angle=degrees*pi/180,
    guard=at(add(head,dx,dy),-bladeLength,angle,-spine(bladeLength));
  return {hip:[x,y],shoulder:[u,v],head,tilt,guard,angle}
}
const nearReach=[
  [.10,-74,-18,-.45],[.19,-96,-1,-.70],[.32,-104,23,-.67],
  [.57,-95,31,-.68],[.72,-81,37,-.65],[.854,-88,-49,-.34],
  [.99,-80,-24,-.38],[1.16,-88,-37,-.4],[1.34,-80,-10,-.62],
  [1.48,-94,-43,-.33],[1.74,-94,-10,-.49],[1.96,-91,-12,-.43]
];
const farReach=[
  [.10,-142,-49,-.26],[.197,-163,-16,-.9],[.347,-153,7,-1.23],
  [.61,-146,13,-1.29],[.72,-145,26,-1.45],[.844,-152,-81,-.63],
  [1,-153,-61,-.72],[1.16,-148,-77,-.74],[1.3,-154,-39,-.88],
  [1.47,-154,-82,-.70],[1.76,-155,-37,-.91],[1.94,-151,-41,-.89]
];
const syllables=[
  [.74,0],[.792,.72],[.873,.35],[.925,.62],[.97,.21],
  [1.048,.99],[1.10,.31],[1.16,.71],[1.23,.48],[1.29,.75],
  [1.355,.08],[1.403,.05],[1.495,1],[1.585,.91],[1.735,.25],[1.84,.17]
];
function flinch(b,t,pose){
  b.hip=pose.hip;b.head=pose.head;b.shoulder=pose.shoulder;b.tilt=pose.tilt;
  b.impact=ramp(.10,.2,t)*(1-ramp(.2,.44,t));
  b.mouth=motion(syllables,t)[0];
  const recoil=ramp(strikeTime,.225,t);
  for(const near of [true,false]){
    const side=near?'near':'far',s=near?1:-1,
      [dx,dy,r]=motion(near?nearReach:farReach,t),
      start=add(b.shoulder,8*s,4*s),
      palm=between(b[side][2],add(b.shoulder,dx,dy),recoil),
      angle=mix(near?-.47:-.25,r,recoil),
      wrist=at(palm,24,angle+pi/2);
    b[side]=arms(start,wrist,palm,-1,3);
    b[side+'Angle']=angle
  }
  b.front=leg(b.hip,[1001,766],-1);b.back=leg(b.hip,[1271,760],-1);
}
// Keep the first recoil separate from the second take. He watches the hilt
// settle, hears the voice, then pulls his front foot under him and retreats.
const retreat=[
  // time, hip, shoulder, head, chin pitch
  [.76,504,560,500,423,514,373,-.045],
  [.83,503,571,494,435,508,386,.015],
  [.94,451,553,396,426,382,376,-.31],
  [1.05,399,539,340,416,326,368,-.25],
  [1.14,385,565,348,438,351,395,-.13],
  [1.27,336,587,276,468,265,421,-.22],
  [1.365,303,612,253,495,273,455,-.055],
  [1.52,315,589,269,465,285,422,-.125],
  [1.69,310,600,263,481,283,440,-.066],
  [1.86,311,596,264,476,281,435,-.09]
];
const fendOff=[
  // Hand offsets from the shoulder. The near hand curls in towards his chest.
  [.76,93,8,.29,153,-29,.66],
  [.835,86,14,.14,147,-25,.52],
  [.946,112,-62,-.14,169,-91,.22],
  [1.068,74,-47,-.38,137,-99,-.09],
  [1.176,79,-9,-.18,145,-66,.08],
  [1.35,105,1,.28,157,-43,.39],
  [1.526,76,-13,-.07,146,-78,.16],
  [1.71,88,1,.075,148,-58,.28],
  [1.88,84,-3,.04,146,-64,.23]
];
function recoilFromVoice(a,t){
  const stare=ramp(.385,.55,t),fear=ramp(shoutTime+.025,.91,t),
    startle=fear*(1-ramp(.947,1.34,t)),v=ramp(.76,.84,t);
  a.stare=stare;a.fear=fear;a.startle=startle;
  if(!v)return;
  const [hx,hy,sx,sy,nx,ny,tilt]=motion(retreat,t),
    shake=fear*(1.6+2*startle)*(sin(78*t)+.43*sin(121*t)),
    front=ramp(.853,1.059,t),back=ramp(1.075,1.335,t),
    raise=sin(pi*front),sweep=sin(pi*back);
  a.hip=between(a.hip,[hx,hy],v);
  a.shoulder=between(a.shoulder,[sx+shake*.64,sy+shake*.35],v);
  a.head=between(a.head,[nx+shake,ny+sin(t*92)*fear],v);
  a.tilt=mix(.08+a.nod,tilt+.004*shake,v);
  a.front=leg(a.hip,add(a.front[1],-180*front,-35*raise),1);
  a.back=leg(a.hip,add(a.back[1],-182*back,-25*sweep),1);
  a.frontPitch=-.28*raise;a.backPitch=.22*sweep;
  const palms=motion(fendOff,t);
  for(const near of [true,false]){
    const name=near?'near':'far',i=near?0:3,old=a[name],
      sign=near?1:-1,angle=mix(old[3],palms[i+2]+sign*.019*shake,v),
      palm=between(old[2],add(a.shoulder,palms[i]+sign*shake,palms[i+1]+1.4*sign*shake),v),
      wrist=at(palm,24,angle+pi/2);
    a[name]=[...arms(add(a.shoulder,near?-4:9,near?0:-5),wrist,palm,1,near?1:4),angle];
  }
}
// The catcher slides both palms down the same blade. Each foot stays planted
// until the other foot has taken his weight. Times are relative to the catch.
const retort='殺す気か！',retortTime=1.80,successEnd=297;
const footfalls=[.78,.99,1.38,1.59];
const pressIn=[
  // time, hip, shoulder, head, pitch
  [.22,1117,571,1054,443,1045,383,-.075],
  [.45,1112,590,1051,464,1020,408,-.035],
  [.58,1096,601,1032,477,1005,420,-.06],
  [.78,1048,623,979,501,945,450,-.085],
  [.96,1001,591,945,464,911,410,-.03],
  [1.105,994,588,934,463,901,409,-.025],
  [1.20,973,601,905,479,875,425,-.025],
  [1.38,925,621,851,500,814,450,-.10],
  [1.57,883,588,819,462,779,413,-.055],
  [1.68,881,580,818,455,777,407,-.045],
  [1.77,884,585,826,457,795,402,.05],
  [1.91,855,580,757,481,709,436,.20],
  [2.04,862,580,779,468,734,421,.09],
  [2.19,861,580,769,472,723,423,.15],
  [2.32,867,584,792,464,751,414,.05],
  [2.46,850,579,751,478,701,434,.24],
  [2.64,861,581,772,472,725,428,.115],
  [2.81,858,582,767,473,721,429,.12],
  [3.03,860,582,771,472,726,428,.095]
];
const slide=[
  // t, guard, angle in degrees, distance of palms from guard
  [.22,725,391,-18,213],[.44,710,424,-9,213],
  [.60,700,464,-2,207],[.80,671,483,7,168],[.986,657,471,3,145],
  [1.11,655,472,4,145],[1.38,627,495,10,104],[1.604,607,490,5,82],
  [1.77,610,488,5,82],[1.92,583,504,9,73],[2.05,596,497,6,73],
  [2.24,594,497,7,73],[2.334,603,496,5,73],[2.46,580,506,9,71],
  [2.64,593,497,6,71],[2.85,590,499,7,71],[3.03,591,499,7,71]
];
const pullBack=[
  // Small recoil. The swordsman's elbows fold and his head draws back.
  [.22,525,561,548,424,562,369,.08],[.5,521,565,537,428,552,373,.09],
  [.82,515,572,524,434,534,378,.012],[1.06,515,567,522,430,537,375,.01],
  [1.41,511,578,526,441,543,386,.075],[1.62,510,576,530,440,551,386,.086],
  [1.80,510,577,530,441,554,387,.09],[1.974,501,581,487,444,484,387,-.21],
  [2.225,508,579,514,441,529,386,-.035],[2.34,508,578,522,441,542,386,.02],
  [2.537,499,583,487,444,486,388,-.2],[2.71,507,578,514,440,527,385,-.039],
  [2.96,506,579,512,440,524,385,-.057]
];
const retortMouth=[
  [1.77,0],[1.871,.89],[1.982,.42],[2.059,.73],[2.126,.24],
  [2.176,.16],[2.25,.49],[2.31,.04],[2.356,.05],[2.457,1],
  [2.572,.87],[2.68,.36],[2.78,.08],[2.91,.13]
];
function glide(front,t){
  const end=footfalls[front?0:1],duration=front?.278:.21;
  let dx=0,lift=0;
  for(let i=0;i<2;i++){
    const stop=end+i*.6,travel=ramp(stop-duration,stop,t);
    dx+=(front?(i?121:118):(i?136:135))*travel;
    lift+=sin(pi*travel)
  }
  return {ankle:[(front?1001:1271)-dx,(front?766:760)-lift*(front?7:10)],pitch:lift*(front?-.075:.145)}
}
function advance(a,b,sword,t){
  const blend=ramp(.22,.45,t),
    [x,y,theta,dist]=motion(slide,t),
    guard=between(sword.guard,[x,y],blend),angle=mix(sword.angle,theta*pi/180,blend);
  sword=swordAt(guard,angle,dist);
  for(const left of [true,false]){
    const body=left?a:b,[hx,hy,sx,sy,nx,ny,tilt]=motion(left?pullBack:pressIn,t);
    body.hip=between(body.hip,[hx,hy],blend);
    body.shoulder=between(body.shoulder,[sx,sy],blend);
    body.head=between(body.head,[nx,ny],blend);
    body.tilt=mix(left?.08:-.075,tilt,blend);
    for(const front of [true,false]){
      const side=front?'front':'back',step=left?null:glide(front,t);
      body[side]=leg(body.hip,left?body[side][1]:step.ankle,left?1:-1);
      if(!left)body[side+'Pitch']=step.pitch;
    }
  }
  for(const near of [true,false]){
    const sign=near?1:-1,side=near?'near':'far',p=at(guard,near?-19:-61,angle),
      wrist=at(p,11,dir(p,a.shoulder)-.14);
    a[side]=arms(add(a.shoulder,near?-4:9,near?0:-5),wrist,p,1,near?1:4);
    // Keep the contact between the two slightly offset palms, including during speech.
    const close=ramp(.35,.75,t);
    const hand=add(sword.contact,sign*(3.5+close*4.5),sign*2.6),
      r=-.48+(.19+sign*.11)*ramp(.40,1.45,t);
    b[side+'Angle']=r;
    b[side]=arms(add(b.shoulder,sign*12-13,sign*5),
      between(add(hand,11,22),at(hand,24.6,r+pi/2),blend),hand,-1,0);
  }
  b.jaw=motion(retortMouth,t)[0];
  b.glare=ramp(.30,.59,t);
  a.alarm=ramp(1.29,1.6,t);
  return sword
}
function duel(t,{duration=1.40,press=-.18,success=true,breath=0,feint=0}={}){
  const u=clamp(1+t/duration),[gx,gy,ang,hx,hy,hipX,hipY,step]=sample(TRACKS.strike,u),
    rest=1-ramp(0,.5,u),breathe=rest*sin(breath*2.7)*3,
    load=sin(pi*u),lunge=sin(pi*step),miss=success?0:ramp(0,.28,t),
    [pelvisX,pelvisY,lean,reach,cutY,arc,nod]=success?[0,0,0,0,0,0,0]:motion(followThrough,t),
    shock=success&&t>0? (1-Math.exp(-32*t))*Math.exp(-4*t)+.47*Math.exp(-10*t)*sin(41*t):0,
    settle=success?ramp(0,.11,t):0, push=shock*13+settle*4,
    ax=380+139*hipX+6*load+pelvisX+push*.58, ay=570-11*hipY+7*load+3*lunge+pelvisY+push*.25,
    hip=[ax,ay], shoulder=[ax+36-16*hipX+feint*7+lean+push*.31,ay-137+breathe-6*load+lean*.27],
    head=[shoulder[0]+14+(hx-hipX)*18,shoulder[1]-55+9*(hipY-hy)+5*miss],
    lodged=!success&&t>=strikeTime?stuck(t):null,
    guard=lodged?.guard??[491+225*gx+reach+push+feint*27,282+98*gy+30*load+cutY+push*1.23+breathe*1.5+feint*9],
    angle=lodged?.angle??(-152+132*ang+arc+feint*17+rest*1.4*sin(breath*2.1)+push*.18)*pi/180,
    blade=swordAt(guard,angle);
  function grip(near){
    const p=at(guard,near?-19:-61,angle);
    if(lodged&&t>.145){
      // Release before the hilt swings up. After letting go the arms recoil independently.
      const u=ramp(.145,.212,t),flinch=ramp(.205,.37,t)*(1-ramp(.37,.58,t))+
          .55*ramp(.736,.85,t)*(1-ramp(.85,1.13,t)),
        open=near?.29-flinch*.38:.66-flinch*.48,
        goal=near?add(shoulder,93-8*flinch,8-25*flinch):add(shoulder,153-7*flinch,-29-24*flinch),
        hand=between(p,goal,u),wrist=between(at(p,11,dir(p,shoulder)-.14),at(goal,24,open+pi/2),u);
      return [...arms(add(shoulder,near?-4:9,near?0:-5),wrist,hand,1,near?1:4),open]
    }
    const w=at(p,11,dir(p,shoulder)-.14);
    return arms(add(shoulder,near?-4:9,near?0:-5),w,p,1,near?1:4)
  }
  const foot=[433+199*step,765-lunge*19];
  const a={hip,head,shoulder,near:grip(true),far:grip(false),
    front:leg(hip,foot,1),back:leg(hip,[281+74*ramp(.68,1.03,u),759-8*load],1)};
  // Measure first, then constrain the wrists to the two sides of the very same blade.
  // Too early: the palms meet in empty air and reopen. Too late: the
  // wrists start up, but the blade has already cleared the gap.
  const early=!success&&press!=null&&press<-.18,
    release=early?Math.min(press+.245,Math.max(press+.16,-.115)):0,
    raw=press==null?0:success?clamp((t-press)/-press):
      early?clamp((t-press)/.155)*(1-ramp(release,release+.129,t)):
      press<strikeTime?.68*ramp(press,press+.101,t)*(1-ramp(.066,.177,t)):0,
    f=raw*(1-.72*(1-raw)**4),[height,closure,skew]=sample(TRACKS.catch,f),
    lock=clamp(closure),lift=clamp(height*.78+.22*lock+.185*ramp(.8,1,f)),
    brace=ramp(.46,1,u), ready=ramp(.15,1,u),
    drop=push*1.05,
    bodyLift=success?lift:lift*(1-ramp(.013,.098,t)),
    h2=[1152-32*ready-12*bodyLift+push,579+6*ready-24*bodyLift+drop],
    s2=[h2[0]-29-13*brace-21*bodyLift,h2[1]-132-breathe*.8+4*brace],
    n2=add(s2,-21-5*brace+17*bodyLift,-56-bodyLift*5+drop*.13),
    target=success&&t>=0?blade.contact:[716+catchDist*cos(-20*pi/180)+spine(catchDist)*sin(20*pi/180),380+catchDist*sin(-20*pi/180)+spine(catchDist)*cos(20*pi/180)];
  function receive(near){
    const sign=near?1:-1, gap=1-lock, st=add(s2,sign*12-13*lift,sign*5),
      x0=1007+sign*40-43*ready+feint*7,
      y0=458+sign*20-breathe*1.75-37*brace,
      hand=[mix(x0,target[0],lift*.68+lock*.32)+sign*3.5*lock,
        mix(y0,target[1],lift)+sign*skew*75*gap+sign*2.6*lock],
      wrist=add(hand,11+2*gap,22-gap*3);
    return arms(st,wrist,hand,-1,near?5*gap:4*gap)
  }
  const b={hip:h2,head:n2,shoulder:s2,near:receive(true),far:receive(false),
    front:leg(h2,[1001,766],-1),back:leg(h2,[1271,760],-1)};
  let sword=blade;
  if(success){
    b.shout=ramp(retortTime,retortTime+.085,t);
    if(t>.22)sword=advance(a,b,blade,t);
  }else{
    a.nod=nod;
    a.released=t>=.166;
    if(t>.385)recoilFromVoice(a,t);
    b.shout=ramp(shoutTime,.818,t);
    if(lodged)flinch(b,t,lodged)
  }
  return {a,b,sword,lock,lift,u,t,miss,shock,push,load,step,success,feint,brace}
}
