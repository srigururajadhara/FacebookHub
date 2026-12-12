"""QR code generation."""

import io
import logging
from typing import Literal

import qrcode
import qrcode.constants
from qrcode.image.svg import SvgPathImage

logger = logging.getLogger(__name__)

QRFormat = Literal["png", "svg"]


def generate_qr(data: str, fmt: QRFormat = "png") -> bytes:
    """Render `data` as a QR code and return PNG or SVG bytes."""
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=10, border=4)
    qr.add_data(data)
    qr.make(fit=True)
    buf = io.BytesIO()
    if fmt == "svg":
        qr.make_image(image_factory=SvgPathImage).save(buf)
    else:
        qr.make_image(fill_color="black", back_color="white").save(buf, format="PNG")
    return buf.getvalue()
