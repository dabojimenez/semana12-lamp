# PLAN.md — Plan de Desarrollo por Etapas Aprobado

## Etapa 1: Esqueleto del Proyecto y Contenerización 
- Archivos: `compose.yaml`, `Dockerfile`, `.env.example`, `preparar.ps1`. 
- Comprobación: `docker compose ps` muestra contenedores activos y `http://localhost:8080` responde HTTP 200.

## Etapa 2: Backend, Migraciones y API REST
- Archivos: Migraciones `create_preguntas_table`, `create_envios_table`, `create_respuestas_table`, Modelos Eloquent (`Pregunta`, `Envio`, `Respuesta`), `PreguntaController`, `EnvioController`, Seeders.
- Comprobación: `php artisan migrate --seed` exitoso y `php artisan route:list` registra `/api/preguntas` y `/api/envios`.

## Etapa 3: Vistas y Frontend React 
- Archivos: `resources/js/app.tsx`, `resources/js/Pages/AdminPanel.tsx`, `resources/js/Pages/EncuestaPublica.tsx`, `resources/css/estilos.css`.
- Comprobación: Creación exitosa de pregunta en `/admin` y envío completo visible en base de datos desde `/encuesta`.

## Etapa 4: Pruebas Automáticas y Calidad TDD
- Archivos: `tests/Feature/EnvioEncuestaTest.php`.
- Comprobación: `php artisan test` ejecuta 100% de pruebas en verde.