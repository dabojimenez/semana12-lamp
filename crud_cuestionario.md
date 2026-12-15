# Plan CRUD Cuestionarios (Backend + DB)

## Decisiones confirmadas
- Nombres en español (DB/API): `cuestionarios`, `preguntas`, `respuestas`
- `fecha_publicacion`: `date` **nullable**
- `descripcion`: **opcional** (nullable)
- Creación anidada: cuestionario + preguntas + respuestas en **una sola petición** (sí)
- Alcance: **CRUD completo** (cuestionarios y preguntas), sin frontend

## Modelo de datos

### Relación
- `Cuestionario` 1 — N `Pregunta` (cascade delete)
- `Pregunta` 1 — N `Respuesta` (cascade delete)

Regla de negocio: cada `Pregunta` tiene **exactamente 4 respuestas** y **solo 1** con `es_correcta = true`.

### Tabla `cuestionarios`
- `id` (bigint PK)
- `titulo` (string, requerido)
- `descripcion` (text, nullable)
- `fecha_publicacion` (date, nullable)
- `timestamps`

### Tabla `preguntas`
- `id` (bigint PK)
- `cuestionario_id` (FK -> cuestionarios.id, cascadeOnDelete)
- `enunciado` (text, requerido)
- `orden` (unsignedSmallInteger, default 0)
- `timestamps`
- índice: `cuestionario_id`

### Tabla `respuestas`
- `id` (bigint PK)
- `pregunta_id` (FK -> preguntas.id, cascadeOnDelete)
- `texto` (string, requerido)
- `es_correcta` (boolean, default false)
- `timestamps`
- índice: `pregunta_id`

> Integridad de "1 sola correcta / 4 respuestas" se garantiza en validación backend + transacción (MariaDB no maneja unique parcial simple para este caso).

## API (REST `/api`)

### Cuestionarios
- `GET /api/cuestionarios` — listar (con conteo de preguntas)
- `POST /api/cuestionarios` — crear (acepta `preguntas[]` anidadas opcionalmente)
- `GET /api/cuestionarios/{cuestionario}` — detalle con preguntas y respuestas
- `PUT/PATCH /api/cuestionarios/{cuestionario}` — actualizar (si envía `preguntas`, reemplaza el set en transacción)
- `DELETE /api/cuestionarios/{cuestionario}` — eliminar (cascade)

### Preguntas (gestión granular)
- `POST /api/cuestionarios/{cuestionario}/preguntas` — agregar pregunta (con 4 respuestas)
- `PUT/PATCH /api/preguntas/{pregunta}` — actualizar pregunta y/o sus respuestas
- `DELETE /api/preguntas/{pregunta}` — eliminar pregunta

## Validación
- Cuestionario: `titulo` required|string|max:255, `descripcion` nullable|string, `fecha_publicacion` nullable|date
- Pregunta: `enunciado` required|string, `orden` nullable|integer|min:0
- Respuestas: `respuestas` required|array|size:4
  - `respuestas.*.texto` required|string|max:255
  - `respuestas.*.es_correcta` required|boolean
  - regla custom: exactamente 1 respuesta con `es_correcta=true`

## Estructura de implementación (Laravel)
- Modelos: `App\Models\Cuestionario`, `Pregunta`, `Respuesta` (`$table` explícito, fillable, casts, relaciones)
- Migraciones: `create_cuestionarios_table`, `create_preguntas_table`, `create_respuestas_table`
- Form Requests: `StoreCuestionarioRequest`, `UpdateCuestionarioRequest`, `StorePreguntaRequest`, `UpdatePreguntaRequest`
- Controladores: `Api/CuestionarioController`, `Api/PreguntaController`
- Resources: `CuestionarioResource`, `PreguntaResource`, `RespuestaResource`
- Rutas: `routes/api.php`
- Escrituras en `DB::transaction`

## Pasos de ejecución
1. Crear modelos/migraciones/requests/controllers/resources.
2. Definir migraciones con FKs e índices.
3. Definir relaciones Eloquent y casts.
4. Implementar validaciones (incluida regla 4 respuestas / 1 correcta).
5. Implementar controladores con transacciones y eager loading.
6. Registrar rutas API.
7. Ejecutar `docker compose exec backend php artisan migrate`.
8. Verificar CRUD con peticiones (crear anidado, listar, ver, actualizar, borrar; validar rechazos 422).

## Criterios de aceptación
- Migraciones OK en MariaDB `sdjt_cuestionarios`.
- Se puede crear cuestionario con preguntas y 4 respuestas por pregunta (payload anidado).
- API rechaza (422) si una pregunta no tiene 4 respuestas.
- API rechaza (422) si una pregunta tiene 0 o más de 1 respuesta correcta.
- `GET /api/cuestionarios/{id}` devuelve cuestionario con preguntas y respuestas.
- Borrar cuestionario elimina en cascada preguntas y respuestas.
- CRUD completo funcional para cuestionarios y preguntas.
