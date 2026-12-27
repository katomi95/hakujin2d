"""Offline interaction and contact regression checks. Requires Playwright and Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent.parent
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    errors=[]
    p=b.new_page(viewport=dict(width=1366,height=768),has_touch=True)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('request',lambda r: errors.append(r.url[:120]) if r.url.startswith('http') else None)
    p.set_content((root/'index.html').read_text())
    E=p.evaluate
    p.wait_for_function("epoch>0"); E("document.fonts.ready")
    assert E("mode==='home' && bg.naturalWidth>0")
    p.locator('#credits').click(); assert p.locator('#sources').is_visible()
    p.keyboard.press('Escape')
    p.locator('#demo').click();p.locator('#stop').click()
    assert E("!running && reel===102 && $('seek').max==='297'")
    p.keyboard.press("End");assert E("reel===297")
    p.wait_for_function("$('frame').textContent==='298 / 298'")
    assert E("$('line').textContent==='殺す気か！'")
    p.keyboard.press("Home");assert E("reel===0 && $('line').textContent===''")
    p.locator('#stop').click();assert E("reel===102")
    p.keyboard.press("ArrowLeft");assert E("reel===101")
    p.locator('#next').click(); assert E("reel===102")
    for speed in [1,.25,.5]:
        p.locator('#speed').click()
        assert E("rate")==speed
    for name in ('early','late','none'):
        compare=E('reel')
        p.locator('[data-take="'+name+'"]').click()
        assert E("!running && $('seek').max==='246'") and E('reel')==compare
        p.locator('#stop').click()
        assert E("reel===108 && $('stop').textContent==='刺さる瞬間'")
        p.keyboard.press("End");assert E("reel===246")
        p.wait_for_function("$('frame').textContent==='247 / 247'")
        p.keyboard.press("Home");assert E("reel===0")
        p.keyboard.press("ArrowRight");assert E("reel===1")
        p.locator('#stop').click()
    p.locator('[data-take="success"]').click()
    assert E("reel===108 && $('seek').max==='297'")
    p.keyboard.press('Space'); assert E('running')
    p.keyboard.press("Escape"); assert E("mode==='home'")
    success_error=E("""()=>{
      const feet=['front','back'], lifted=new Set();
      let contact,finalPose,shoutTransition=false;
      for(let i=0;i<=297;i++){
        const t=(i-102)/60, m=duel(t,{...takes.success,breath:i/60+.3});
        const fail=reason=>({i,t,reason}), shout=m.b.shout;
        if(JSON.stringify(m).includes('null'))return fail('invalid pose');
        if(!Number.isFinite(shout)||shout<0||shout>1)return fail('shout outside 0–1');
        if(t<1.80 && shout!==0)return fail('shout too early');
        if(t>=1.90 && shout!==1)return fail('shout missing');
        if(shout>0 && shout<1)shoutTransition=true;
        if(i<102)continue;
        if(i===102)contact=m.b;
        if(length2(between(m.b.near[2],m.b.far[2],.5),m.sword.contact)>1e-6)
          return fail('hands separated from blade');
        const along=Math.cos(m.sword.angle)*(m.sword.contact[0]-m.sword.guard[0])+
                    Math.sin(m.sword.angle)*(m.sword.contact[1]-m.sword.guard[1]);
        if(along<70.99 || along>213.01 || length2(at(m.sword.guard,along,m.sword.angle,spine(along)),m.sword.contact)>1e-6)
          return fail('contact left the blade');
        if(m.lock<.999 || (i===297 && along>72))return fail('palms released before the retort');
        for(const foot of feet){
          if(m.b[foot][1][1]<contact[foot][1][1]-1)lifted.add(foot);
        }
        finalPose=m;
      }
      if(!shoutTransition)return 'missing shout transition';
      const stepAt=t=>duel(t,takes.success).b;
      for(const side of feet){
        const path=[0,1.04,1.62,3.25].map(t=>stepAt(t)[side][1][0]);
        if(path[0]-path[1]<90 || path[1]-path[2]<90 || path[2]!==path[3])
          return {reason:'two-step shuffle',side,path};
      }
      const advance=feet.map(foot=>contact[foot][1][0]-finalPose.b[foot][1][0]);
      if(lifted.size!==2 || advance.some(dx=>dx<=0) || advance[0]+advance[1]<=180)
        return {reason:'receiver did not step forward with both feet',advance,lifted:[...lifted]};
      if(length2(finalPose.a.head,finalPose.b.head)>=260)return 'heads too far apart';
      return null;
    }""")
    assert success_error is None,success_error
    miss_error=E("""()=>{
      for(const opt of [takes.early,takes.late,takes.none,{success:false,press:.04}]){
        const fail=(t,reason)=>({press:opt.press,t,reason});
        const tipGap=m=>length2(m.sword.tip,m.b.head);
        if(!(tipGap(duel(.17,opt))<30))return fail(.17,'tip not lodged');
        let lastAngle,rose=false,reversed=false,rebounded=false,shoutTransition=false;
        for(let i=0;i<=246;i++){
          const t=(i-102)/60, m=duel(t,{...opt,breath:2+t});
          const {angle}=m.sword, {shout}=m.b;
          if(JSON.stringify(m).includes('null')&&opt.press!==null)return fail(t,'invalid pose');
          if(!Number.isFinite(angle+tipGap(m)))return fail(t,'invalid blade position');
          if(i===108 && tipGap(m)>45)return fail(t,'missed initial contact');
          if(t>=.17 && tipGap(m)>=30)return fail(t,'tip separated from head');
          if(t>=.60 && angle<=.7)return fail(t,'hilt not raised');
          if(t>=.10){
            if(angle>lastAngle+.0001){
              if(reversed)rebounded=true;
              rose=true;
            }
            if(rose && angle<lastAngle-.0001)reversed=true;
            lastAngle=angle;
          }
          if(!Number.isFinite(shout)||shout<0||shout>1)return fail(t,'shout outside 0–1');
          if(t<.70 && shout!==0)return fail(t,'shout too early');
          if(t>.85 && shout!==1)return fail(t,'shout missing');
          if(shout>0 && shout<1)shoutTransition=true;
        }
        const before=duel(.71,opt).a,after=duel(1.85,opt).a;
        if(before.fear!==0 || before.stare<.99 || after.fear<.99 ||
           before.head[0]-after.head[0]<180 ||
           ['front','back'].some(side=>before[side][1][0]-after[side][1][0]<165))
          return fail(1.85,'missing delayed retreat from the shout');
        if(!rebounded)return fail(.60,'missing hilt recoil');
        if(!shoutTransition)return fail(.85,'missing shout transition');
      }
      return null;
    }""")
    assert miss_error is None,miss_error
    assert E("""duel(-.3,takes.early).lock>.99 && duel(-.3,takes.none).lock===0 &&
             duel(.075,takes.late).lift>duel(.075,takes.none).lift""")
    E("""()=>{window.clock=performance.now();performance.now=()=>window.clock;
      window.go=t=>{clock=(round.hit+t)*1000;renderPlay(tick())}}""")
    assert E("""()=>{
      const url=typeof drumTrack==='string'?drumTrack:drumTrack.src;
      return /^data:audio[/](mpeg|mp3);base64,.+/.test(url) && OP.hit===9.4 && OP.duel<OP.hit;
    }""")

    def intro_line(seconds, text):
        E("t=>{clock=(intro.start+t)*1000}",seconds)
        p.wait_for_function("s=>mode==='intro' && $('line').textContent===s",arg=text,timeout=3000)

    for entry,action in [('#start','#skip'),('Space','Space'),('Enter','Enter'),
                         ('#start','Escape'),('#start','#homeIntro')]:
        if entry.startswith('#'):p.locator(entry).click()
        else:p.keyboard.press(entry)
        assert E("mode==='intro'")
        intro_line(1.6,'何事も皆偽りの世の中に')
        if action.startswith('#'):p.locator(action).click()
        else:p.keyboard.press(action)
        if action in ('#skip','Space','Enter'):
            assert E("mode==='play' && !round.done && round.press===null && $('line').textContent===''")
            p.keyboard.press('Escape')
        assert E("mode==='home' && $('line').textContent===''")

    # Starting via the rules must play the entire intro and keep the original cue time.
    p.locator('#how').click();p.locator('#begin').click()
    assert E("mode==='intro' && !$('info').open")
    first_hit=E("intro.start+OP.hit")
    intro_line(1.6,'何事も皆偽りの世の中に')
    intro_line(5.0,'死ぬるばかりぞ誠なりける')
    E("clock=(intro.start+OP.duel+.05)*1000")
    p.wait_for_function("mode==='play'",timeout=3000)
    assert abs(E("round.hit")-first_hit)<1e-6
    assert E("!round.done && round.press===null && $('line').textContent===''")
    for j in range(11):
        E("go(-.18)")
        if j%2:p.keyboard.press('Space')
        else:p.touchscreen.tap(555,350)
        assert E('round.success')
        for t in (.76,1.76):
            E(f"go({t})")
            assert E("!round.done && !round.spoke && $('result').hidden")
        E("go(2.02)")
        assert E("round.spoke && $('line').textContent==='殺す気か！' && !round.done && $('result').hidden")
        E("go(2.94)")
        assert E("round.done && !$('result').hidden && best===win") and E("best")==j+1
        p.locator('#again').click()
        assert E("mode==='play' && !round.done && !round.spoke && $('line').textContent===''")
    line="($('line')?.textContent ?? $('stage').getAttribute('aria-label') ?? '')"
    E("go(-.55)");p.mouse.click(540,250);E("go(-.19)");p.mouse.click(540,250)
    E("go(.09)");assert E("!round.impact && !round.spoke")
    E("go(.11)");assert E("round.impact && !round.done && !round.spoke && $('result').hidden")
    E("go(.92)");assert E("round.spoke && !round.done && $('result').hidden")
    assert E(line)=='死ぬかと思った！'
    E("go(1.86)");assert E("round.done && !$('result').hidden")
    E("go(2.30)");assert E("round.done && !$('result').hidden")
    assert E("!round.success && win===0 && best===11 && $('verdict').textContent==='早すぎる'")
    p.keyboard.press('Space');assert E("mode==='play' && !round.done") and E(line)==''
    E("go(-.01)");p.keyboard.press('Space');E("go(2.30)")
    assert E("!round.success && $('verdict').textContent==='遅すぎる'")
    p.locator('#again').click()
    assert E("mode==='play' && !round.done && $('line').textContent===''")
    E("go(2.30)")
    assert E("!round.success && round.press===null && round.done && round.spoke")
    p.keyboard.press('Space');E("go(.07)");p.keyboard.press('Space');E("go(2.30)")
    assert E("round.done && round.spoke && !round.success && $('verdict').textContent==='遅すぎる'")
    p.keyboard.press('Escape');p.locator('#sound').click();assert E('muted')
    for width,height in [(390,844),(320,568),(768,1024),(844,390),(1440,900),(1920,1080)]:
        p.set_viewport_size(dict(width=width,height=height))
        for mode in ['home','replay']:
            E("show('"+mode+"')")
            bad=E("""()=>Array.from(document.querySelectorAll('button,input')).filter(b=>{
              const r=b.getBoundingClientRect();return r.width>0 && (r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1)
            }).map(b=>b.id)""")
            assert not bad,(width,height,mode,bad)
    assert not errors,errors
    b.close()
    print('OK: offline load, intro, replay, timing, contacts, hilt recoil, shout, one input per match, streak, viewport sweep.')
