#!/usr/bin/env bash
# Medida: autorización por roles (RBAC). Roles de la tabla rol: 1 ADMINISTRADOR, 2 CLIENTE, 3 USUARIO
. "$(dirname "$0")/comun.sh"
ADMIN=$(token ADMINISTRADOR)
USUARIO=$(token USUARIO)
CLIENTE=$(token CLIENTE)
exigir "$ADMIN"
exigir "$USUARIO"
exigir "$CLIENTE"
PRODUCTO='{"nombre":"Producto de prueba","precio":20,"stock":3}'

solicitud "Catálogo sin iniciar sesión (público)" -o /dev/null "$API/api/productos"
solicitud "USUARIO consulta productos" -o /dev/null "$API/api/productos" -H "Authorization: Bearer $USUARIO"
solicitud "USUARIO intenta crear un producto" "$API/api/productos" -H "Authorization: Bearer $USUARIO" -H "$JSON" -d "$PRODUCTO"
solicitud "USUARIO intenta eliminar una factura" -X DELETE "$API/api/facturas/F001" -H "Authorization: Bearer $USUARIO"
solicitud "CLIENTE intenta ver las demás cuentas" "$API/api/clientes" -H "Authorization: Bearer $CLIENTE"
solicitud "CLIENTE intenta registrar una factura" "$API/api/facturas" -H "Authorization: Bearer $CLIENTE" -H "$JSON" -d '{}'
solicitud "ADMINISTRADOR intenta comprar desde el carrito (solo CLIENTE)" "$API/api/facturas/compras" -H "Authorization: Bearer $ADMIN" -H "$JSON" -d '{"productos":[{"cod_producto":1,"cantidad":1}]}'

# Muestra solo el código de cada factura y a qué cliente pertenece
resumen() { python3 -c 'import sys, json; print([(f["codigo"], f["cod_cliente"]) for f in json.load(sys.stdin)])'; }
echo "> CLIENTE consulta sus facturas (código, cod_cliente)"
curl -s "$API/api/facturas" -H "Authorization: Bearer $CLIENTE" | resumen
echo "> ADMINISTRADOR consulta todas las facturas (código, cod_cliente)"
curl -s "$API/api/facturas" -H "Authorization: Bearer $ADMIN" | resumen
echo

echo "> ADMINISTRADOR crea un producto"
RESPUESTA=$(curl -s -w '\n[HTTP %{http_code}]' "$API/api/productos" -H "Authorization: Bearer $ADMIN" -H "$JSON" -d "$PRODUCTO")
echo "$RESPUESTA"
echo

# Borra solo el producto que creó esta prueba
CODIGO=$(echo "$RESPUESTA" | sed -n 's/.*"codigo":\([0-9][0-9]*\).*/\1/p')
[ -n "$CODIGO" ] && solicitud "ADMINISTRADOR elimina ese producto" -X DELETE "$API/api/productos/$CODIGO" -H "Authorization: Bearer $ADMIN"
