"""Paint the posterior retina in a polar chart, then unwrap it to the GLB UVs."""
import math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates


def retinal_chart():
    size = 1536
    rng = np.random.default_rng(704)
    y, x = (np.mgrid[:size, :size] - size / 2) / (size * .235)
    disc = np.exp(-(((x-.24)/.118)**2 + ((y+.02)/.148)**2)**2)
    macula = np.exp(-(((x+.26)/.24)**2 + ((y-.03)/.20)**2))
    mottling = gaussian_filter(rng.normal(size=x.shape), 5)
    mottling /= mottling.std()
    grain = mottling * 2.2 + rng.normal(0, 1.6, x.shape)
    rgb = np.array([165, 81, 54]) + grain[..., None]
    rgb -= macula[..., None] * [32, 25, 14]
    rgb += disc[..., None] * [51, 62, 41]
    image = Image.fromarray(np.uint8(np.clip(rgb, 0, 255)))
    pen = ImageDraw.Draw(image, "RGBA")

    def pixels(point):
        return tuple((point * size * .235 + size / 2).tolist())

    def vascular_path(control, width, colour, depth):
        a,b,c,d = np.array(control, dtype=float)
        t = np.linspace(0,1,90)[:,None]
        path = (1-t)**3*a + 3*(1-t)**2*t*b + 3*(1-t)*t*t*c + t**3*d
        tangent = np.gradient(path,axis=0)
        tangent /= np.maximum(.00001,np.linalg.norm(tangent,axis=1)[:,None])
        normal = np.stack([-tangent[:,1],tangent[:,0]],axis=1)
        path += normal * np.sin(t*16+rng.random()*6) * np.sin(t*np.pi) * .009
        for i in range(1,len(path)):
            pen.line((pixels(path[i-1]),pixels(path[i])),fill=colour,
                     width=max(1,round(width*(1-.8*i/len(path)))))
        if depth:
            for i in [25,48,69]:
                length = rng.uniform(.24,.48) * (depth/2)
                turn = normal[i] * rng.choice([-1,1]) * length
                start = path[i]
                vascular_path([start,start+tangent[i]*.10+turn*.28,
                               start+tangent[i]*length*.68+turn*.67,
                               start+tangent[i]*length+turn],width*.53,colour,depth-1)

    for side in (-1,1):
        for offset, colour, width in [(0,(104,45,40,220),6.2),(.055,(137,55,40,218),4.0)]:
            start = [.24+offset*.2,-.02]
            vascular_path([start,[.24+offset,side*.17],[.02,side*(.68+offset)],[-1.15,side*(.58+offset)]],width,colour,2)
            vascular_path([start,[.30,side*(.09+offset)],[.62,side*(.42+offset)],[1.40,side*(.56+offset)]],width*.72,colour,2)

    return image


def retinal_texture():
    image = retinal_chart()
    size = image.width
    # Angular distance from the posterior pole gives an undistorted chart at the disc.
    t,u = np.mgrid[0:1024,0:2048]
    azimuth = u / 2048 * math.tau
    radius = (math.pi - .86) * (1-t/1023)
    coords = [size/2 - np.sin(azimuth)*radius*size*.235,
              size/2 + np.cos(azimuth)*radius*size*.235]
    chart=np.array(image)
    return Image.fromarray(np.stack([
        map_coordinates(chart[:,:,i],coords,order=1,mode="nearest") for i in range(3)
    ],axis=2))
