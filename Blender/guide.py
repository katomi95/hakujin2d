"""Blender motion study from the game's sampled poses. See GUIDE.md for usage."""
import bpy, math, json, sys
from pathlib import Path
from mathutils import Vector, Matrix
from math import cos, sin, pi, tau

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
root=Path(__file__).resolve().parent
source=Path(args[0]) if args else root/'poses.json'
target=Path(args[1]) if len(args)>1 else root/'Hakujin_Guide.blend'
data=json.loads(source.read_text())
W,H=data['width'],data['height']
frames=data['frames']
fps=data['fps']
floor=785
S=1/250
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='HAKUJIN | motion guide'
scene.unit_settings.system='METRIC'
scene.render.resolution_x=W
scene.render.resolution_y=H
scene.render.resolution_percentage=100
scene.render.fps=fps
scene.frame_start=1
scene.frame_end=len(frames)
scene.frame_preview_start=1
scene.frame_preview_end=len(frames)
scene.sync_mode='AUDIO_SYNC'
scene.render.engine='BLENDER_WORKBENCH'
scene.render.film_transparent=False
scene.view_settings.view_transform='Standard'
scene.display.render_aa='16'
def shade(sh):
    sh.type='SOLID'
    sh.light='STUDIO'
    sh.studio_light='paint.sl'
    sh.color_type='MATERIAL'
    sh.show_cavity=True
    sh.cavity_type='WORLD'
    sh.curvature_ridge_factor=0.7
    sh.curvature_valley_factor=0.6
    sh.show_object_outline=False
    sh.show_specular_highlight=False
shade(scene.display.shading)
scene.display.matcap_ssao_distance=.045
scene.display.matcap_ssao_samples=12
scene.world=bpy.data.worlds.new('Washi')
scene.world.color=(.74,.72,.66)
def material(name,hexcolor):
    m=bpy.data.materials.new(name)
    def channel(s):
        v=int(s,16)/255
        return ((v+.055)/1.055)**2.4 if v>.04045 else v/12.92
    m.diffuse_color=tuple(channel(hexcolor[i:i+2]) for i in (0,2,4))+(1,)
    return m
black=material('Sumi | jacket','2C3238')
coal=material('Sumi | pleats','191F27')
lapel=material('Ash | lining','454E58')
ivory=material('Canvas | jacket','FCF4D9')
cream=material('Canvas | lining','DBCFAD')
indigo=material('Aizome | hakama','334867')
blue=material('Aizome | pleats','20324B')
honey=material('Kasa | straw','CEA467')
straw=material('Kasa | weave','B48A54')
skin=material('Skin','DC9A6A')
skinshade=material('Skin | shadow','B97B55')
ink=material('Lacquer','12191E')
gold=material('Brass','E5B559')
red=material('Cord','C34834')
blade=material('Steel','94B2BB')
edge=material('Hamon','E2F5FF')
backdrop=material('Paper','F3F0E6')
wood=material('Stage | lip','998C78')
muted=material('Stage | lines','716959')
def collection(name):
    c=bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c
rigs=collection('01  |  Controls')
sides={key:collection(name) for key,name in [('a','02  |  Attacker'),('b','03  |  Catcher'),('s','04  |  Katana')]}
stage=collection('05  |  Side view')
def obj(name,d,col):
    ob=bpy.data.objects.new(name,d)
    col.objects.link(ob)
    return ob
def world(xy,depth=0):
    return Vector(((xy[0]-W/2)*S,-depth*S,(floor-xy[1])*S))
def positions(frame,side):
    if side=='s':
        return {key:world(frame['sword'][key]) for key in ('guard','end','tip','contact')}
    p=frame[side]
    out={k:world(p[k]) for k in ('hip','shoulder','head')}
    for group,sign in [('front',1),('back',-1)]:
        knee,ankle=p[group]
        out[group+'.knee']=world(knee,sign*27)
        out[group+'.ankle']=world(ankle,sign*31)
    for group,sign in [('near',1),('far',-1)]:
        elbow,wrist,palm=p[group]
        # Orthographic data has no measured depth. Separate the two arms
        # only in the viewing direction to keep the pose readable.
        gap=min(1.0,math.dist(p['near'][2],p['far'][2])/120)
        depth=5 if side=='a' else 6+gap*37
        out[group+'.elbow']=world(elbow,sign*55)
        out[group+'.wrist']=world(wrist,sign*(depth+11))
        out[group+'.palm']=world(palm,sign*depth)
    return out
