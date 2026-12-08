"""Make duotone enlargements from the model's original tissue artwork."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps
from fundus import retinal_chart


def build_study_plates(root):
    masters = root / "assets" / "masters"
    output = root / "public" / "textures"

    def print_plate(name, values, shadow, highlight):
        tone = Image.fromarray(np.uint8(np.clip(values, 0, 1) * 255))
        # At page scale fine UV grain competes with the drawn vessels.
        plate = ImageOps.colorize(tone.filter(ImageFilter.GaussianBlur(0.7)), shadow, highlight)
        plate.save(output / (name + "-plate.webp"), quality=81, method=6)

    sclera = np.array(Image.open(masters / "sclera.png").crop((160, 0, 1184, 512)), dtype=float)
    red, green = sclera[:, :, 0], sclera[:, :, 1]
    print_plate("sclera", 0.22 + (red - green - 6) * 0.055 + (215 - green) * 0.017,
                "#14212c", "#91a4ac")

    choroid = np.array(Image.open(masters / "choroid.png").crop((780, 0, 1804, 512)), dtype=float)
    print_plate("choroid", 0.24 + (choroid[:, :, 0] - 117) * 0.029,
                "#251821", "#b78576")

    # Use the original flat chart, before wrapping it around the retinal mesh.
    retina = np.array(retinal_chart().crop((400, 460, 1340, 1070)), dtype=float)
    print_plate("fundus", 0.22 + (165 - retina[:, :, 0]) * 0.019,
                "#101f26", "#79aba7")


if __name__ == "__main__":
    build_study_plates(Path(__file__).resolve().parents[1])
