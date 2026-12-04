from pydantic import BaseModel, ConfigDict, Field, model_validator


# Un producto del carrito y cuántas unidades se mueven
class Movimiento(BaseModel):
    model_config = ConfigDict(extra="forbid")
    codigo: int = Field(gt=0, le=2_147_483_647, strict=True)
    cantidad: int = Field(gt=0, le=10_000, strict=True)


class MovimientoStock(BaseModel):
    model_config = ConfigDict(extra="forbid")
    productos: list[Movimiento] = Field(min_length=1, max_length=50)

    @model_validator(mode="after")
    def sin_repetidos(self):
        codigos = [p.codigo for p in self.productos]
        if len(set(codigos)) != len(codigos):
            raise ValueError("Un producto aparece dos veces")
        return self


# Lo que necesita la factura de cada producto vendido (sin la imagen)
class ProductoVendido(BaseModel):
    codigo: int
    nombre: str
    precio: float
    stock: int
