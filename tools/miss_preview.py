"""Render one missed catch at 60 fps. --stills DIR writes review frames only."""
import argparse
from array import array
import base64
from math import cos, exp, pi, sin, sqrt, tanh
from pathlib import Path
from random import Random
from subprocess import check_output, PIPE, Popen
import sys
from tempfile import TemporaryDirectory
import wave

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FPS, FRAMES, RATE = 60, 247, 48000
STILLS = (0, 72, 100, 102, 108, 112, 119, 138, 146, 147, 154, 174, 205, 246)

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
  window.missFrame = n => {
    const t = (n-102)/60;
    const opts = {duration:1.4,success:false,press:-.015,breath:t+2};
    draw(duel(t,opts),opts.breath,'replay',opts);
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
          'Timing, poses, scale and contact modified. Miss reaction animated in game.')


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

    # A short sweep of band-limited air moving with the katana.
    low = band = 0.
    for i in range(round(.44 * RATE)):
        u = i / (.44 * RATE)
        sweep = k * (600 + 2650*sin(2.7*u)**2)
        low += sweep*band
        band += sweep*(noise.uniform(-1,1) - low - .67*band)
        air = .17 * tanh(2.1*band) * sin(pi*u)**1.8
        add(stamp(-.34)+i, air, -.34+.61*u)

    # A wooden knock with a noise transient, followed by a flexing spring.
    core = ring = flex = rasp = 0.
    for i in range(round(.61 * RATE)):
        t = i / RATE
        core += k * (102+340*exp(-t*88))
        ring += k * (541+530*exp(-t*132))
        knock = (1-exp(-t*1600)) * (
            .38*exp(-t*24)*sin(core) + .21*exp(-t*46)*sin(ring)
            + .17*exp(-t*156)*noise.uniform(-1,1))
        wobble = sin(2*pi*(13.1*t-5.6*t*t))*exp(-3.8*t)
        hz = 195+101*exp(-9*t)+166*wobble
        flex += k*hz
        rasp += k*(hz*2.73+90*wobble)
        spring = (.18*sin(flex)+.064*sin(rasp)) * (1-exp(-t*31))*exp(-6.4*t)
        add(stamp(.10)+i, (knock+spring)*min(1,(.61-t)*35), .22)

    # Small bubble as the comment appears. Keep the centre channel clear.
    puff = 0.
    for i in range(round(.105 * RATE)):
        t = i / RATE
        puff += k * (320 + 780*(1-exp(-46*t)))
        pop = .10 * sin(puff) * (1-exp(-t*550))*exp(-t*43)
        add(stamp(.74)+i, pop*min(1,(.105-t)*160), -.08)

    # The swordsman shuffles backwards after a beat of stunned silence.
    for start,level in ((1.06,.11),(1.34,.15)):
        low=phase=0.
        for i in range(round(.29 * RATE)):
            t = i / RATE
            low += .21 * (noise.uniform(-1,1)-low)
            drag = .29 * low * sin(pi * min(1,t/.125))**2
            x = max(0.,t-.122)
            phase += k*(81+116*exp(-x*100))
            heel = (1-exp(-x*330))*exp(-x*31) * (sin(phase)+2.3*low)
            add(stamp(start-.122)+i,level*(drag+heel)*min(1,(.29-t)*100),-.57)

    line = ROOT/'assets'/'line.mp3'
    if line.is_file():
        speech = array('f')
        speech.frombytes(check_output([
            'ffmpeg','-loglevel','error','-i',str(line),'-vn','-ac','1',
            '-ar',str(RATE),'-f','f32le','pipe:1']))
        if sys.byteorder != 'little':
            speech.byteswap()
        start = stamp(.74)
        length = min(len(speech), count-start)
        gain = .77 / max(1e-6, max(map(abs, speech), default=0))
        for i in range(length):
            add(start+i, speech[i]*gain*min(1,(length-i)/720), 0.)

    samples = array('h', (round(32767*s) for s in mix))
    if sys.byteorder != 'little':
        samples.byteswap()
    with wave.open(str(path), 'wb') as wav:
        wav.setparams((2,2,RATE,0,'NONE','not compressed'))
        wav.writeframes(samples.tobytes())


def movie(frame, audio):
    cmd = ['ffmpeg','-loglevel','error','-y','-f','image2pipe',
           '-framerate',str(FPS),'-vcodec','mjpeg','-i','-','-i',str(audio),
           '-map','0:v:0','-map','1:a:0','-c:v','libx264','-threads','3',
           '-crf','16','-preset','fast','-pix_fmt','yuv420p','-c:a','aac',
           '-b:a','192k','-movflags','+faststart',
           '-metadata','title=白刃　真剣白刃取り',
           '-metadata','comment='+CREDIT, str(ROOT/'Hakujin_Miss.mp4')]
    with Popen(cmd, stdin=PIPE) as enc:
        for n in range(FRAMES):
            enc.stdin.write(frame(n))
            if n % 100 == 0:
                print(f'{n}/{FRAMES}', flush=True)
    if enc.returncode:
        raise RuntimeError(f'ffmpeg exited with code {enc.returncode}')


def render(stills=None):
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
            jpg = page.evaluate('n => missFrame(n)', n)
            if errors:
                raise errors[0]
            return base64.b64decode(jpg)

        if stills:
            stills.mkdir(parents=True, exist_ok=True)
            for n in STILLS:
                (stills/f'miss-{n:03d}.jpg').write_bytes(frame(n))
        else:
            with TemporaryDirectory() as temp:
                audio = Path(temp)/'mix.wav'
                soundtrack(audio)
                movie(frame,audio)
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--stills', type=Path, metavar='DIR',
                        help='write review frames only, without starting ffmpeg')
    render(parser.parse_args().stills)
