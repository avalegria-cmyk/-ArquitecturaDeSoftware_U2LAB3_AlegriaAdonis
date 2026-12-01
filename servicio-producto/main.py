import uvicorn
from fastapi import FastAPI

from config.database import Base, engine
from routes.producto import router as producto_router

app = FastAPI(
    title="Servicio Producto", version="2.0.0",
    description="Servicio desarrollado en Clases de Arquitectura de Software",
    redirect_slashes=False
)

Base.metadata.create_all(bind=engine)
app.include_router(producto_router, prefix="/api")


@app.get("/")
def inicio():
    return {"message": "Servicio producto ejecutándose correctamente"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=3002)