def links(side):
    if side=='s':
        return [('hilt','end','guard'),('blade','guard','tip')]
    pairs=[('spine','hip','shoulder'),('neck','shoulder','head')]
    for lr in ['near','far']:
        pairs.extend([(lr+'.sleeve',lr+'.shoulder',lr+'.elbow'),
                      (lr+'.forearm',lr+'.elbow',lr+'.wrist'),
                      (lr+'.hand',lr+'.wrist',lr+'.palm')])
    for lr in ['front','back']:
        pairs.extend([(lr+'.thigh',lr+'.hip',lr+'.knee'),
                      (lr+'.shin',lr+'.knee',lr+'.ankle')])
    return pairs
def helpers(side):
    if side=='s': return {}
    return {'near.shoulder':('shoulder',40),'far.shoulder':('shoulder',-40),
            'front.hip':('hip',24),'back.hip':('hip',-24)}
def rig(side,name):
    pa=[positions(frame,side) for frame in frames]
    origin=pa[0]
    rests=origin.copy()
    for key,(source_key,z) in helpers(side).items():
        rests[key]=origin[source_key]+Vector((0,-z*S,0))
    arm=bpy.data.armatures.new(name)
    rig=obj(name,arm,rigs)
    rig.show_in_front=True
    rig['Purpose']='Motion reference only. XZ from 2D pixels. Limb depth estimated.'
    rig['Source']=source.name
    arm.display_type='OCTAHEDRAL'
    ctrl=arm.collections.new('01 | Keyed points')
    derived=arm.collections.new('02 | Fitted segments')
    derived.is_visible=False
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    for key,p in rests.items():
        b=arm.edit_bones.new('P.'+key)
        b.head=p
        b.tail=p+Vector((0,10*S,0))
        b.use_deform=False
        (ctrl if key in origin else derived).assign(b)
    for key,k0,k1 in links(side):
        b=arm.edit_bones.new(key)
        b.head=rests[k0]
        d=rests[k1]-rests[k0]
        if d.length<.001: d=Vector((0,0,.01))
        b.tail=rests[k0]+d
        b.align_roll(Vector((0,-1,0)))
        derived.assign(b)
    bpy.ops.object.mode_set(mode='POSE')
    for key in origin:
        pb=rig.pose.bones['P.'+key]
        pb.bone.color.palette='THEME03' if side=='a' else 'THEME04' if side=='b' else 'THEME01'
        pb.lock_rotation=(True,True,True)
        pb.lock_scale=(True,True,True)
        # Edit bones point along +Y so location deltas use world axes.
        for frame,p in enumerate(pa,start=1):
            pb.location=p[key]-origin[key]
            pb.keyframe_insert(data_path='location',frame=frame,group=key)
        if side=='b' and key.endswith('.ankle'):
            pb.rotation_mode='XYZ'
            pb.lock_rotation=(True,False,True)
            pitch_key=key.split('.')[0]+'Pitch'
            for number,frame in enumerate(frames,1):
                pb.rotation_euler.y=-frame['b'].get(pitch_key,0)
                pb.keyframe_insert(data_path='rotation_euler',index=1,frame=number,group=key)
    for key,(source_key,z) in helpers(side).items():
        pb=rig.pose.bones['P.'+key]
        # Offset is in armature coordinates, retained when the control moves.
        con=pb.constraints.new('COPY_LOCATION')
        con.target=rig
        con.subtarget='P.'+source_key
        con.use_offset=True
        # Cancel the source's rest position, retaining the extra depth.
        pb.location=-origin[source_key]
    for key,k0,k1 in links(side):
        pb=rig.pose.bones[key]
        con=pb.constraints.new('COPY_LOCATION')
        con.target=rig
        con.subtarget='P.'+k0
        con=pb.constraints.new('STRETCH_TO')
        con.target=rig
        con.subtarget='P.'+k1
        con.volume='NO_VOLUME'
        con.keep_axis='PLANE_Z'
        con.rest_length=pb.bone.length
    bpy.ops.object.mode_set(mode='OBJECT')
    action=rig.animation_data.action
    action.name=name+' | '+str(fps)+' fps'
    # Blender 4.4 introduced layered Actions. The legacy API was removed
    # in 5.0. Generated rigs have one action slot per armature.
    if hasattr(action,'fcurves'):
        curves=action.fcurves
    else:
        curves=(curve for layer in action.layers for strip in layer.strips
                for bag in strip.channelbags for curve in bag.fcurves)
    for fc in curves:
        for key in fc.keyframe_points:
            key.interpolation='LINEAR'
    return rig,pa
