"""render.py OUT FRAMES [--w 1080 --spp 20 --noblur]; FRAMES: 0-20,33 (nomor frame film)"""
import sys,os,time,argparse,bpy
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import kit,shots
from kit import DYN
ap=argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('frames'); ap.add_argument('--w',type=int,default=1080); ap.add_argument('--spp',type=int,default=20); ap.add_argument('--noblur',action='store_true'); A=ap.parse_args()
fs=[]
for p in A.frames.split(','):
    a,*b=p.split('-'); fs+=range(int(a),int(b[0] if b else a)+1)
fs=[f for f in fs if f<shots.TOTAL]; os.makedirs(A.out,exist_ok=True)
by={}
def tags(f,t,s,cam,p):
    import json; from bpy_extras.object_utils import world_to_camera_view as wv; from mathutils import Vector
    bpy.context.view_layer.update(); out=[]
    for g,n,says in shots.TAGS:
        w=g.head.matrix_world@Vector((0,0,2.0)); v=wv(s,cam,w)
        if v.z>.5: out.append([n,v.x,1-v.y,v.z/ (1/ (2*__import__('math').tan(cam.data.angle/2))),next(((q,t-a) for q,a,b in says if a<=t<b),None)])
    json.dump(out,open(p[:-4]+'.json','w'))
for f in fs: by.setdefault(shots.which(f),[]).append(f)
for name,L in by.items():
    t0=time.time(); kit.reset(); shots.TAGS.clear(); kit.FOG.update(col=(.95,.62,.45),den=.0035); upd=shots.SHOTS[name](); s=bpy.context.scene; base=shots.frange(name)[0]
    s.render.engine='CYCLES'; cy=s.cycles; cy.samples=A.spp; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.05; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=5; cy.diffuse_bounces=2; cy.glossy_bounces=2; cy.transparent_max_bounces=6; cy.caustics_reflective=cy.caustics_refractive=False; cy.sample_clamp_indirect=4
    s.render.use_persistent_data=True; s.render.resolution_x=A.w; s.render.resolution_y=A.w*16//9; s.render.fps=24; s.render.use_motion_blur=not A.noblur; s.render.motion_blur_shutter=.4
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Punchy'; s.view_settings.exposure=.7 if name not in('space','boom','end') else .2
    s.render.image_settings.file_format='JPEG'; s.render.image_settings.quality=95
    try: bpy.context.preferences.edit.keyframe_new_interpolation_type='LINEAR'
    except Exception as e: print(e)
    print(name,'scene',round(time.time()-t0,1),flush=True); cam=s.camera
    for f in L:
        p=os.path.join(A.out,f'{f:04d}.jpg')
        if os.path.exists(p): continue
        t1=time.time()
        for o in DYN: o.animation_data_clear()
        cam.data.animation_data_clear()
        if not A.noblur:
            for k in(-1,1):
                upd((f-base+k)/24)
                for o in DYN:
                    o.keyframe_insert('location',frame=f+k); o.keyframe_insert('rotation_quaternion' if o.rotation_mode=='QUATERNION' else 'rotation_euler',frame=f+k)
        upd((f-base)/24)
        if not A.noblur:
            for o in DYN:
                o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_quaternion' if o.rotation_mode=='QUATERNION' else 'rotation_euler',frame=f)
        s.frame_set(f); s.render.filepath=p; tags(f,(f-base)/24,s,cam,p); bpy.ops.render.render(write_still=True); print(name,f,round(time.time()-t1,1),flush=True)
