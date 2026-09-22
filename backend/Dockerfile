FROM php:8.4-cli

# System deps + pgsql driver (local PHP lacks pdo_pgsql, Docker provides it)
RUN apt-get update && apt-get install -y \
    libpq-dev unzip git \
    && docker-php-ext-install pdo pdo_pgsql \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

COPY composer.json composer.lock ./
RUN composer install --no-scripts --no-autoloader

COPY . .
RUN composer dump-autoload --optimize \
    && php artisan key:generate --force --no-interaction || true

EXPOSE 8000

# Clear stale config cache on every boot so container env (pgsql etc.)
# always wins over the mounted .env file, then serve.
CMD ["sh", "-c", "php artisan config:clear && php artisan serve --host=0.0.0.0 --port=8000"]