rig_data={side:rig(side,name) for side,name in [('a','A | Attacker'),('b','B | Catcher'),('s','S | Sword')]}
def mesh(name,verts,faces,mats,ids=None,bind=None):
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(verts,[],faces)
    geo.update()
    if not isinstance(mats,(list,tuple)): mats=[mats]
    for m in mats: geo.materials.append(m)
    if ids:
        for p,i in zip(geo.polygons,ids): p.material_index=i
    if bind:
        side,bone=bind
        o=obj(name,geo,sides[side])
        ref=rig_data[side][0]
        o.parent=ref
        o.parent_type='BONE'
        o.parent_bone=bone
        o.location=(0,-ref.data.bones[bone].length,0)
    else:
        o=obj(name,geo,stage)
    return o
# Each ring = (position along segment in pixels, lateral radius, depth
# radius, optional lateral offset, optional depth offset).
def rings(side,bone,name,rows,mat,n=16,fold=0,stripes=0):
    verts=[]; faces=[]; ids=[]
    for row in rows:
        v,x,z,c,d=(list(row)+[0,0])[:5]
        for i in range(n):
            theta=tau*i/n
            k=1-fold*(i%2)
            verts.append(((c+x*cos(theta)*k)*S,v*S,(d+z*sin(theta)*k)*S))
    for j in range(len(rows)-1):
        for i in range(n):
            a=j*n+i; b=j*n+(i+1)%n
            faces.append((a,a+n,b+n,b))
            ids.append(int(bool(stripes and i%stripes==0)))
    faces.extend([tuple(range(n)),tuple(reversed(range(len(verts)-n,len(verts))))])
    ids.extend([0,0])
    return mesh(side+'.'+name,verts,faces,mat,ids,(side,bone))
def ell(side,bone,name,c,r,mat,n=14,m=8):
    x,v,z=c
    rx,rv,rz=r
    rows=[]
    for i in range(m+1):
        t=pi*(i/m-.5)
        rows.append((v+rv*sin(t),max(.05,rx*cos(t)),max(.05,rz*cos(t)),x,z))
    return rings(side,bone,name,rows,mat,n)
