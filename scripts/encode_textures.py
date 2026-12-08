"""Encode authored PNG maps and copy the local KTX2 transcoder. Pass the path to basisu."""
import sys, subprocess, shutil
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=root/'public'/'textures'
for name in ('iris-relief','sclera','retina','choroid'):
    for level in ('full','balanced','low'):
        width=1024 if name=='iris-relief' else 2048
        height=1024
        dest=out
        if level=='balanced':
            width=width*3//4
            height=height*3//4
            dest=out/'balanced'
        if level=='low':
            width//=2
            height//=2
            dest=out/'low'
        dest.mkdir(exist_ok=True)
        subprocess.run([sys.argv[1],'-file',str(root/'assets'/'masters'/(name+'.png')),'-ktx2','-uastc','-uastc_level','1','-mipmap','-resample',str(width),str(height),'-linear' if name=='iris-relief' else '-srgb','-max_threads','4','-output_file',str(dest/(name+'.ktx2'))],check=True,stdout=subprocess.DEVNULL)
basis=root/'public'/'basis'
basis.mkdir(exist_ok=True)
for file in (root/'node_modules/three/examples/jsm/libs/basis').glob('basis_transcoder.*'):
    shutil.copy2(file,basis/file.name)

from PIL import Image, ImageOps
Image.open(root/"assets"/"masters"/"iris-relief.png").resize((96,96),Image.Resampling.LANCZOS).save(out/"swatch.webp",quality=84)

# A quarter of the iris plate enlarged across the opening spread.
iris = Image.open(root/"assets"/"masters"/"iris-relief.png").convert("L")
quarter = iris.crop((512, 0, 1024, 512))
ImageOps.colorize(quarter, "#080a0d", "#30536e").save(out/"iris-quarter.webp", quality=88)

# Detail strips for the material comparisons in the reading chapters.
detail_origins = {"sclera": (600, 135), "choroid": (1300, 210), "retina": (80, 722)}
for tissue, (left, top) in detail_origins.items():
    surface = Image.open(root/"assets"/"masters"/(tissue+".png"))
    patch = surface.crop((left, top, left + 510, top + 170))
    patch.resize((420, 140), Image.Resampling.LANCZOS).save(out/(tissue+"-detail.webp"), quality=86)

from study_plates import build_study_plates
build_study_plates(root)
