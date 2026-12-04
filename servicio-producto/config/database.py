import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker, declarative_base

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./data/db_producto.db")

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def obtener_db():
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


# create_all no agrega columnas a una tabla que ya existe, así que la imagen se agrega aquí
def actualizar_tablas():
    columnas = {columna["name"] for columna in inspect(engine).get_columns("productos")}
    if "imagen" not in columnas:
        with engine.begin() as conexion:
            conexion.execute(text("ALTER TABLE productos ADD COLUMN imagen TEXT"))
