"""Read back the saved success take, checking joints, markers and footfalls."""
import bpy
import json
from pathlib import Path

S=bpy.context.scene
source=json.loads(Path(__file__).with_name('poses.json').read_text())
frames=source['frames']
assert S.frame_current==source['contactFrame']==103
assert S.frame_start==1 and S.frame_end==len(frames)==298
assert S.render.fps==source['fps']==60
assert bpy.context.view_layer.layer_collection.children['06  |  Trajectories'].hide_viewport
assert all(name in bpy.data.objects for name in ('Front ankle','Back ankle'))
guide=bpy.data.texts['GUIDE.md'].as_string()
assert guide.startswith('# 白刃') and '298 フレーム' in guide and '殺す気か！' in guide
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        assert area.spaces.active.region_3d.view_perspective=='CAMERA'
        assert not area.spaces.active.overlay.show_overlays
assert not bpy.data.sounds
for ob in S.objects:
    if ob.type=='ARMATURE':
        action=ob.animation_data.action
        curves=action.fcurves if hasattr(action,'fcurves') else [
            curve for layer in action.layers for strip in layer.strips
            for bag in strip.channelbags for curve in bag.fcurves]
        assert all(len(fc.keyframe_points)==len(frames) for fc in curves)
        print(ob.name,len(ob.data.bones),'bones',len(curves),'curves')
markers={m.name:m.frame for m in S.timeline_markers}
print(markers)
for key,idx in [('Contact',103),('Front 1',150),('Back 1',162),('Front 2',186),('Back 2',198),('Shout',211)]:
    assert markers[key]==idx,(key,idx)
actors={'a':bpy.data.objects['A | Attacker'].pose.bones,
        'b':bpy.data.objects['B | Catcher'].pose.bones,
        's':bpy.data.objects['S | Sword'].pose.bones}
def xycheck(i,role,name,target):
    point=actors[role]['P.'+name].head
    assert abs(point.x*250+800-target[0])<.01,(i,role,name,'x')
    assert abs(785-point.z*250-target[1])<.01,(i,role,name,'z')
max_error=0
for i,frame in enumerate(frames,1):
    S.frame_set(i)
    for role in ['a','b']:
        person=frame[role]
        for k in ['head','shoulder','hip']:
            xycheck(i,role,k,person[k])
        for lr in ['near','far']:
            for k,xy in zip(['elbow','wrist','palm'],person[lr]):
                xycheck(i,role,lr+'.'+k,xy)
        for lr in ['front','back']:
            for k,xy in zip(['knee','ankle'],person[lr]):
                xycheck(i,role,lr+'.'+k,xy)
    for k in ['guard','tip','end','contact']:
        xycheck(i,'s',k,frame['sword'][k])
    for role in ('a','b'):
        anchor=bpy.data.objects[role+'.HeadLean']
        assert bpy.data.objects[role+'.Head'].parent_type=='OBJECT'
        assert (anchor.matrix_world.translation-actors[role]['P.head'].head).length<.0001
    assert abs(bpy.data.objects['b.Mouth'].scale.y-.1-frame['b'].get('jaw',0))<.0001
    for leg in ['front','back']:
        pitch=actors['b']['P.'+leg+'.ankle'].rotation_euler.y
        assert abs(pitch+frame['b'].get(leg+'Pitch',0))<.0001
    if i>=103:
        near=actors['b']['P.near.palm'].head
        far=actors['b']['P.far.palm'].head
        target=actors['s']['P.contact'].head
        max_error=max(max_error,((near+far)*.5-target).length*250)
assert max_error<.01,max_error
print('Maximum contact error from frame 103 to 298:',max_error,'px')
for leg,keys in [('front',[103,150,186]),('back',[103,162,198])]:
    feet=[frames[i-1]['b'][leg][1] for i in keys]
    assert feet[0][0]>feet[1][0]>feet[2][0],(leg,feet)
    assert max(p[1] for p in feet)-min(p[1] for p in feet)<1,(leg,feet)
    print(leg,feet)
print('Reopen, pose, contact and step tests passed.')
