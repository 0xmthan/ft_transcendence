#!/bin/sh
set -e

CERT_DIR="/etc/nginx/certs"
DOMAIN="${DOMAIN:-localhost}"
KEY_FILE="$CERT_DIR/key.pem"
CRT_FILE="$CERT_DIR/cert.pem"

mkdir -p "$CERT_DIR"

if [ ! -f "$CRT_FILE" ] || [ ! -f "$KEY_FILE" ]; then
  rm -f "$CRT_FILE" "$KEY_FILE"
  openssl req -x509 -nodes -days 365 \
    -newkey rsa:2048 \
    -keyout "$KEY_FILE" \
    -out "$CRT_FILE" \
    -subj "/CN=$DOMAIN" \
    -addext "subjectAltName=DNS:$DOMAIN"

  chmod 600 "$KEY_FILE"
  chmod 644 "$CRT_FILE"
fi

HTTPS_PORT="${HTTPS_PORT:-443}"
sed -i "s|\${HTTPS_PORT}|${HTTPS_PORT}|g" /etc/nginx/conf.d/default.conf

exec nginx -g "daemon off;"