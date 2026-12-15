# Plan LAMP/Entornos - sdjt_cuestionarios

## Objetivo
Crear la base del proyecto (vacía) con Docker Desktop como única dependencia local, usando:
- **Backend:** Laravel (API) en `backend/` (PHP 8.4, Laravel 12 estable)
- **Frontend:** React + TypeScript (Vite) en `frontend/` (Node 20 LTS)
- **Base de datos:** MariaDB 11.4 LTS
- **Dev server backend:** `php artisan serve`

Sin implementar aún lógica de cuestionarios/preguntas (solo esqueleto + conexión DB).

## Decisiones confirmadas
- Laravel en `backend/` (raíz directa)
- React + TypeScript (Vite)
- `php artisan serve`
- Puertos: `8000` (API), `5173` (frontend), `3306` (MariaDB)
- DB/app: `sdjt_cuestionarios` (user `sdjt_user`)

## Estructura
```text
semana12-lamp/
  docker-compose.yml
  .env.example
  plan_lamp_entornos.md
  backend/
    Dockerfile
    .dockerignore
    (proyecto Laravel)
  frontend/
    Dockerfile
    .dockerignore
    (proyecto React + TS)
```

## Servicios Docker
### db (`mariadb:11.4`)
- Env: `MARIADB_DATABASE=sdjt_cuestionarios`, `MARIADB_USER=sdjt_user`, `MARIADB_PASSWORD=sdjt_pass`, `MARIADB_ROOT_PASSWORD=root_pass`
- Puerto `3306:3306`
- Volumen `db_data:/var/lib/mysql`
- Healthcheck: `mariadb-admin ping`

### backend (build `./backend`, base `php:8.4-cli`)
- Extensiones: `pdo_mysql`, `mbstring`, `zip`, `bcmath`, `pcntl`, `intl`; Composer incluido
- Workdir `/var/www/html`, volumen `./backend:/var/www/html`
- Comando: `php artisan serve --host=0.0.0.0 --port=8000`
- Puerto `8000:8000`, depende de `db` healthy
- DB env: `DB_CONNECTION=mariadb`, `DB_HOST=db`, `DB_PORT=3306`, `DB_DATABASE=sdjt_cuestionarios`, `DB_USERNAME=sdjt_user`, `DB_PASSWORD=sdjt_pass`

### frontend (build `./frontend`, base `node:20-alpine`)
- Workdir `/app`, volúmenes `./frontend:/app` y `frontend_node_modules:/app/node_modules`
- Comando: `npm run dev -- --host 0.0.0.0 --port 5173`
- Puerto `5173:5173`
- Env: `VITE_API_URL=http://localhost:8000`

## Pasos de ejecución
1. Crear carpetas `backend/` y `frontend/`.
2. Scaffolding backend (Docker/Composer, sin PHP local):
   - `docker run --rm -v "${PWD}\backend:/app" -w /app composer:latest create-project laravel/laravel .`
3. Scaffolding frontend (Docker/Node, sin Node local):
   - `docker run --rm -v "${PWD}\frontend:/app" -w /app node:20-alpine sh -c "npm create vite@latest . -- --template react-ts && npm install"`
4. Crear `docker-compose.yml`, `.env.example`, `backend/Dockerfile`, `backend/.dockerignore`, `frontend/Dockerfile`, `frontend/.dockerignore`.
5. Ajustar `backend/.env`: `APP_NAME=sdjt_cuestionarios`, `APP_URL=http://localhost:8000`, variables `DB_*` al servicio `db`.
6. Configurar CORS en Laravel para permitir `http://localhost:5173`.
7. Dejar `VITE_API_URL=http://localhost:8000` en frontend (env/ejemplo).
8. Levantar: `docker compose up -d --build`.
9. Inicializar Laravel: `docker compose exec backend php artisan key:generate` y `docker compose exec backend php artisan migrate`.

## Verificación
- `docker compose up -d --build` levanta `db`, `backend`, `frontend` sin errores.
- `http://localhost:8000` responde Laravel por defecto.
- `http://localhost:5173` responde la app React + TS de Vite.
- `docker compose exec backend php artisan migrate` conecta y migra contra MariaDB `sdjt_cuestionarios`.

## Fuera de alcance (fase posterior)
- Modelos/migraciones de cuestionarios y preguntas
- Endpoints CRUD de la API
- UI de cuestionarios en React
- Autenticación
