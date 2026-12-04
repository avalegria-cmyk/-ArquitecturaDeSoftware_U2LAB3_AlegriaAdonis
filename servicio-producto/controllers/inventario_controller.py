from sqlalchemy import update
from sqlalchemy.orm import Session

from models.producto import Producto
from schemas.inventario import Movimiento


class ProductoNoEncontrado(Exception):
    pass


class StockInsuficiente(Exception):
    def __init__(self, producto: Producto):
        super().__init__(f"No hay stock suficiente de {producto.nombre}: quedan {producto.stock}")


# Descuenta todo el carrito o nada: si un producto no alcanza, se deshacen los cambios
def descontar_stock(db: Session, productos: list[Movimiento]):
    vendidos = []
    try:
        for item in productos:
            # La condición "stock >= cantidad" va dentro del mismo UPDATE:
            # así dos compras al mismo tiempo no pueden dejar el stock en negativo
            resultado = db.execute(
                update(Producto)
                .where(Producto.codigo == item.codigo, Producto.stock >= item.cantidad)
                .values(stock=Producto.stock - item.cantidad)
            )
            producto = db.get(Producto, item.codigo)
            if producto is None:
                raise ProductoNoEncontrado()
            if resultado.rowcount == 0:
                raise StockInsuficiente(producto)
            vendidos.append(
                {"codigo": producto.codigo, "nombre": producto.nombre,
                 "precio": producto.precio, "stock": producto.stock}
            )
        db.commit()
    except Exception:
        db.rollback()
        raise
    return vendidos


# Compensación: si la factura no se pudo guardar, el servicio Factura devuelve el stock
def reponer_stock(db: Session, productos: list[Movimiento]):
    for item in productos:
        db.execute(
            update(Producto)
            .where(Producto.codigo == item.codigo)
            .values(stock=Producto.stock + item.cantidad)
        )
    db.commit()
