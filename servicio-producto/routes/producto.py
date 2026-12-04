from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy.orm import Session

from config.database import obtener_db
from config.seguridad import autorizar
from controllers import producto_controller
from schemas.producto import ProductoCreate, ProductoResponse, ProductoUpdate

# dependencies revisa el token; las consultas (GET) son públicas
router = APIRouter(
    prefix="/productos",
    tags=["productos"],
    dependencies=[Depends(autorizar)],
)

Codigo = Annotated[int, Path(gt=0, le=2147483647)]


@router.get("", response_model=list[ProductoResponse])
def listar_productos(db: Session = Depends(obtener_db)):
    return producto_controller.obtener_productos(db)


@router.get("/{codigo}", response_model=ProductoResponse)
def buscar_producto(codigo: Codigo, db: Session = Depends(obtener_db)):
    producto = producto_controller.obtener_producto_por_codigo(db, codigo)
    if not producto:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return producto


@router.post("", response_model=ProductoResponse, status_code=201)
def registrar_producto(producto: ProductoCreate, db: Session = Depends(obtener_db)):
    return producto_controller.crear_producto(db, producto)


@router.patch("/{codigo}", response_model=ProductoResponse)
def actualizar_producto(
    codigo: Codigo, producto: ProductoUpdate, db: Session = Depends(obtener_db)
):
    actualizado = producto_controller.actualizar_producto(db, codigo, producto)
    if not actualizado:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return actualizado


@router.delete("/{codigo}")
def borrar_producto(codigo: Codigo, db: Session = Depends(obtener_db)):
    if not producto_controller.eliminar_producto(db, codigo):
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return {"mensaje": "Producto eliminado correctamente"}
