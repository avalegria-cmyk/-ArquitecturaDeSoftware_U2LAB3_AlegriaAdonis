import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from config.database import Base, actualizar_tablas, engine
from routes.inventario import router as inventario_router
from routes.producto import router as producto_router

app = FastAPI(
    title="Servicio Producto", version="2.0.0",
    description="Servicio desarrollado en Clases de Arquitectura de Software",
    redirect_slashes=False
)

Base.metadata.create_all(bind=engine)
actualizar_tablas()
app.include_router(producto_router, prefix="/api")
# Sin /api: estas rutas solo se usan dentro de la red de Docker
app.include_router(inventario_router)


# Errores de validación sin repetir lo que envió el usuario (una imagen puede pesar cientos de KB)
@app.exception_handler(RequestValidationError)
async def datos_invalidos(request: Request, error: RequestValidationError):
    errores = [
        {"loc": e["loc"], "msg": e["msg"].removeprefix("Value error, "), "type": e["type"]}
        for e in error.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": errores})


@app.get("/")
def inicio():
    return {"message": "Servicio producto ejecutándose correctamente"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=3002)
