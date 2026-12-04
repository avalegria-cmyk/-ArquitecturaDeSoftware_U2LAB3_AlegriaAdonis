import base64
import binascii
import re
from io import BytesIO

from PIL import Image, ImageOps, UnidentifiedImageError

# La imagen llega como "data URL": data:image/<tipo>;base64,<contenido>
# SVG no se acepta porque puede llevar código JavaScript
PATRON = re.compile(r"data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})")
FORMATOS = {"png": "PNG", "jpeg": "JPEG", "webp": "WEBP"}

MAX_BYTES = 1_000_000  # 1 MB del archivo recibido
MAX_PIXELES = 25_000_000  # evita imágenes enormes que llenan la memoria al abrirlas
LADO_MAXIMO = 800  # px del lado más largo al guardar
CALIDAD = 80  # calidad WebP (0 a 100)

# Largo máximo del texto base64 (cada 3 bytes ocupan 4 caracteres)
MAX_CARACTERES = 30 + (MAX_BYTES * 4) // 3 + 4


def procesar_imagen(valor: str) -> str:
    """Revisa que sea una imagen real y la vuelve a guardar comprimida en WebP."""
    coincide = PATRON.fullmatch(valor)
    if not coincide:
        raise ValueError("La imagen debe ser PNG, JPEG o WebP codificada en base64")
    tipo, contenido = coincide.groups()

    try:
        datos = base64.b64decode(contenido, validate=True)
    except binascii.Error:
        raise ValueError("La imagen no está bien codificada en base64")
    if len(datos) > MAX_BYTES:
        raise ValueError("La imagen pesa más de 1 MB")

    try:
        with Image.open(BytesIO(datos)) as original:
            # El contenido debe coincidir con el tipo declarado (un .txt renombrado no pasa)
            if original.format != FORMATOS[tipo]:
                raise ValueError("El contenido no coincide con el tipo de imagen indicado")
            if original.width * original.height > MAX_PIXELES:
                raise ValueError("La imagen tiene demasiados píxeles")
            original.load()
            # Gira la foto según la cámara y luego se descartan sus metadatos (EXIF, GPS)
            imagen = ImageOps.exif_transpose(original)
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise ValueError("El archivo no es una imagen válida")

    # Mantiene la transparencia solo si la imagen la tiene
    transparente = imagen.mode in ("RGBA", "LA") or "transparency" in imagen.info
    imagen = imagen.convert("RGBA" if transparente else "RGB")
    imagen.thumbnail((LADO_MAXIMO, LADO_MAXIMO), Image.Resampling.LANCZOS)

    salida = BytesIO()
    imagen.save(salida, "WEBP", quality=CALIDAD, method=4)
    return "data:image/webp;base64," + base64.b64encode(salida.getvalue()).decode("ascii")
