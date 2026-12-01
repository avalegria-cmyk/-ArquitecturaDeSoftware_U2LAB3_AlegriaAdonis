from sqlalchemy.orm import Session
from models.producto import Producto
from schemas.producto import ProductoCreate, ProductoUpdate


def obtener_productos(db: Session):
    return db.query(Producto).order_by(Producto.codigo).all()


def obtener_producto_por_codigo(db: Session, codigo: int):
    return db.query(Producto).filter(Producto.codigo == codigo).first()


def crear_producto(db: Session, producto: ProductoCreate):
    db_producto = Producto(**producto.model_dump())
    db.add(db_producto)
    db.commit()
    db.refresh(db_producto)
    return db_producto


def actualizar_producto(db: Session, codigo: int, producto: ProductoUpdate):
    db_producto = obtener_producto_por_codigo(db, codigo)
    if db_producto:
        # exclude_unset: solo cambia los campos enviados
        for key, value in producto.model_dump(exclude_unset=True).items():
            setattr(db_producto, key, value)
        db.commit()
        db.refresh(db_producto)
    return db_producto


def eliminar_producto(db: Session, codigo: int):
    producto = obtener_producto_por_codigo(db, codigo)
    if not producto:
        return None
    db.delete(producto)
    db.commit()
    return producto
