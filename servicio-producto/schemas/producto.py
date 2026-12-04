import re
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, model_validator

from utils.imagenes import MAX_CARACTERES, procesar_imagen


# Rechaza etiquetas HTML y caracteres de control
def texto_seguro(valor: str) -> str:
    if re.search(r"[<>\x00-\x1f\x7f]", valor):
        raise ValueError("El texto contiene caracteres no permitidos")
    return valor


Nombre = Annotated[str, Field(min_length=1, max_length=60), AfterValidator(texto_seguro)]
Descripcion = Annotated[str, Field(max_length=150), AfterValidator(texto_seguro)]
Precio = Annotated[float, Field(gt=0, le=1_000_000, allow_inf_nan=False, strict=True)]
Stock = Annotated[int, Field(ge=0, le=1_000_000, strict=True)]
# La imagen se valida y se comprime en el servidor antes de guardarla
Imagen = Annotated[str, Field(max_length=MAX_CARACTERES), AfterValidator(procesar_imagen)]


class ProductoCreate(BaseModel):
    # forbid: no se aceptan campos que no pertenezcan al producto
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    nombre: Nombre
    descripcion: Descripcion = ""
    precio: Precio
    stock: Stock
    imagen: Imagen | None = None


class ProductoUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    nombre: Nombre | None = None
    descripcion: Descripcion | None = None
    precio: Precio | None = None
    stock: Stock | None = None
    # Enviar "imagen": null quita la imagen del producto
    imagen: Imagen | None = None

    @model_validator(mode="after")
    def revisar_campos(self):
        if not self.model_fields_set:
            raise ValueError("Debes enviar al menos un campo para actualizar")
        if any(getattr(self, campo) is None for campo in self.model_fields_set - {"imagen"}):
            raise ValueError("Los campos enviados no pueden ser nulos")
        return self


class ProductoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    codigo: int
    nombre: str
    descripcion: str
    precio: float
    stock: int
    imagen: str | None = None
