#!/usr/bin/env bash
# Medida: límite de solicitudes. Si ya iniciaste sesión, espera un minuto antes de ejecutarla
. "$(dirname "$0")/comun.sh"

echo "> Seis inicios de sesión seguidos con una contraseña incorrecta"
for i in 1 2 3 4 5 6; do
  curl -si "$API/api/auth/login" -H "$JSON" -d "{\"correo\":\"$(correo ADMINISTRADOR)\",\"contrasena\":\"incorrecta\"}" | tr -d '\r' |
    awk -v i="$i" 'NR==1 {codigo=$2} tolower($1)=="retry-after:" {espera=" | Retry-After: " $2 " s"} END {print "Intento " i " -> " codigo espera}'
done
