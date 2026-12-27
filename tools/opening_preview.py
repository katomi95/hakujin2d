"""Render the opening directly from index.html. --stills DIR needs no audio file."""
import argparse
import base64
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from subprocess import PIPE, Popen
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

if __package__:
    from .preview import CREDIT, FPS, RATE, ROOT, soundtrack
else:
    from preview import CREDIT, FPS, RATE, ROOT, soundtrack

MUSIC = ROOT/'assets'/'taiko.mp3'
OUTPUT = ROOT/'Hakujin_OP.mp4'
BATCH = 16

# Keep the pixel data in Chromium. One local binary download per batch avoids
# serializing hundreds of large images over Playwright's JSON transport.
SETUP = r"""async () => {
  await document.fonts.ready;
  if (stage.width !== 1600 || stage.height !== 900)
    throw Error('Expected a 1600 x 900 stage');
  running = true;
  window.openingStill = n => {
    renderOpeningMovie(n/60);
    return stage.toDataURL('image/jpeg', .97).split(',')[1];
  };
  window.openingBatch = async ([start, end]) => {
    const frames = [];
    for (let n=start; n<end; n++) {
      renderOpeningMovie(n/60);
      frames.push(new Promise((resolve,reject) =>
        stage.toBlob(blob => blob ? resolve(blob) : reject(Error('JPEG failed at '+n)),
                     'image/jpeg', .97)));
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(await Promise.all(frames)));
    a.download = 'frames-'+start+'.mjpg';
    a.click();
    return a.href;
  };
  return OP.hit;
}"""


def audio_filter(hit, frames):
    """Start the score at zero, then make room for the swish and the catch."""
    total = frames * RATE // FPS
    offset = round((hit-1.7)*RATE)
    if offset < 0:
        raise ValueError('The opening must include the 1.7 s lead-in to contact.')
    return (
        f'[1:a]aresample={RATE},aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS,'
        f"volume='0.72-0.43*clip((t-{hit-.58:.6f})/.42,0,1)':eval=frame,"
        f'afade=t=out:st={frames/FPS-.60:.6f}:d=0.60,atrim=end_sample={total}[score];'
        f'[2:a]adelay={offset}S:all=1,apad=whole_len={total},atrim=end_sample={total}[fx];'
        '[fx][score]amix=inputs=2:normalize=0:duration=first,'
        'alimiter=limit=0.87:attack=4:release=65:level=false:latency=true,'
        f'atrim=end_sample={total}[mix]'
    )


def movie(page, hit, frames, sfx, output):
    cmd = [
        'ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate',str(FPS),
        '-vcodec','mjpeg','-i','pipe:0','-i',str(MUSIC),'-i',str(sfx),
        '-filter_complex',audio_filter(hit,frames),'-map','0:v:0','-map','[mix]',
        '-vf','scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709',
        '-c:v','libx264','-threads','3','-crf','15','-preset','fast',
        '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
        '-pix_fmt','yuv420p','-c:a','aac','-b:a','224k','-ar',str(RATE),
        '-movflags','+faststart','-metadata','title=白刃　オープニング',
        '-metadata','comment='+CREDIT,str(output)
    ]
    # Keep at most one batch queued while Chromium prepares the following one.
    with Popen(cmd, stdin=PIPE) as enc, ThreadPoolExecutor(max_workers=1) as io:
        writing = None
        for start in range(0,frames,BATCH):
            end = min(start+BATCH,frames)
            with page.expect_download(timeout=60000) as pending:
                url = page.evaluate('range => openingBatch(range)',[start,end])
            download = pending.value
            data = download.path().read_bytes()
            download.delete()
            if writing is not None:
                writing.result()
            writing = io.submit(enc.stdin.write,data)
            page.evaluate('url => URL.revokeObjectURL(url)',url)
            if start % (BATCH*4) == 0 or end == frames:
                print(f'{end}/{frames}',flush=True)
        writing.result()
    if enc.returncode:
        raise RuntimeError(f'ffmpeg exited with code {enc.returncode}')


def render(stills=None, output=OUTPUT):
    if stills is None and not MUSIC.is_file():
        raise FileNotFoundError(MUSIC)
    html = (ROOT/'index.html').read_text(encoding='utf8')
    if 'requestAnimationFrame(animate)' not in html:
        raise RuntimeError('The animation loop changed. Check the offline renderer.')
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/chromium')
        page = browser.new_page(accept_downloads=True)
        page.set_content(html.replace('requestAnimationFrame(animate)','void 0'))
        page.wait_for_function('epoch>0')
        hit = page.evaluate(SETUP)
        frames = round((hit+3.25)*FPS)+1
        print(f'Contact at {hit:.3f}s, {frames} frames at {FPS} fps',flush=True)
        if stills is not None:
            stills.mkdir(parents=True,exist_ok=True)
            samples = set(range(0,round(hit*FPS),FPS//2))
            for t in (-1.70,-.35,-.03,0,.035,.18,.78,1.38,1.8,1.97,2.45,3.25):
                samples.add(round((hit+t)*FPS))
            for n in sorted(samples):
                image = page.evaluate('n => openingStill(n)',n)
                (stills/f'opening-{n:04d}.jpg').write_bytes(base64.b64decode(image))
        else:
            with TemporaryDirectory() as temp:
                sfx = Path(temp)/'success.wav'
                soundtrack(sfx)
                movie(page,hit,frames,sfx,output)
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--stills',type=Path,metavar='DIR',
                        help='save selected frames only, without encoding a movie')
    parser.add_argument('--output',type=Path,default=OUTPUT,help='output MP4 path')
    args = parser.parse_args()
    render(args.stills,args.output)
