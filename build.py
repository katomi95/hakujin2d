"""Assemble the offline single-file edition. Python standard library only."""
from pathlib import Path
from base64 import b64encode
import html
root=Path(__file__).resolve().parent
def source(file):
    return (root/'src'/file).read_text(encoding='utf8')
def embed(name,mime):
    return 'data:'+mime+';base64,'+b64encode((root/'assets'/name).read_bytes()).decode()
js='\n'.join(source(stem+'.js') for stem in ('tracks','pose','actors','paint','opening','game'))
page=(source('screen.html').replace('/*STYLE*/',source('style.css'))
    .replace('/*SCRIPT*/',js).replace('/*IMAGE*/',embed('shrine.webp','image/webp'))
    .replace('/*TAIKO*/',embed('taiko.mp3','audio/mpeg'))
    .replace('/*FONT*/',embed('YujiBoku.subset.ttf','font/ttf'))
    .replace('/*LICENSE*/',html.escape((root/'assets/OFL.txt').read_text(encoding='utf8'))))
(root/'index.html').write_text(page,encoding='utf8')