def length(side,bone): return rig_data[side][0].data.bones[bone].length/S
def character(side):
    is_a=side=='a'
    sign=1 if is_a else -1
    coat,trim,pants,shadow=(black,lapel,coal,ink) if is_a else (ivory,cream,indigo,blue)
    cord=red if is_a else gold
    P=length(side,'spine')
    # Width scale follows body length, bounded to protect extreme poses.
    q=max(.72,min(1.25,P/138))
    def profile(bone,name,rows,mat,**kw):
        return rings(side,bone,name,[[row[0]]+[v*q for v in row[1:]] for row in rows],mat,**kw)
    def detail(bone,name,center,radius,mat,n=14):
        return ell(side,bone,name,[center[0]*q,center[1],center[2]*q],[v*q for v in radius],mat,n)
    profile('spine','Gi',[(-5,33,40),(4,36,45),(.35*P,38,48),(.77*P,43,55),(.94*P,40,58),(1.03*P,33,52),(1.10*P,25,33)],coat,n=24)
    profile('spine','Obi',[(-15,41,53),(-3,42,54),(19,41,52),(23,39,51)],shadow,n=24)
    profile('spine','Obijime',[(3,43,55),(8,43,55)],cord,n=24)
    detail('spine','Knot',(-39*sign,6,0),(11,10,20),pants)
    profile('spine','Collar',[(.21*P,4,9,34*sign,4),(.59*P,8,12,37*sign,14),(.84*P,9,17,36*sign,10),(1.11*P,8,18,21*sign,8)],trim)
    L=length(side,'neck')
    profile('neck','Neck',[(-4,19,23),(.57*L,18,18),(L,19,19)],skinshade)
    profile('neck','Cowl',[(-13,29,37),(.12*L,28,35),(.36*L,22,25)],trim)
    # Head and hat inherit the neck lean.
    h='neck'
    prior=set(sides[side].objects)

    def skull(name,rows,m,**kw):
        return profile(h,name,[[L+r[0]*q]+list(r[1:]) for r in rows],m,**kw)
    def head(name,x,v,z,rx,rv,rz,m):
        return detail(h,name,(x*sign,L+v*q,z),(rx,rv,rz),m)
    skull('Head',[(-35,11,14,10*sign),(-29,22,21,6*sign),(-10,29,27),(9,30,28),(27,24,23),(34,11,14)],skin,n=20)
    skull('Hair',[(-25,14,20,-14*sign),(-6,21,27,-11*sign),(10,31,29,-2*sign),(26,28,25,-3*sign),(34,19,18,-5*sign),(38,6,8,-7*sign)],ink,n=20)
    head('Ear',1,-6,25,6,9,4,skin)
    head('Nose',28,-8,0,7,6,6,skin)
    head('Eye',22,0,18,4,1.7,2,ink)
    brow=head('Brow',21,5,18,6,1.4,2,ink)
    def pivot(o,x,v,z):
        center=Vector((x*sign*q*S,(L+v*q)*S,z*q*S))
        o.data.transform(Matrix.Translation(-center))
        o.location+=center
    pivot(brow,21,5,18)

    if is_a:
        skull('Mask',[(-38,17,20,5),(-25,28,27,4),(-10,33,29,2)],black)
        skull('Kasa underside',[(4,75,74),(10,76,76)],straw,n=48)
        skull('Kasa',[(9,78,77),(17,66,65),(48,11,11),(49,6,6)],[honey,straw],n=64,fold=.018,stripes=4)
        skull('Kasa band',[(7,79,78),(10,79,78)],ink,n=48)
        skull('Kasa cap',[(47,12,12),(52,10,10),(54,4,4)],black,n=24)
    else:
        head('Topknot',-21,32,0,18,13,13,ink)
        head('Tie',-12,34,0,5,7,14,red)
        skull('Hachimaki',[(8,32,30),(16,32,30)],ivory,n=24)
        head('Hachimaki knot',-31,10,1,8,7,10,cream)
        mouth=head('Mouth',23,-18,12,6.5,7,6,ink)
        pivot(mouth,23,-18,12)
    # Apply the secondary head tilt around the tracked head center.
    # A mouth proxy shows the supplied jaw envelope, with no audio.
    pieces=set(sides[side].objects)-prior
    lean=obj(side+'.HeadLean',None,sides[side])
    lean.empty_display_size=.025
    lean.parent=rig_data[side][0]
    lean.parent_type='BONE'
    lean.parent_bone='neck'
    for part in pieces:
        part.parent_type='OBJECT'
        part.parent_bone=''
        part.parent=lean
    for number,frame in enumerate(frames,1):
        sample=frame[side]
        lean.rotation_euler.z=sign*sample.get('tilt',0)
        lean.keyframe_insert(data_path='rotation_euler',index=2,frame=number)
        brow.rotation_euler.z=.36*sample.get('glare',0) if not is_a else -.38*sample.get('alarm',0)
        brow.keyframe_insert(data_path='rotation_euler',index=2,frame=number)
        if not is_a:
            mouth.scale.y=.1+sample.get('jaw',0)
            mouth.keyframe_insert(data_path='scale',index=1,frame=number)
    for arm in ['near','far']:
        b=arm+'.sleeve'; U=length(side,b)
        profile(b,arm+'.kimono',[(-22,10,13),(-16,20,21),(-4,25,24),(.18*U,27,25),(.56*U,31,31),(.91*U,29,29),(U+9,26,26)],coat,n=20,fold=.055)
        profile(b,arm+'.cuff',[(U-3,29,29),(U+7,28,28),(U+11,25,25)],trim,n=20)
        b=arm+'.forearm'; F=length(side,b)
        profile(b,arm+'.arm',[(-15,8,9),(-9,15,16),(.18*F,19,19),(.75*F,13,14),(F,10,11)],skin if not is_a else black)
        profile(b,arm+'.bracer',[(.21*F,20,20),(.37*F,19,19),(.75*F,15,16),(.93*F,13,13)],coal if is_a else pants,n=16)
        for i,v in enumerate([.28,.44,.6,.76,.89]):
            r=22-9*v
            profile(b,arm+'.binding.'+str(i),[(F*v,r,r),(F*v+3,r,r)],trim if is_a else blue)
        b=arm+'.hand'; K=length(side,b)
        m=skin if arm=='near' else skinshade
        if is_a:
            profile(b,arm+'.fist',[(-3,10,11),(.55*K,17,13),(K,19,17),(K+11,16,15),(K+15,10,11)],m)
            for j in range(4):
                detail(b,arm+'.grip.'+str(j),((j-1.5)*7.4,K+6,11),(4.5,10,6),skin)
            detail(b,arm+'.thumb',(10,K-2,12),(7,12,6),m)
        else:
            profile(b,arm+'.palm',[(-5,10,8),(.45*K,15,8),(K,16,6),(K+6,13,5)],m)
            for j,w in enumerate([22,28,31,27]):
                x=(j-1.5)*7.2
                profile(b,arm+'.finger.'+str(j),[(K,4.2,5,x),(K+w*.5,3.9,4.5,x*1.06),(K+w-2,3.4,3.5,x*1.13),(K+w,1.8,2,x*1.14)],m,n=10)
            profile(b,arm+'.thumb',[(.15*K,6,6,6),(.7*K,6,6,16),(K+5,5,5,20),(K+12,3,4,21)],m,n=10)
    for leg in ['back','front']:
        hakama(side,leg,q,pants,shadow)
        b=leg+'.shin'; K=length(side,b)
        profile(b,leg+'.tabi',[(.68*K,16,16),(K,13,13),(K+7,12,12)],coal if is_a else cream)
        # Control points use unrotated XYZ axes unlike fitted segments.
        a='P.'+leg+'.ankle'
        ground=round(floor-max(f[side][leg][1][1] for f in frames))
        for name,x,z,rx,rz,m in [('Sole',12,-ground+4,36,4,ink),('Foot',12,-ground+11,35,10,coal if is_a else ivory),('Heel',-5,-ground+17,16,14,coal if is_a else ivory)]:
            ell(side,a,leg+'.'+name,(x*sign*q,0,z),(rx*q,15*q,rz),m)
