from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from config.database import obtener_db
from config.seguridad import exigir_sesion
from controllers import inventario_controller
from controllers.inventario_controller import ProductoNoEncontrado, StockInsuficiente
from schemas.inventario import MovimientoStock, ProductoVendido

# Rutas internas: no empiezan con /api/productos, así que el gateway no las publica.
# Solo el servicio Factura llega a ellas por la red privada de Docker
router = APIRouter(
    prefix="/interno/stock",
    tags=["interno"],
    dependencies=[Depends(exigir_sesion)],
)


@router.post("/descontar", response_model=list[ProductoVendido])
def descontar(datos: MovimientoStock, db: Session = Depends(obtener_db)):
    try:
        return inventario_controller.descontar_stock(db, datos.productos)
    except ProductoNoEncontrado:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    except StockInsuficiente as error:
        raise HTTPException(status_code=409, detail=str(error))


@router.post("/reponer")
def reponer(datos: MovimientoStock, db: Session = Depends(obtener_db)):
    inventario_controller.reponer_stock(db, datos.productos)
    return {"mensaje": "Stock repuesto"}
