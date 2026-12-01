import os
from pathlib import Path

import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

load_dotenv()

ROLES = {"ADMINISTRADOR", "USUARIO"}

# El servicio solo tiene la clave pública: puede verificar tokens, pero no crearlos
CLAVE_PUBLICA = Path(os.environ["JWT_PUBLIC_KEY_FILE"]).read_text()

bearer = HTTPBearer(auto_error=False)


# Autenticación y RBAC: este servicio no confía en que el gateway ya validó
def autorizar(
    request: Request,
    credenciales: HTTPAuthorizationCredentials | None = Depends(bearer),
):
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
    # USUARIO solo puede consultar productos
    if request.method != "GET" and rol != "ADMINISTRADOR":
        raise HTTPException(
            status_code=403, detail="No tienes permiso para realizar esta operación"
        )
