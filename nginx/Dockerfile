FROM nginxinc/nginx-unprivileged:1.29-alpine

USER root
RUN apk add --no-cache openssl \
    && mkdir -p /etc/nginx/certs \
    && chown -R nginx:nginx /etc/nginx/certs
USER nginx

COPY --chown=nginx:nginx --chmod=0755 entrypoint.sh /entrypoint.sh
COPY --chown=nginx:nginx nginx.conf /etc/nginx/conf.d/default.conf

ENTRYPOINT ["/bin/sh", "/entrypoint.sh"]