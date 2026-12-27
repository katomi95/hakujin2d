"""Render a successful catch at 60 fps. --stills DIR writes review frames only."""
import argparse
from array import array
import base64
from math import exp, pi, sin, sqrt, tanh
from pathlib import Path
from random import Random
from subprocess import PIPE, Popen
import sys
from tempfile import TemporaryDirectory
import wave

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FPS, FRAMES, RATE = 60, 298, 48000
STILLS = (0, 72, 100, 102, 104, 112, 149, 161, 185, 197, 209, 210, 216, 234, 297)

SETUP = r"""async () => {
  await document.fonts.load('28px Yuji');
  mode = 'replay';
  running = true;
  const out = document.createElement('canvas');
  out.width = 1600;
  out.height = 900;
  const g = out.getContext('2d', {alpha:false});
  const shade = g.createLinearGradient(0,820,0,900);
  shade.addColorStop(0,'#10122300');
  shade.addColorStop(1,'#0b0e19e8');
  window.successFrame = n => {
    renderReplay(n,takes.success);
    g.drawImage(stage,0,0);
    g.fillStyle = shade;
    g.fillRect(0,820,1600,80);
    g.textAlign = 'left';
    g.font = '28px Yuji, "Noto Serif CJK JP", serif';
    g.fillStyle = '#fff1d8';
    g.fillText('白刃　真剣白刃取り',40,876);
    g.textAlign = 'right';
    g.font = '18px "Noto Serif CJK JP", serif';
    g.fillStyle = '#e1d6c6';
    g.fillText('動作資料　Das Morton「Iaido 3.webm」 CC BY 4.0　／　Mixkit 43835',1560,875);
    return out.toDataURL('image/jpeg',.95).split(',')[1];
  }
}"""

CREDIT = ('Motion adapted from Iaido 3.webm by Das Morton, CC BY 4.0, '
          'https://commons.wikimedia.org/wiki/File:Iaido_3.webm , '
          'https://creativecommons.org/licenses/by/4.0/ and '
          'https://mixkit.co/free-stock-video/man-clapping-his-hands-in-approval-on-a-green-background-43835/ . '
          'Timing, poses, scale and contact modified. Success reaction animated in game.')


