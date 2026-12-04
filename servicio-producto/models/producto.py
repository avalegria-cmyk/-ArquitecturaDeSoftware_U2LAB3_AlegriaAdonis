from sqlalchemy import Column, Float, Integer, String, Text

from config.database import Base


class Producto(Base):
    __tablename__ = "productos"
    codigo = Column(Integer, primary_key=True, autoincrement=True)
    nombre = Column(String(60), index=True, nullable=False)
    descripcion = Column(String(150), nullable=False, default="")
    precio = Column(Float, nullable=False)
    stock = Column(Integer, nullable=False)
    # Imagen comprimida en WebP y guardada como texto base64 (data URL)
    imagen = Column(Text, nullable=True)
