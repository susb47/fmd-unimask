import base64
import io
import os
from pathlib import Path

import webview
from PIL import Image, ImageOps

EXTENSIONS = {".jpg", ".jpeg", ".png", ".tif", ".tiff", ".bmp", ".webp"}


def data_url(path, max_side=None):
    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source).convert("RGB")
    if max_side:
        image.thumbnail((max_side, max_side))
    kind = "JPEG" if max_side or path.suffix.lower() in {".jpg", ".jpeg"} else "PNG"
    buffer = io.BytesIO()
    image.save(buffer, kind, quality=95)
    encoded = base64.b64encode(buffer.getvalue()).decode()
    return f"data:image/{kind.lower()};base64,{encoded}"


class Api:
    def __init__(self):
        self._files = []

    def open_folder(self):
        chosen = webview.windows[0].create_file_dialog(webview.FOLDER_DIALOG)
        return self._load(chosen[0]) if chosen else None

    def _load(self, folder):
        root = Path(folder)
        found = (Path(base) / name for base, _, names in os.walk(root) for name in names)
        self._files = sorted((p for p in found if p.suffix.lower() in EXTENSIONS),
                             key=lambda p: p.relative_to(root).as_posix().lower())
        return [p.relative_to(root).as_posix() for p in self._files]

    def thumbnail(self, index):
        return self._safe(index, 96)

    def image(self, index):
        return self._safe(index)

    def _safe(self, index, max_side=None):
        try:
            return data_url(self._files[index], max_side)
        except (OSError, IndexError):
            return None


if __name__ == "__main__":
    webview.create_window("FMD Mask Studio", "web/dist/index.html", js_api=Api(),
                          width=1366, height=768, min_size=(1100, 650), maximized=True)
    webview.start()
