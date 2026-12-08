# Imagen del frontend: Nginx sirve el sitio estático y balancea la API.
# Contexto de construcción: raíz del repositorio (ver docker-compose.yml).
FROM nginx:1.28-alpine

RUN rm -f /etc/nginx/conf.d/default.conf
COPY infra/nginx/default.conf infra/nginx/upstream.conf /etc/nginx/conf.d/
COPY infra/nginx/snippets/ /etc/nginx/snippets/
COPY frontend/ /usr/share/nginx/html/

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1/healthz || exit 1