def soundtrack(path):
    """Make the stereo mix on the same timeline as the animation."""
    count = FRAMES * RATE // FPS
    mix = array('f', [0]) * (2 * count)
    noise = Random(734)
    k = 2 * pi / RATE

    def stamp(t):
        return round(RATE * (1.7 + t))

    def add(i, sample, pan):
        mix[2*i] += sample * sqrt(1-pan)
        mix[2*i+1] += sample * sqrt(1+pan)

    # The cut accelerates through the frame and falls abruptly silent on contact.
    low = band = body = 0.
    duration = .345
    start = stamp(-duration)
    for i in range(round(duration*RATE)):
        u = i/(duration*RATE)
        tap = noise.uniform(-1,1)
        body += .063*(tap-body)
        sweep = k*(480 + 2430*u*u)
        low += sweep*band
        band += sweep*(tap - low - .62*band)
        air = .19*tanh(1.9*band + 1.6*body)
        fade = sin(pi*.58*u)**2 * min(1,(1-u)*19)
        add(start+i, air*fade, -.30+.51*u)

    # Two palms close tightly. A short low slap damps the blade's irregular
    # metal resonances, leaving a thin ring for a fraction of a second.
    start = stamp(0)
    partials = ((1453, .15, 8), (2310, .093, 13), (3571, .075, 16),
                (5536, .048, 27), (6173, .042, 38))
    knock = high = 0.
    for i in range(round(.56*RATE)):
        t = i/RATE
        tap = noise.uniform(-1,1)
        high += .55*(tap-high)
        knock += k*(95+275*exp(-t*78))
        slap = (.38*sin(knock)*exp(-t*31)
                + .52*high*exp(-t*84)
                + .24*(tap-high)*exp(-t*160))
        ring = sum(a*sin(2*pi*f*t)*exp(-r*t) for f,a,r in partials)
        fade = (1-exp(-t*3600))*min(1,(.56-t)*20)
        add(start+i, fade*(slap+ring), .12)
        add(start+i+149, fade*slap*.29, -.12)

    # Two sliding steps on a timber deck. A grainy scrape leads each weighted
    # footfall. Each following heel closes the gap with a lighter, quicker tap.
    for step,(when,pan) in enumerate(((.78,.22), (1.38,.10))):
        for rear in (False, True):
            power = (.65 if rear else 1) * (1.10 if step else 1)
            place = pan + (.13 if rear else 0.)
            duration = .135 if rear else .215
            impact = stamp(when + (.21 if rear else 0.))
            grain = floor = 0.
            length = round(duration*RATE)
            for i in range(length):
                u = i/length
                grain += (.35+.16*u)*(noise.uniform(-1,1)-grain)
                floor += .08*(grain-floor)
                drag = .24*(grain-floor)*sin(pi*u)**.8
                drag *= .76+.17*sin(59*u+step)+.07*sin(174*u)
                add(impact-length+i, power*drag, place+.09*(1-u))
            resonance = plank = 0.
            for i in range(round(.14*RATE)):
                t = i/RATE
                resonance += k*((192 if rear else 129)+9*step+135*exp(-95*t))
                plank += .28*(noise.uniform(-1,1)-plank)
                heel = .18*sin(resonance)*exp(-42*t)+.36*plank*exp(-63*t)
                fade = (1-exp(-t*1800))*min(1,(.14-t)*110)
                add(impact+i, power*fade*heel, place)

    # Air pop with a brief membrane snap for the speech bubble.
    start = stamp(1.80)
    puff = 0.
    for i in range(round(.19*RATE)):
        t = i/RATE
        puff += k*(250+855*(1-exp(-54*t))-2300*t)
        snap = .27*noise.uniform(-1,1)*exp(-t*175)
        pop = .44*sin(puff)*exp(-t*29)+.12*sin(puff*1.84)*exp(-t*58)
        fade = (1-exp(-t*880))*min(1,(.19-t)*60)
        add(start+i, fade*(snap+pop), .08)

    # Subtle early reflections, then leave the reaction quiet.
    dry = mix[:]
    for lag,level in ((.026,.098),(.047,.054),(.082,.027)):
        offset = 2*round(RATE*lag)
        for i in range(offset,len(mix)):
            mix[i] += dry[(i-offset)^1]*level
    gain = min(1., .84/max(map(abs,mix)))
    samples = array('h', (round(32767*gain*s) for s in mix))
    if sys.byteorder != 'little':
        samples.byteswap()
    with wave.open(str(path), 'wb') as wav:
        wav.setparams((2,2,RATE,0,'NONE','not compressed'))
        wav.writeframes(samples.tobytes())


def movie(frame, audio, output):
    cmd = ['ffmpeg','-loglevel','error','-y','-f','image2pipe',
           '-framerate',str(FPS),'-vcodec','mjpeg','-i','-','-i',str(audio),
           '-map','0:v:0','-map','1:a:0','-c:v','libx264','-threads','3',
           '-crf','16','-preset','fast','-pix_fmt','yuv420p','-c:a','aac',
           '-b:a','192k','-movflags','+faststart',
           '-metadata','title=白刃　真剣白刃取り',
           '-metadata','comment='+CREDIT, str(output)]
    with Popen(cmd, stdin=PIPE) as enc:
        for n in range(FRAMES):
            enc.stdin.write(frame(n))
            if n % 100 == 0:
                print(f'{n}/{FRAMES}', flush=True)
    if enc.returncode:
        raise RuntimeError(f'ffmpeg exited with code {enc.returncode}')


def render(stills=None, output=ROOT/'Hakujin.mp4'):
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/chromium')
        page = browser.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(error))
        html = (ROOT/'index.html').read_text(encoding='utf8')
        if 'requestAnimationFrame(animate)' not in html:
            raise RuntimeError('The animation loop changed. Check the offline renderer.')
        page.set_content(html.replace('requestAnimationFrame(animate)', 'void 0'))
        page.wait_for_function('epoch>0')
        page.evaluate(SETUP)

        def frame(n):
            jpg = page.evaluate('n => successFrame(n)', n)
            if errors:
                raise errors[0]
            return base64.b64decode(jpg)

        if stills:
            stills.mkdir(parents=True, exist_ok=True)
            for n in STILLS:
                (stills/f'success-{n:03d}.jpg').write_bytes(frame(n))
        else:
            with TemporaryDirectory() as temp:
                audio = Path(temp)/'mix.wav'
                soundtrack(audio)
                movie(frame,audio,output)
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--stills', type=Path, metavar='DIR',
                        help='write review frames only, without starting ffmpeg')
    parser.add_argument('--output', type=Path, default=ROOT/'Hakujin.mp4',
                        help='MP4 output file (default: Hakujin.mp4)')
    args = parser.parse_args()
    render(args.stills, args.output)
