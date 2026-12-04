import base64
from io import BytesIO

import pytest
from PIL import Image
from pydantic import ValidationError

from schemas.producto import ProductoCreate, ProductoUpdate
from utils.imagenes import LADO_MAXIMO, procesar_imagen


# Crea una imagen de prueba en memoria y la devuelve como data URL
def data_url(formato="PNG", ancho=40, alto=30, color=(80, 140, 170), tipo=None, exif=None):
    salida = BytesIO()
    opciones = {"exif": exif} if exif else {}
    modo = "RGBA" if len(color) == 4 else "RGB"
    Image.new(modo, (ancho, alto), color).save(salida, formato, **opciones)
    tipo = tipo or formato.lower()
    return f"data:image/{tipo};base64," + base64.b64encode(salida.getvalue()).decode()


def abrir(resultado):
    contenido = resultado.split(",", 1)[1]
    return Image.open(BytesIO(base64.b64decode(contenido)))


@pytest.mark.parametrize("formato", ["PNG", "JPEG", "WEBP"])
def test_guarda_cualquier_formato_como_webp(formato):
    resultado = procesar_imagen(data_url(formato))
    assert resultado.startswith("data:image/webp;base64,")
    assert abrir(resultado).format == "WEBP"


def test_reduce_las_imagenes_grandes():
    imagen = abrir(procesar_imagen(data_url("JPEG", 2400, 1200)))
    assert imagen.size == (LADO_MAXIMO, LADO_MAXIMO // 2)


def test_mantiene_la_transparencia():
    imagen = abrir(procesar_imagen(data_url("PNG", color=(80, 140, 170, 120))))
    assert imagen.mode == "RGBA"


def test_borra_los_metadatos_exif():
    exif = Image.Exif()
    exif[0x010F] = "Camara de prueba"  # marca de la cámara
    imagen = abrir(procesar_imagen(data_url("JPEG", exif=exif.tobytes())))
    assert not imagen.getexif()


@pytest.mark.parametrize(
    "valor",
    [
        "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",  # SVG puede llevar JavaScript
        "data:image/png;base64,no es base64!",
        "https://ejemplo.com/foto.png",  # solo se aceptan imágenes incrustadas
        "data:image/png;base64," + base64.b64encode(b"hola, no soy una imagen").decode(),
    ],
)
def test_rechaza_lo_que_no_es_una_imagen_permitida(valor):
    with pytest.raises(ValueError):
        procesar_imagen(valor)


def test_rechaza_si_el_tipo_no_coincide():
    with pytest.raises(ValueError, match="no coincide"):
        procesar_imagen(data_url("JPEG", tipo="png"))


def test_rechaza_archivos_de_mas_de_1_mb():
    falso = "data:image/png;base64," + base64.b64encode(b"\x00" * 1_000_001).decode()
    with pytest.raises(ValueError, match="1 MB"):
        procesar_imagen(falso)


def test_el_producto_puede_crearse_sin_imagen():
    assert ProductoCreate(nombre="Mouse", precio=10.5, stock=3).imagen is None


def test_null_quita_la_imagen_pero_no_otros_campos():
    assert ProductoUpdate(imagen=None).imagen is None
    with pytest.raises(ValidationError):
        ProductoUpdate(nombre=None)
