"""Run with Blender --background --python scripts/build_eye.py. Coordinates below are in mm, +Z anterior."""
import bpy, math, os
from math import sin, cos, pi, sqrt
from mathutils import Vector
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
def blender(v): return (v[0]*.001, -v[2]*.001, v[1]*.001)
eye=bpy.data.objects.new("EyeRoot",None)
bpy.context.collection.objects.link(eye)

def surface(name, fn, rings, sides, origin=(0,0,0), patches=1):
    verts,uv,faces=[],[],[]
    for k in range(patches):
        offset=len(verts)
        for j in range(rings+1):
            t=j/rings
            for i in range(sides+1):
                u=i/sides
                verts.append(blender(fn(u,t,k)))
                uv.append((u,1-t))
        for j in range(rings):
            for i in range(sides):
                a=offset+j*(sides+1)+i
                faces.append((a,a+sides+1,a+sides+2,a+1))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    tex=mesh.uv_layers.new(name="Surface")
    for loop in mesh.loops: tex.data[loop.index].uv=uv[loop.vertex_index]
    for f in mesh.polygons: f.use_smooth=True
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent=eye
    obj.location=blender(origin)
    return obj
def shell(radius,start,end):
    def f(u,t,k):
        a=u*2*pi
        b=start+(end-start)*t
        return (radius*sin(b)*cos(a),radius*sin(b)*sin(a),radius*cos(b))
    return f
def disk(rad,height):
    return lambda u,t,k:(rad*t*cos(2*pi*u),rad*t*sin(2*pi*u),height*(1-t*t))
def build(lod):
    n=128 if lod=="high" else 80 if lod=="balanced" else 48
    m=n//2
    surface("Sclera",shell(12,.519,pi-.002),m,n)
    # Small annular overlap at the limbus seats the dome onto the tunic.
    surface("Cornea",disk(6.03,2.48),m//2,n,(0,0,10.40))
    surface("AqueousHumour",disk(5.91,1.87),16,n,(0,0,10.35))
    surface("Iris",lambda u,t,k:((1.67+4.36*t)*cos(2*pi*u),(1.67+4.36*t)*sin(2*pi*u),.12*sin(t*pi)-.14*t),20,n,(0,0,10.39))
    surface("Lens",lambda u,t,k:(4.6*sin(t*pi)*cos(2*pi*u),4.6*sin(t*pi)*sin(2*pi*u),1.85*cos(t*pi)-.23*sin(t*pi)**2),m//2,n,(0,0,8.34))
    def ciliary(u,t,k):
        a=u*2*pi
        cross=2*pi*t
        # Folds taper along the inner face of the muscular belt.
        inner=(1-cos(cross))*.5
        phase=68*a+.62*sin(5*a)+.37*sin(11*a)+.78*sin(cross)
        crest=(.5+.5*cos(phase))**2
        r=6.42+.73*cos(cross)-.60*inner*crest
        z=.60*sin(cross)-1.70*(1-inner)**2+.36*inner*crest+.08*sin(3*a)
        return (r*cos(a),r*sin(a),z)
    surface("CiliaryBody",ciliary,18,256,(0,0,8.2))
    def fibre(u,t,k):
        a=(k+(t-.5)*.75)*2*pi/96
        r=4.48+t*(1.08+.12*cos(68*a))
        return ((r+.027*cos(2*pi*u))*cos(a),(r+.027*cos(2*pi*u))*sin(a),.40*(1-t)*(-1 if k%2 else 1)+.027*sin(2*pi*u))
    surface("ZonularFibres",fibre,3,5,(0,0,8.34),96)
    surface("VitreousHumour",lambda u,t,k:(10.85*sin(t*pi)*cos(2*pi*u),10.85*sin(t*pi)*sin(2*pi*u),8.64*cos(pi*t)-1.58*sin(pi*(1-t)/2)**4),m//2,n,(0,0,-.65))
    surface("Choroid",shell(11.49,.66,pi-.002),m,n)
    surface("Retina",shell(11.15,.86,pi-.002),m,n)
    def nerve(u,t,k):
        a=2*pi*u
        radius=(1.50+.28*sin(t*pi)-.19*t)*(.99+.024*cos(a*13+1.8*t))
        return (radius*cos(a)+2.1*t*t,radius*sin(a)-1.75*t*t-.40*sin(pi*t),-8.6*t)
    surface("OpticNerve",nerve,24,64,(2.8,.5,-11.58))
    path=ROOT/"public"/"models"/f"eye-{lod}.glb"
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True,export_materials='NONE',export_animations=False)
    for obj in list(eye.children): bpy.data.objects.remove(obj,do_unlink=True)
for level in ("high","balanced","low"): build(level)
