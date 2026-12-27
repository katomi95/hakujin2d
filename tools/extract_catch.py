"""Reproduce the clapping timing from a local copy of Mixkit video 43835.
Python 3.9+ and ffmpeg. Run: python extract_catch.py 43835.mp4 catch.json
This script never calls a download service. See CATCH.md for use and limitations.
"""
import argparse
import json
from pathlib import Path
import subprocess

# Hand-picked search windows on a front-on shot.  Coordinates are the approximate
# centres of two dark wristbands, in image order. Rows correspond to frames 12–27.
# The bands remain visible at contact even when one hand covers the other.
GUIDES = [
    (234,610, 935,695), (253,583, 906,658), (267,565, 887,627), (274,555, 875,614),
    (279,550, 870,595), (280,537, 867,580), (279,529, 865,565), (278,517, 862,550),
    (276,502, 863,536), (278,490, 858,521), (285,479, 847,505), (310,483, 821,491),
    (346,488, 779,485), (405,506, 730,485), (480,531, 673,481), (551,558, 625,491)
]
START = 12
WIDTH, HEIGHT = 1280, 720
FPS = 24_000 / 1001


def centroid(frame, x, y, right):
    """Locally refine a guide using the dark (red / black) band, not hand skin."""
    sx = sy = total = 0
    for j in range(y-36, min(y+37, HEIGHT)):
        for i in range(x-45, x+46):
            k = (j*WIDTH+i)*3
            r, g, b = frame[k:k+3]
            # Skin is brighter than the red wristband in the green channel.
            score = max(0, 150-(r+g+b)) if right else max(0, 63-g)*max(0, r-g)
            score *= (1-((i-x)/46)**2)*(1-((j-y)/37)**2)
            sx += score*i
            sy += score*j
            total += score
    if total == 0:
        raise ValueError(f'No band found near {(x,y)}. Check clip, timing and framing.')
    return round(sx/total, 2), round(sy/total, 2)


def extract(path):
    end = START+len(GUIDES)-1
    command = ['ffmpeg','-v','error','-i',str(path),'-an','-vf',
               f'trim=start_frame={START}:end_frame={end+1},scale={WIDTH}:{HEIGHT}',
               '-vsync','0','-f','rawvideo','-pix_fmt','rgb24','pipe:1']
    frames = subprocess.check_output(command)
    size = WIDTH*HEIGHT*3
    if len(frames) != len(GUIDES)*size:
        raise ValueError('Expected 16 frames')
    points = []
    for n, (x1,y1,x2,y2) in enumerate(GUIDES):
        buf = frames[n*size:(n+1)*size]
        points.append([*centroid(buf,x1,y1,False), *centroid(buf,x2,y2,True)])
    gap = [x2-x1 for x1,y1,x2,y2 in points]
    center_y = [(y1+y2)*.5 for x1,y1,x2,y2 in points]
    if not (620 < gap[0] < 780 and 30 < gap[-1] < 125 and 120 < center_y[0]-min(center_y) < 215):
        raise ValueError('Incompatible crop or frame rate')
    rows = []
    for n, (x1,y1,x2,y2) in enumerate(points):
        rows.append(dict(frame=START+n, t=round(n/(end-START),6),
            height=round((center_y[0]-center_y[n])/(center_y[0]-min(center_y)),6),
            closure=round((gap[0]-gap[n])/(gap[0]-gap[-1]),6),
            skew=round((y2-y1)/gap[0],6),
            screenLeft=[x1,y1], screenRight=[x2,y2]))
    return dict(source='Mixkit 43835',fps=FPS,duration=(end-START)/FPS,contactFrame=end, samples=rows)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('video',type=Path)
    parser.add_argument('output',type=Path)
    args = parser.parse_args()
    if args.video.resolve() == args.output.resolve():
        parser.error('Video and JSON paths must differ.')
    data = extract(args.video)
    args.output.write_text(json.dumps(data,indent=2)+'\n',encoding='utf8')
    for row in data['samples']:
        print(*row.values())
