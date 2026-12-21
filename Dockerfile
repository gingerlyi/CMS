# Built by GitHub Actions (.github/workflows/ci-cd.yml), never on the server: npm + vite exhaust its 1.7 GB of RAM.

# 1) PHP dependencies (production only)
FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction
COPY . .
RUN composer dump-autoload --no-dev --optimize --no-scripts

# 2) Front-end (CSS/JS)
FROM node:22-slim AS assets
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# ziggy-js resolves to vendor/tightenco/ziggy, and the CSS also scans Blade views in vendor.
COPY --from=vendor /app/vendor ./vendor
RUN npm run build

# 3) Runtime: PHP-FPM + Nginx on port 8080 (serversideup/php, made for Laravel)
FROM serversideup/php:8.3-fpm-nginx
# The commit this image was built from, shown at /version so the pipeline can tell when the server has switched.
ARG APP_VERSION=dev
ENV PHP_OPCACHE_ENABLE=1 \
    PHP_UPLOAD_MAX_FILE_SIZE=10M \
    PHP_POST_MAX_SIZE=12M \
    # On every start: storage:link, migrate --force, and config/route/view caches
    AUTORUN_ENABLED=true \
    APP_VERSION=${APP_VERSION}
COPY --chown=www-data:www-data . /var/www/html
COPY --from=vendor --chown=www-data:www-data /app/vendor /var/www/html/vendor
COPY --from=assets --chown=www-data:www-data /app/public/build /var/www/html/public/build