def hakama(side,leg,q,cloth,shadow):
    """Pleated trouser leg skinned continuously across the knee."""
    arm=rig_data[side][0]
    thigh,calf=[arm.data.bones[leg+'.'+j] for j in ('thigh','shin')]
    verts=[]; faces=[]; ids=[]; weights=[]
    n=28
    # t runs from the hip (0) to knee (1) and ankle (2).
    for j,(t,rx,rz) in enumerate([(-.025,32,31),(.12,41,34),(.45,44,35),(.95,47,36),(1.08,47,36),(1.5,45,35),(1.79,42,34),(1.84,42,34)]):
        bone=thigh if t<1 else calf
        u=t if t<1 else t-1
        center=bone.head_local.lerp(bone.tail_local,u)
        w=0 if t<.6 else 1 if t>1.4 else .4 if t<1 else .6
        basis=thigh.matrix_local.to_quaternion().slerp(calf.matrix_local.to_quaternion(),w)
        for i in range(n):
            theta=tau*i/n
            k=.82 if i%2 else 1
            offset=Vector((rx*q*k*cos(theta)*S,0,rz*q*k*sin(theta)*S))
            verts.append(center+basis@offset)
            weights.append(w)
            if j:
                a=(j-1)*n+i; b=(j-1)*n+(i+1)%n
                faces.append((a,a+n,b+n,b))
                ids.append(int(j==7 or i%4==0))
    faces.extend([tuple(range(n)),tuple(reversed(range(len(verts)-n,len(verts))))])
    ids.extend([0,1])
    ob=mesh(side+'.'+leg+'.Hakama',verts,faces,[cloth,shadow],ids)
    stage.objects.unlink(ob)
    sides[side].objects.link(ob)
    ob.parent=arm
    top=ob.vertex_groups.new(name=thigh.name)
    lower=ob.vertex_groups.new(name=calf.name)
    for i,w in enumerate(weights):
        top.add([i],1-w,'REPLACE')
        lower.add([i],w,'REPLACE')
    skinning=ob.modifiers.new('Pleats','ARMATURE')
    skinning.object=arm
    skinning.use_deform_preserve_volume=True
