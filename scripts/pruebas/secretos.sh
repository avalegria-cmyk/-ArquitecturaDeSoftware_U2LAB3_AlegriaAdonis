#!/usr/bin/env bash
# Medida: gestión de secretos. Solo muestra nombres y permisos, nunca los valores
. "$(dirname "$0")/comun.sh"

echo "> Archivos con secretos guardados en Git"
git ls-files | grep -E '(^|/)\.env$|^secrets/|\.pem$|\.key$' || echo "Ninguno"

echo
echo "> Reglas de .gitignore"
grep -nE '^(\.env|secrets/)' .gitignore

echo
echo "> Contraseña de la práctica en clase (123456) escrita en el código"
git grep -nE "[\"':= ]123456([\"' ]|$)" -- '*.yml' '*.ts' '*.java' '*.py' '*.properties' || echo "No aparece"

echo
echo "> Permisos en el equipo"
ls -ld .env secrets secrets/credenciales_demo.txt | awk '{print $1, $NF}'

echo
for servicio in servicio-cliente servicio-producto servicio-factura api-gateway; do
  echo "> Secretos montados en $servicio: $(docker compose exec -T "$servicio" ls /run/secrets | tr '\n' ' ')"
done

echo
echo "> Archivos .env dentro de la imagen de Cliente"
docker compose exec -T servicio-cliente sh -c 'ls -a /app | grep "^\.env$" || echo "Ninguno"'
