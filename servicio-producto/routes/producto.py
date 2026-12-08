from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy.orm import Session

from config.database import obtener_db
from config.seguridad import autorizar
from controllers import producto_controller
from schemas.producto import Error, Mensaje, ProductoCreate, ProductoResponse, ProductoUpdate

# dependencies revisa el token; las consultas (GET) son públicas
router = APIRouter(
    prefix="/productos",
    tags=["Productos"],
    dependencies=[Depends(autorizar)],
)

Codigo = Annotated[int, Path(gt=0, le=2147483647, description="Código del producto", examples=[1])]

# Respuestas de error que se repiten en varias rutas. FastAPI agrega sola la 422
NO_EXISTE = {404: {"model": Error, "description": "No hay un producto con ese código"}}
SOLO_ADMIN = {
    401: {"model": Error, "description": "Falta el token o no es válido"},
    403: {"model": Error, "description": "Solo el ADMINISTRADOR puede hacer esta operación"},
}
MUY_GRANDE = {413: {"description": "El cuerpo pesa más de 2 MB (lo rechaza el gateway)"}}


@router.get(
    "",
    response_model=list[ProductoResponse],
    summary="Listar productos",
    description="Devuelve todos los productos con su foto. Es público: no necesita token.",
    response_description="Lista de productos",
)
def listar_productos(db: Session = Depends(obtener_db)):
    return producto_controller.obtener_productos(db)


@router.get(
    "/{codigo}",
    response_model=ProductoResponse,
    summary="Consultar un producto",
    description="Busca un producto por su código. Es público. Factura usa esta ruta para leer el precio.",
    response_description="Producto encontrado",
    responses=NO_EXISTE,
)
def buscar_producto(codigo: Codigo, db: Session = Depends(obtener_db)):
    producto = producto_controller.obtener_producto_por_codigo(db, codigo)
    if not producto:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return producto


@router.post(
    "",
    response_model=ProductoResponse,
    status_code=201,
    summary="Registrar un producto",
    description=(
        "Crea un producto. Si llega una foto, el servidor revisa que sea PNG, JPEG o WebP real, "
        "la reduce a 800 px y la guarda en WebP. Rol: ADMINISTRADOR."
    ),
    response_description="Producto registrado correctamente",
    responses={**SOLO_ADMIN, **MUY_GRANDE},
)
def registrar_producto(producto: ProductoCreate, db: Session = Depends(obtener_db)):
    return producto_controller.crear_producto(db, producto)


@router.patch(
    "/{codigo}",
    response_model=ProductoResponse,
    summary="Actualizar un producto",
    description=(
        "Cambia solo los campos enviados. Enviar \"imagen\": null quita la foto. Rol: ADMINISTRADOR."
    ),
    response_description="Producto actualizado",
    responses={**SOLO_ADMIN, **NO_EXISTE, **MUY_GRANDE},
)
def actualizar_producto(
    codigo: Codigo, producto: ProductoUpdate, db: Session = Depends(obtener_db)
):
    actualizado = producto_controller.actualizar_producto(db, codigo, producto)
    if not actualizado:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return actualizado


@router.delete(
    "/{codigo}",
    response_model=Mensaje,
    summary="Eliminar un producto",
    description="Borra el producto del catálogo. Rol: ADMINISTRADOR.",
    response_description="Producto eliminado",
    responses={**SOLO_ADMIN, **NO_EXISTE},
)
def borrar_producto(codigo: Codigo, db: Session = Depends(obtener_db)):
    if not producto_controller.eliminar_producto(db, codigo):
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return {"mensaje": "Producto eliminado correctamente"}
