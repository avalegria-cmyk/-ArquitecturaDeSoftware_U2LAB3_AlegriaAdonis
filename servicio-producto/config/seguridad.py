import os
from pathlib import Path

import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

load_dotenv()

ROLES = {"ADMINISTRADOR", "CLIENTE", "USUARIO"}

# El servicio solo tiene la clave pública: puede verificar tokens, pero no crearlos
CLAVE_PUBLICA = Path(os.environ["JWT_PUBLIC_KEY_FILE"]).read_text()

bearer = HTTPBearer(auto_error=False)


# Revisa el token y devuelve sus datos (rol, correo, código)
def leer_token(credenciales: HTTPAuthorizationCredentials | None) -> dict:
    if credenciales is None:
        raise HTTPException(status_code=401, detail="Debes iniciar sesión")
    try:
        datos = jwt.decode(
            credenciales.credentials,
            CLAVE_PUBLICA,
            algorithms=["RS256"],
            issuer="api-gateway",
            audience="microservicios",
            options={"require": ["exp", "iss", "aud", "sub"]},
        )
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="El token no es válido o ya expiró")

    rol = datos.get("rol")
    if not isinstance(rol, str) or rol not in ROLES:
        raise HTTPException(status_code=403, detail="Tu rol no está autorizado")
    return datos


# Autenticación y RBAC: este servicio no confía en que el gateway ya validó
def autorizar(
    request: Request,
    credenciales: HTTPAuthorizationCredentials | None = Depends(bearer),
):
    # El catálogo es público: consultar productos no necesita iniciar sesión
    if request.method == "GET":
        return
    datos = leer_token(credenciales)
    # Solo el administrador crea, modifica o elimina productos
    if datos["rol"] != "ADMINISTRADOR":
        raise HTTPException(
            status_code=403, detail="No tienes permiso para realizar esta operación"
        )


# Rutas internas del inventario (las usa el servicio Factura cuando un cliente compra).
# El gateway no las publica, pero igual piden el token de la persona que está comprando
def exigir_sesion(credenciales: HTTPAuthorizationCredentials | None = Depends(bearer)):
    leer_token(credenciales)
