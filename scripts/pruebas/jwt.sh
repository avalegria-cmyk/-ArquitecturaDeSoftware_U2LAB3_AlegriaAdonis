#!/usr/bin/env bash
# Medida: autenticación con JWT
. "$(dirname "$0")/comun.sh"
TOKEN=$(token ADMINISTRADOR)
exigir "$TOKEN"

solicitud "Clientes sin token" "$API/api/clientes"
solicitud "Clientes con un token falso" "$API/api/clientes" -H "Authorization: Bearer token.falso.123"
solicitud "Perfil con un token válido" "$API/api/auth/perfil" -H "Authorization: Bearer $TOKEN"

echo "> Encabezado y contenido del token (sin la firma)"
printf '%s' "$TOKEN" | python3 -c '
import sys, json, base64
for parte in sys.stdin.read().split(".")[:2]:
    print(json.dumps(json.loads(base64.urlsafe_b64decode(parte + "=" * (-len(parte) % 4)))))'

echo
echo "> Solicitudes internas sin token (no pasan por el gateway). Producto responde 200 porque el catálogo es público"
docker compose exec -T servicio-producto python - <<'PY'
import urllib.request, urllib.error
for url in ("http://servicio-cliente:3001/api/clientes",
            "http://servicio-producto:3002/api/productos",
            "http://servicio-factura:3003/api/facturas"):
    try:
        print(url, urllib.request.urlopen(url).status)
    except urllib.error.HTTPError as error:
        print(url, "->", error.code)
PY
