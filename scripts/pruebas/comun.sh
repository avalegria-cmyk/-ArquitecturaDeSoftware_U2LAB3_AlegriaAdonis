# Funciones que comparten las pruebas. Este archivo no se ejecuta solo.
cd "$(dirname "${BASH_SOURCE[0]}")/../.." || exit 1
API=${API:-https://localhost:3000}
WEB=${WEB:-https://localhost:8080}
CA=secrets/tls_ca.pem

# Todas las solicitudes comprueban el certificado con la CA local
curl() { command curl --cacert "$CA" "$@"; }
JSON='Content-Type: application/json'

# Lee la contraseña del archivo que Git no guarda. Nunca se muestra en pantalla
contrasena() { sed -n "s/^$1 .*contraseña: //p" secrets/credenciales_demo.txt; }

# Inicia sesión y devuelve el token. Uso: token admin ADMINISTRADOR
token() {
  printf '{"usuario":"%s","contrasena":"%s"}' "$1" "$(contrasena "$2")" |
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
