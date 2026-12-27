"""Extract first kirioroshi of Das Morton's Iaido 3.webm (CC BY 4.0).
Run python extract_strike.py Iaido_3.webm strike.json (requires ffmpeg, numpy).
The source is filmed obliquely. All coordinates are screen measurements, not 3D.
"""
import json
import subprocess
import sys
import numpy as np

# Rotoscope markers: frame, tsuba XY, kashira XY. Coordinates relative to the
# (400,78)..(1120,528) region viewed at 40%. Seed the local dark-edge tracker.
HILT = [
 (0,77,75,112,94),(3,82,75,117,94),(6,86,75,120,95),(9,89,75,122,97),
 (12,91,73,124,97),(15,95,71,126,96),(18,100,69,129,94),(19,102,68,130,94),
 (20,106,68,132,94),(21,109,68,134,94),(22,112,68,136,96),(23,116,67,139,98),
 (24,120,68,142,100),(25,125,69,144,104),(26,131,70,146,106),(27,138,72,149,111),
 (28,144,74,152,115),(29,148,77,154,119),(30,152,79,156,123),(31,156,82,156,126),
 (32,160,83,155,127),(33,164,85,153,128),(34,167,86,151,129),(35,171,88,149,129),
 (36,174,89,149,129),(37,176,91,150,129),(38,179,93,151,128),(39,181,96,151,127),
 (40,183,97,152,126),(41,185,99,153,125),(42,186,100,154,124)]
# Frame, belt center XY, stepping foot X (the hakama hides it until frame 20).
# Coordinates in a second, full-height guide: crop X=160, scale=1/3.
BODY = [(0,119,174,124),(6,122,174,124),(12,125,175,124),(15,126,175,125),
        (18,131,175,136),(21,136,174,160),(24,141,173,177),(27,146,173,189),
        (30,150,173,193),(33,155,172,194),(36,161,170,194),(39,166,168,194),
        (42,169,166,194)]
def interp(markers, n):
    frame,*values=np.array(markers).T
    return [np.interp(n, frame, col) for col in values]

def centroid(weights,x,y,sigma):
    dy,dx=np.mgrid[:weights.shape[0],:weights.shape[1]]
    dist=((dx-x)**2+(dy-y)**2)/(sigma**2)
    w=weights*np.exp(-dist/2)*(dist<5)
    if w.sum()<=0: raise ValueError('Check source framing')
    return (dx*w).sum()/w.sum(), (dy*w).sum()/w.sum()

def extract(path):
    data=subprocess.check_output(['ffmpeg','-v','error','-i',path,'-an','-vf',
        'trim=end_frame=43,crop=720:450:400:78,scale=576:360,setpts=N/FRAME_RATE/TB','-vsync','0',
        '-pix_fmt','rgb24','-f','rawvideo','pipe:1'])
    frames=np.frombuffer(data,dtype=np.uint8).reshape((43,360,576,3))
    out=[]
    for i,frame in enumerate(frames):
        r,g,b=frame.astype(float).transpose(2,0,1)
        gx,gy,ex,ey=interp(HILT,i)
        dark=np.maximum(0,130-(r+g+b)/3)**2
        x,y=centroid(dark,2*gx,2*gy,4)
        u,v=centroid(dark,2*ex,2*ey,4)
        # Face protection has distinctive blue highlights under a light window.
        hx,hy=centroid(np.maximum(0,b-r-9)*np.maximum(0,164-g),130+i,178,22)
        bx,by,step=interp(BODY,i)
        angle=np.degrees(np.arctan2(y-v,x-u))
        out.append(dict(frame=i, guard=[400+x*1.25,78+y*1.25],end=[400+u*1.25,78+v*1.25],
                        helmet=[400+hx*1.25,78+hy*1.25], angle=angle,
                        belt=[160+3*bx,3*by],foot=160+3*step))
    return dict(source='Iaido 3.webm / Das Morton / CC BY 4.0',fps=30000/1001,samples=out)

if __name__=='__main__':
    motion=extract(sys.argv[1])
    with open(sys.argv[2],'w') as output: json.dump(motion,output,indent=1)
    for row in motion['samples']:
        print(row['frame'], *(round(x,1) for x in [*row['guard'],*row['helmet'],row['angle']]))