for side in ['a','b']:character(side)
G=length('s','hilt')
rings('s','hilt','Handle',[(-4,8,8),(2,10,10),(G-3,9,9),(G,9,9)],ink)
for j in range(8):
    x=(j+.5)*G/8
    rings('s','hilt','Braid.'+str(j),[(x-2,10,10),(x+2,10,10)],lapel)
rings('s','hilt','Kashira',[(-5,9,9),(2,11,11),(5,11,11)],gold)
rings('s','hilt','Tsuba',[(G-8,14,14),(G-6,24,24),(G-1,24,24),(G+1,19,19)],ink,n=28)
rings('s','hilt','Rim',[(G-4,25,25),(G-2,25,25)],gold,n=28)
B=length('s','blade')
rings('s','blade','Habaki',[(0,9,7),(13,7,5)],gold)
def steel():
    verts=[];faces=[];ids=[]
    for j in range(33):
        t=j/32
        center=11*t*(1-t)
        r=(6.8-2*t)*min(1,(1-t)*16+.02)
        center-=max(0,(t-.9375)*16)*4.6
        d=2.6*(1-.8*t)
        for x,z in [(-r,-d),(-r,d),(.18*r,d),(r,0),(.18*r,-d)]:
            verts.append(((center+x)*S,B*t*S,z*S))
        if j:
            for i in range(5):
                a=5*(j-1)+i;b=5*(j-1)+(i+1)%5
                faces.append((a,b,b+5,a+5))
                ids.append([2,0,1,1,0][i])
    mesh('s.Katana',verts,faces,[blade,edge,lapel],ids,('s','blade'))
steel()
def panel(name,x,y,w,h,mat,z=-200):
    verts=[world((x+u,y+v),z) for u,v in [(0,0),(0,h),(w,h),(w,0)]]
    return mesh(name,verts,[(0,1,2,3)],mat)
def caption(name,content,x,y,size,color,align='LEFT'):
    f=bpy.data.curves.new(name,'FONT')
    f.body=content
    f.size=size*S
    f.space_character=1.2
    f.align_x=align
    f.materials.append(color)
    o=obj(name,f,stage)
    o.rotation_euler.x=pi/2
    o.location=world((x,y),-185)
panel('Backdrop',-900,-900,W+1800,H+1800,backdrop,-260)
panel('Ground',-300,floor,W+600,4,wood)
for j in range(33):
    panel('Scale',j*50,floor+4,2,6 if j%5 else 14,wood)
panel('Mark',52,833,7,21,red)
caption('Name','HAKUJIN    /    MOTION GUIDE',74,851,22,ink)
caption('Details',f'SIDE VIEW      /      {fps} FPS',W-53,851,18,muted,'RIGHT')
cam=obj('Side view',bpy.data.cameras.new('Orthographic'),stage)
cam.data.type='ORTHO'
cam.data.ortho_scale=W*S
cam.data.passepartout_alpha=1.0
cam.location=world((W/2,H/2),2400)
cam.rotation_euler.x=pi/2
scene.camera=cam
contact=data.get('contactFrame',len(frames))
for key,label in [('u','Raise'),('step','Step'),('lift','Catch motion')]:
    start=next((idx for idx,frame in enumerate(frames,1) if frame.get(key,0)>.005),None)
    if start: scene.timeline_markers.new(label,frame=start)
