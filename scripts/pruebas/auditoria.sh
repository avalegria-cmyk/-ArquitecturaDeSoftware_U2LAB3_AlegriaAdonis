#!/usr/bin/env bash
# Medida: registro y auditoría de eventos. Espera un minuto si acabas de probar el login
. "$(dirname "$0")/comun.sh"
registro() { docker compose exec -T api-gateway cat /app/logs/auditoria.log; }
ANTES=$(registro | wc -l)

ADMIN=$(token ADMINISTRADOR)
USUARIO=$(token USUARIO)
exigir "$ADMIN"
exigir "$USUARIO"
PRODUCTO='{"nombre":"Producto auditado","precio":20,"stock":3}'

echo "> Solicitudes enviadas"
probar() { echo "$1 -> $(curl -s -o /dev/null -w '%{http_code}' "${@:2}")"; }
probar "Clientes sin token" "$API/api/clientes"
probar "USUARIO intenta crear un producto" "$API/api/productos" -H "Authorization: Bearer $USUARIO" -H "$JSON" -d "$PRODUCTO"
CODIGO=$(curl -s "$API/api/productos" -H "Authorization: Bearer $ADMIN" -H "$JSON" -d "$PRODUCTO" | sed -n 's/.*"codigo":\([0-9][0-9]*\).*/\1/p')
echo "ADMINISTRADOR crea el producto $CODIGO"
[ -n "$CODIGO" ] && probar "ADMINISTRADOR elimina el producto $CODIGO" -X DELETE "$API/api/productos/$CODIGO" -H "Authorization: Bearer $ADMIN"
# El correo trae un salto de línea para intentar crear un registro falso
probar "Correo con una línea falsa" "$API/api/auth/login" -H "$JSON" -d '{"correo":"x\nevento=LOGIN_EXITOSO","contrasena":"incorrecta"}'
for i in 1 2 3; do
  probar "Contraseña incorrecta $i" "$API/api/auth/login" -H "$JSON" -d "{\"correo\":\"$(correo ADMINISTRADOR)\",\"contrasena\":\"incorrecta\"}"
done

NUEVOS=$(registro | tail -n +$((ANTES + 1)))
echo
echo "> Eventos guardados en /app/logs/auditoria.log"
echo "$NUEVOS"

echo
echo "> ¿El registro contiene contraseñas o tokens?"
CLAVE_ADMIN=$(contrasena ADMINISTRADOR)
CLAVE_USUARIO=$(contrasena USUARIO)
case "$NUEVOS" in
  *"$CLAVE_ADMIN"* | *"$CLAVE_USUARIO"* | *"$ADMIN"* | *"$USUARIO"* | *incorrecta*) echo "Sí, hay que revisarlo" ;;
  *) echo "No" ;;
esac
