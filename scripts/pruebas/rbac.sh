#!/usr/bin/env bash
# Medida: autorización por roles (RBAC)
. "$(dirname "$0")/comun.sh"
ADMIN=$(token admin ADMINISTRADOR)
USUARIO=$(token usuario USUARIO)
exigir "$ADMIN"
exigir "$USUARIO"
PRODUCTO='{"nombre":"Producto de prueba","precio":20,"stock":3}'

solicitud "USUARIO consulta productos" -o /dev/null "$API/api/productos" -H "Authorization: Bearer $USUARIO"
solicitud "USUARIO intenta crear un producto" "$API/api/productos" -H "Authorization: Bearer $USUARIO" -H "$JSON" -d "$PRODUCTO"
solicitud "USUARIO intenta eliminar una factura" -X DELETE "$API/api/facturas/F001" -H "Authorization: Bearer $USUARIO"

echo "> ADMINISTRADOR crea un producto"
RESPUESTA=$(curl -s -w '\n[HTTP %{http_code}]' "$API/api/productos" -H "Authorization: Bearer $ADMIN" -H "$JSON" -d "$PRODUCTO")
echo "$RESPUESTA"
echo

# Borra solo el producto que creó esta prueba
CODIGO=$(echo "$RESPUESTA" | sed -n 's/.*"codigo":\([0-9][0-9]*\).*/\1/p')
[ -n "$CODIGO" ] && solicitud "ADMINISTRADOR elimina ese producto" -X DELETE "$API/api/productos/$CODIGO" -H "Authorization: Bearer $ADMIN"