scene.timeline_markers.new('Contact',frame=contact)
# Times are relative to the blade catch. Nearest sampled frame at 60 fps.
cues=[('Front 1',.78),('Back 1',.99),('Front 2',1.38),('Back 2',1.59),('Shout',1.80)]
for label,delay in cues:
    mark=contact+round(delay*fps)
    if mark<=len(frames):
        scene.timeline_markers.new(label,frame=mark)


# Optional measured trajectory overlays for pose review. These remain
# independent of subsequent manual edits to the control points.
trails=collection('06  |  Trajectories')
trails.hide_render=True
def trajectory(label,side,key,color):
    points=[sample[key].copy() for sample in rig_data[side][1]]
    for p in points: p.y=-110*S
    cu=bpy.data.curves.new(label,'CURVE')
    cu.dimensions='3D'
    cu.resolution_u=1
    cu.bevel_depth=1.3*S
    cu.bevel_resolution=2
    cu.materials.append(color)
    line=cu.splines.new('POLY')
    line.points.add(len(points)-1)
    for p,value in zip(line.points,points): p.co=(*value,1)
    obj(label,cu,trails)
    # Marks are spaced in time, so velocity changes are visible.
    verts=[]; faces=[]
    for frame,center in enumerate(points,1):
        if (frame-contact)%max(1,round(fps/10)): continue
        r=6 if frame==contact else 3
        start=len(verts)
        for j in range(12):
            theta=j*tau/12
            verts.append(center+Vector((r*S*cos(theta),-.01,r*S*sin(theta))))
        faces.append(tuple(range(start,start+12)))
    ob=mesh(label+' | 0.1 s',verts,faces,color)
    stage.objects.unlink(ob)
    trails.objects.link(ob)
trajectory('Blade tip','s','tip',red)
trajectory('Guard','s','guard',material('Path | Brass','B4811A'))
trajectory('Near palm','b','near.palm',material('Path | Indigo','0F57A2'))
trajectory('Far palm','b','far.palm',material('Path | Teal','15827C'))
trajectory('Front ankle','b','front.ankle',material('Path | Front foot','A03B6D'))
trajectory('Back ankle','b','back.ankle',material('Path | Back foot','603F8C'))
bpy.context.view_layer.layer_collection.children[trails.name].hide_viewport=True
scene.frame_set(contact)
for o in bpy.context.selected_objects: o.select_set(False)
bpy.context.view_layer.objects.active=rig_data['b'][0]
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        shade(space.shading)
        space.overlay.show_overlays=False
        space.show_gizmo=False
        rv=space.region_3d
        rv.view_perspective='CAMERA'
        rv.view_camera_zoom=10
        rv.view_camera_offset=(0,0)
        rv.view_location=(0,0,1.3)
        rv.view_distance=5
# Validate every joint, segment and contact pose against source coordinates.
for index in range(1,len(frames)+1):
    scene.frame_set(index)
    for side,(arm,pa) in rig_data.items():
        expected=pa[index-1].copy()
        for k,(base,z) in helpers(side).items(): expected[k]=expected[base]+Vector((0,-z*S,0))
        for k,s in expected.items():
            p=arm.pose.bones['P.'+k].head
            assert (p-s).length<.0001,(index,side,k,p,s)
        for k,a,b in links(side):
            p=arm.pose.bones[k]
            assert (p.head-expected[a]).length<.0001 and (p.tail-expected[b]).length<.0001,(index,side,k,p.head,p.tail,expected[a],expected[b])
    if index>=contact and frames[index-1].get('success',False):
        catcher=rig_data['b'][0].pose.bones
        center=(catcher['P.near.palm'].head+catcher['P.far.palm'].head)/2
        steel_point=rig_data['s'][0].pose.bones['P.contact'].head
        assert (center-steel_point).length<.01*S,(index,center,steel_point)
scene.frame_set(contact)
guide=root/'GUIDE.md'
if guide.exists(): bpy.data.texts.load(str(guide),internal=True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(target.absolute()),compress=True)
print('Guide validation passed:',len(frames),'frames,',len(bpy.data.objects),'objects.')
