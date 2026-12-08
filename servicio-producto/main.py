import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from config.database import Base, actualizar_tablas, engine
from routes.inventario import router as inventario_router
from routes.producto import router as producto_router

# Datos generales que muestran /docs y /openapi.json. FastAPI arma el resto
# de la especificación a partir de las rutas y de los modelos Pydantic
app = FastAPI(
    title="API Servicio Producto",
    version="2.0.0",
    description=(
        "Administra el catálogo de productos guardado en SQLite: nombre, descripción, "
        "precio, stock y foto. Consultar es público; crear, modificar y eliminar "
        "productos queda para el ADMINISTRADOR."
    ),
    # El primer servidor es el gateway: desde ahí se prueban las rutas con HTTPS
    servers=[
        {"url": "https://localhost:3000", "description": "API Gateway (HTTPS)"},
        {"url": "http://localhost:3002", "description": "Servicio directo (solo ejecución local)"},
    ],
    openapi_tags=[
        {"name": "Productos", "description": "Registro, consulta, actualización y eliminación de productos"}
    ],
    redirect_slashes=False,
)

Base.metadata.create_all(bind=engine)
actualizar_tablas()
app.include_router(producto_router, prefix="/api")
# Sin /api: estas rutas solo se usan dentro de la red de Docker, por eso no se documentan
app.include_router(inventario_router, include_in_schema=False)


# Errores de validación sin repetir lo que envió el usuario (una imagen puede pesar cientos de KB)
@app.exception_handler(RequestValidationError)
async def datos_invalidos(request: Request, error: RequestValidationError):
    errores = [
        {"loc": e["loc"], "msg": e["msg"].removeprefix("Value error, "), "type": e["type"]}
        for e in error.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": errores})


@app.get("/", include_in_schema=False)
def inicio():
    return {"message": "Servicio producto ejecutándose correctamente"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=3002)
