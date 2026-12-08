#!/usr/bin/env bash
# Práctica 4: documentación OpenAPI/Swagger publicada por el gateway y enrutamiento hacia los servicios
. "$(dirname "$0")/comun.sh"

# Resume una especificación OpenAPI: versión, título, operaciones y modelos
resumen() {
  python3 -c '
import sys, json
spec = json.load(sys.stdin)
info = spec["info"]
servidor = spec.get("servers", [{}])[0].get("url")
modelos = sorted(spec.get("components", {}).get("schemas", {}))
ops = [m.upper() + " " + ruta for ruta, v in spec["paths"].items() for m in v if m in ("get", "post", "put", "patch", "delete")]
internas = [r for r in spec["paths"] if r.startswith("/interno")]
print("  OpenAPI", spec["openapi"], "|", info["title"], info["version"], "| servidor para probar:", servidor)
print("  " + str(len(ops)) + " operaciones:")
for op in ops:
    print("    " + op)
print("  modelos:", ", ".join(modelos))
print("  rutas internas visibles:", len(internas))'
}

echo "> Swagger UI del gateway"
curl -s -L -o /dev/null -w '  %{url_effective} [HTTP %{http_code}] %{content_type}\n' "$API/swagger-ui.html"
echo "> Menú de Swagger UI"
curl -s "$API/v3/api-docs/swagger-config" |
  python3 -c 'import sys, json; [print("  " + u["name"].ljust(18), u["url"]) for u in json.load(sys.stdin)["urls"]]'
echo

for ruta in /v3/api-docs /docs/cliente/json /docs/producto/openapi.json /docs/factura/openapi.json; do
  echo "> GET $ruta"
  curl -s "$API$ruta" | resumen
done
echo

# La documentación es pública, pero la API sigue protegida
echo "> GET /api/clientes sin token"
curl -s -o /dev/null -w '  [HTTP %{http_code}]\n' "$API/api/clientes"
ADMIN=$(token ADMINISTRADOR)
exigir "$ADMIN"
for ruta in clientes productos facturas; do
  echo "> GET /api/$ruta con token de ADMINISTRADOR"
  curl -s -w '\n%{http_code}' "$API/api/$ruta" -H "Authorization: Bearer $ADMIN" |
    python3 -c 'import sys, json; *cuerpo, estado = sys.stdin.read().split(chr(10)); print("  [HTTP " + estado + "]", len(json.loads("".join(cuerpo))), "registros")'
done
