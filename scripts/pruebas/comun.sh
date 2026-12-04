# Funciones que comparten las pruebas. Este archivo no se ejecuta solo.
cd "$(dirname "${BASH_SOURCE[0]}")/../.." || exit 1
API=${API:-https://localhost:3000}
WEB=${WEB:-https://localhost:8080}
CA=secrets/tls_ca.pem

# Todas las solicitudes comprueban el certificado con la CA local
curl() { command curl --cacert "$CA" "$@"; }
JSON='Content-Type: application/json'

# Lee el correo y la contraseña de la primera cuenta con ese rol en el archivo que Git no guarda.
# La contraseña nunca se muestra en pantalla
correo() { sed -n "s/^$1 .*correo: \([^ |]*\).*/\1/p" secrets/credenciales_demo.txt | head -n 1; }
contrasena() { sed -n "s/^$1 .*contraseña: //p" secrets/credenciales_demo.txt | head -n 1; }

# Inicia sesión y devuelve el token. Uso: token ADMINISTRADOR (o USUARIO, o CLIENTE)
token() {
  printf '{"correo":"%s","contrasena":"%s"}' "$(correo "$1")" "$(contrasena "$1")" |
    curl -s "$API/api/auth/login" -H "$JSON" -d @- |
    python3 -c 'import sys, json; print(json.load(sys.stdin).get("token", ""))' 2>/dev/null
}

# Muestra un título, la respuesta y el código HTTP. Uso: solicitud "título" opciones de curl
solicitud() {
  echo "> $1"
  shift
  curl -s -w '\n[HTTP %{http_code}]\n\n' "$@"
}

# Detiene la prueba si no se pudo iniciar sesión
exigir() {
  [ -n "$1" ] && return
  echo "No se pudo iniciar sesión. Si hiciste varios intentos, espera un minuto."
  exit 1
}
