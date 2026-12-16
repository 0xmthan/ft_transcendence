FROM nginxinc/nginx-unprivileged:1.29-alpine

USER root
RUN apk add --no-cache openssl \
    && mkdir -p /etc/nginx/certs \
    && chown -R nginx:nginx /etc/nginx/certs

COPY --chown=nginx:nginx entrypoint.sh /entrypoint.sh
COPY --chown=nginx:nginx nginx.conf /etc/nginx/conf.d/default.conf
RUN chmod 0755 /entrypoint.sh

USER nginx

ENTRYPOINT ["/bin/sh", "/entrypoint.sh"]
