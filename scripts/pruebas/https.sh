#!/usr/bin/env bash
# Medida: cifrado con HTTPS/TLS
. "$(dirname "$0")/comun.sh"

echo "> Certificado del gateway"
openssl s_client -connect localhost:3000 -servername localhost </dev/null 2>/dev/null |
  openssl x509 -noout -subject -issuer -dates
openssl x509 -in secrets/tls_cert.pem -noout -text | grep -A1 'Subject Alternative Name' | tail -1 | sed 's/^ *//'

echo
echo "> Conexiones que comprueban el certificado con la CA local"
for url in "$API/" "$WEB/"; do
  echo "$url -> $(curl -s -o /dev/null -w 'HTTP %{http_code}, verificación=%{ssl_verify_result} (0 = válido)' "$url")"
done

echo
echo "> Versión de TLS"
for puerto in 3000 8080; do
  version=$(openssl s_client -connect "localhost:$puerto" -servername localhost </dev/null 2>/dev/null |
    sed -n 's/^ *Protocol *: *//p' | head -1)
  echo "localhost:$puerto -> $version"
done

echo
echo "> Respuesta del servidor a TLS 1.1 (versión antigua)"
for url in "$API/" "$WEB/"; do
  echo "$url -> $(curl -sv -o /dev/null --tlsv1.1 --tls-max 1.1 "$url" 2>&1 | grep -o 'alert protocol version' | head -1)"
done

echo
echo "> Conexión sin confiar en la CA local"
command curl -sS -o /dev/null "$API/" 2>&1 | head -1

echo
echo "> Solicitudes sin cifrar (http://)"
echo "gateway  -> $(command curl -sS -o /dev/null -w 'HTTP %{http_code}' http://localhost:3000/ 2>&1 | tr '\n' ' ')"
echo "frontend -> $(command curl -s -o /dev/null -w 'HTTP %{http_code}, redirige a %{redirect_url}' http://localhost:8080/)"
