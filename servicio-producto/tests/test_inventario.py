import pytest
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from config.database import Base
from controllers.inventario_controller import (
    ProductoNoEncontrado,
    StockInsuficiente,
    descontar_stock,
    reponer_stock,
)
from models.producto import Producto
from schemas.inventario import Movimiento, MovimientoStock


# Base de datos en memoria con dos productos para cada prueba
@pytest.fixture
def db():
    motor = create_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    Base.metadata.create_all(motor)
    sesion = sessionmaker(bind=motor)()
    sesion.add_all([
        Producto(codigo=1, nombre="Mouse", precio=12.5, stock=5),
        Producto(codigo=2, nombre="Teclado", precio=30.0, stock=1),
    ])
    sesion.commit()
    yield sesion
    sesion.close()


def stock(db, codigo):
    db.expire_all()
    return db.get(Producto, codigo).stock


def mover(*pares):
    return [Movimiento(codigo=c, cantidad=n) for c, n in pares]


def test_descuenta_y_devuelve_el_precio_actual(db):
    vendidos = descontar_stock(db, mover((1, 2), (2, 1)))
    assert vendidos == [
        {"codigo": 1, "nombre": "Mouse", "precio": 12.5, "stock": 3},
        {"codigo": 2, "nombre": "Teclado", "precio": 30.0, "stock": 0},
    ]
    assert stock(db, 1) == 3 and stock(db, 2) == 0


def test_si_un_producto_no_alcanza_no_se_descuenta_nada(db):
    with pytest.raises(StockInsuficiente, match="Teclado: quedan 1"):
        descontar_stock(db, mover((1, 2), (2, 3)))
    assert stock(db, 1) == 5 and stock(db, 2) == 1


def test_producto_inexistente(db):
    with pytest.raises(ProductoNoEncontrado):
        descontar_stock(db, mover((1, 1), (99, 1)))
    assert stock(db, 1) == 5


def test_reponer_devuelve_las_unidades(db):
    descontar_stock(db, mover((1, 4)))
    reponer_stock(db, mover((1, 4)))
    assert stock(db, 1) == 5


@pytest.mark.parametrize(
    "productos",
    [
        [],  # carrito vacío
        [{"codigo": 1, "cantidad": 0}],
        [{"codigo": 1, "cantidad": -2}],
        [{"codigo": 1, "cantidad": 1}, {"codigo": 1, "cantidad": 2}],  # repetido
        [{"codigo": 1, "cantidad": "2"}],  # texto en lugar de número
    ],
)
def test_rechaza_movimientos_invalidos(productos):
    with pytest.raises(ValidationError):
        MovimientoStock(productos=productos)
