# Especificación del Modelo Entidad-Relación (ER)

El presente documento constituye la especificación técnica formal del Modelo Entidad-Relación (ER) para la base de datos relacional desarrollada en el marco del curso de Metodologías de Desarrollo de Software de la Universidad Internacional SEK (UISEK). La arquitectura de datos está diseñada sobre el motor **MariaDB 11.4** en un entorno contenerizado con Docker Compose, actuando como capa de persistencia para el backend en **Laravel 12** e interactuando con el cliente en **React + TypeScript**.

Esta especificación cubre en detalle el modelo de datos del sistema de **Encuesta Configurable con IA** (Semanas 11 y 12), así como la arquitectura extendida del **Sistema de Gestión Académica (SGA-UISEK)**, garantizando la integridad referencial, el rendimiento de consultas y la inmutabilidad del historial de respuestas mediante transacciones de base de datos.

---

## 1. Visión General del Modelo de Datos

La persistencia del sistema responde a principios de diseño relacional normalizado (Tercera Forma Normal - 3FN), con patrones específicos para la auditoría e inmutabilidad de datos históricos.

### 1.1 Principios de Diseño
* **Inmutabilidad del Historial de Respuestas**: En sistemas de encuestas configurables, la modificación o eliminación de una pregunta en el panel de administración (`/admin`) no debe alterar los registros históricos previamente enviados por los usuarios en la encuesta pública (`/encuesta`). Para lograrlo, la entidad `respuestas` implementa una captura instantánea (*snapshot*) del `texto_pregunta` al momento del envío, desacoplando la consulta analítica del estado futuro de la entidad `preguntas`.
* **Desactivación Lógica vs. Borrado Físico**: Las preguntas no se eliminan físicamente de la base de datos cuando dejan de estar vigentes; en su lugar, la columna booleana `activa` controla su visibilidad en el frontend. Esto preserva la integridad referencial de las claves foráneas hacia las respuestas pasadas.
* **Consistencia Transaccional (ACID)**: El proceso de registro de una encuesta completa involucra la inserción simultánea en las tablas `envios` y `respuestas`. Dichas operaciones se ejecutan dentro de una transacción explícita de base de datos (`BEGIN TRANSACTION` / `COMMIT`), asegurando que si la inserción de alguna respuesta falla, se aplique un `ROLLBACK` completo para evitar envíos huérfanos o parciales.

---

## 2. Diagramas Entidad-Relación (Mermaid)

### 2.1 Modelo ER: Encuesta Configurable con IA (Semanas 11 y 12)

El siguiente diagrama representa las entidades centrales, atributos clave y cardinalidades para el módulo de encuestas y administración de usuarios:

```mermaid
erDiagram
    USERS ||--o{ PREGUNTAS : "gestiona / configura"
    ENVIOS ||--|{ RESPUESTAS : "contiene"
    PREGUNTAS ||--o{ RESPUESTAS : "origina"

    USERS {
        bigint id PK
        string name
        string email UK
        string password
        datetime created_at
        datetime updated_at
    }

    PREGUNTAS {
        bigint id PK
        text texto
        boolean activa
        boolean obligatoria
        datetime created_at
        datetime updated_at
    }

    ENVIOS {
        bigint id PK
        datetime fecha_envio
        datetime created_at
        datetime updated_at
    }

    RESPUESTAS {
        bigint id PK
        bigint envio_id FK
        bigint pregunta_id FK
        text texto_pregunta
        string valor
        datetime created_at
        datetime updated_at
    }
```

### 2.2 Modelo ER Extendido: Sistema de Gestión Académica (SGA-UISEK)

Para contextualizar el ecosistema institucional, el SGA-UISEK complementa el almacenamiento relacional con entidades para la administración de roles, matriculación, control de asistencia y calificaciones:

```mermaid
erDiagram
    USUARIOS ||--|| ROLES : "posee"
    ESTUDIANTES ||--|| USUARIOS : "es un"
    DOCENTES ||--|| USUARIOS : "es un"
    CURSOS ||--o{ MATRICULAS : "registra"
    ESTUDIANTES ||--o{ MATRICULAS : "cursa"
    DOCENTES ||--o{ CURSOS : "imparte"
    MATRICULAS ||--o{ ASISTENCIAS : "registra"
    MATRICULAS ||--o{ CALIFICACIONES : "acumula"

    USUARIOS {
        bigint id PK
        string identificacion UK
        string nombres
        string apellidos
        string email UK
        bigint rol_id FK
    }

    ROLES {
        bigint id PK
        string nombre
        string descripcion
    }

    CURSOS {
        bigint id PK
        string codigo UK
        string nombre
        string paralelo
        bigint docente_id FK
    }

    MATRICULAS {
        bigint id PK
        bigint estudiante_id FK
        bigint curso_id FK
        string periodo_lectivo
    }

    CALIFICACIONES {
        bigint id PK
        bigint matricula_id FK
        decimal nota_parcial
        decimal nota_examen
        decimal promedio_final
    }

    ASISTENCIAS {
        bigint id PK
        bigint matricula_id FK
        date fecha
        string estado
    }
```

---

## 3. Diccionario de Datos Exhaustivo

### 3.1 Tabla: `users` (Administradores del Sistema)
Almacena las credenciales y perfiles de los usuarios administrativos con acceso al panel `/admin`.

| Campo | Tipo de Dato (MariaDB) | Restricciones | Clave | Valor por Defecto | Descripción / Regla de Negocio |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NOT NULL, AUTO_INCREMENT | PK | N/A | Identificador único del usuario. |
| `name` | `VARCHAR(255)` | NOT NULL | Ninguna | N/A | Nombre completo del administrador. |
| `email` | `VARCHAR(255)` | NOT NULL, UNIQUE | UK | N/A | Correo electrónico de acceso. |
| `password` | `VARCHAR(255)` | NOT NULL | Ninguna | N/A | Hash bcrypt de la contraseña de acceso. |
| `remember_token` | `VARCHAR(100)` | NULLABLE | Ninguna | NULL | Token para persistencia de sesión ("recordarme"). |
| `created_at` | `TIMESTAMP` | NULLABLE | Ninguna | NULL | Fecha y hora de creación de la cuenta. |
| `updated_at` | `TIMESTAMP` | NULLABLE | Ninguna | NULL | Fecha y hora de la última modificación. |

---

### 3.2 Tabla: `preguntas` (Catálogo Configurable de Preguntas)
Define el banco de preguntas administrables por el rol administrativo.

| Campo | Tipo de Dato (MariaDB) | Restricciones | Clave | Valor por Defecto | Descripción / Regla de Negocio |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NOT NULL, AUTO_INCREMENT | PK | N/A | Identificador único de la pregunta. |
| `texto` | `TEXT` | NOT NULL | Ninguna | N/A | Enunciado de la pregunta presentada al usuario. |
| `activa` | `BOOLEAN` | NOT NULL | Ninguna | `1` (TRUE) | Estado de visibilidad: `1` activa en `/encuesta`, `0` inactiva. |
| `obligatoria` | `BOOLEAN` | NOT NULL | Ninguna | `0` (FALSE) | Requisito de respuesta: `1` obligatoria, `0` opcional. |
| `created_at` | `TIMESTAMP` | NULLABLE | Ninguna | NULL | Fecha de registro de la pregunta. |
| `updated_at` | `TIMESTAMP` | NULLABLE | Ninguna | NULL | Fecha de última edición. |

---

### 3.3 Tabla: `envios` (Cabecera de Encuestas Respondidas)
Registra la ocurrencia de cada transacción de respuesta efectuada desde la encuesta pública.

| Campo | Tipo de Dato (MariaDB) | Restricciones | Clave | Valor por Defecto | Descripción / Regla de Negocio |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NOT NULL, AUTO_INCREMENT | PK | N/A | Identificador único de la sesión de envío. |
| `fecha_envio` | `TIMESTAMP` | NOT NULL | Ninguna | `CURRENT_TIMESTAMP` | Marca temporal exacta de recepción de la encuesta. |
| `created_at` | `TIMESTAMP` | NULLABLE | Ninguna | NULL | Timestamp de auditoría de creación. |
| `updated_at` | `TIMESTAMP` | NULLABLE | Ninguna | NULL | Timestamp de auditoría de actualización. |

---

### 3.4 Tabla: `respuestas` (Detalle de Respuestas e Histórico)
Almacena los valores seleccionados para cada pregunta dentro de un envío específico.

| Campo | Tipo de Dato (MariaDB) | Restricciones | Clave | Valor por Defecto | Descripción / Regla de Negocio |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NOT NULL, AUTO_INCREMENT | PK | N/A | Identificador único de la respuesta. |
| `envio_id` | `BIGINT UNSIGNED` | NOT NULL | FK (`envios.id`) | N/A | Referencia a la cabecera del envío. |
| `pregunta_id` | `BIGINT UNSIGNED` | NOT NULL | FK (`preguntas.id`) | N/A | Referencia al catálogo de preguntas. |
| `texto_pregunta` | `TEXT` | NOT NULL | Ninguna | N/A | Snapshot inmutable del texto al responder. |
| `valor` | `VARCHAR(255)` | NOT NULL | Ninguna | N/A | Valor o alternativa seleccionada por el usuario. |
| `created_at` | `TIMESTAMP` | NULLABLE | Ninguna | NULL | Timestamp de creación. |
| `updated_at` | `TIMESTAMP` | NULLABLE | Ninguna | NULL | Timestamp de actualización. |

---

## 4. Reglas de Integridad Referencial y Transacciones

### 4.1 Definición de Claves Foráneas (Foreign Keys)
* **`respuestas.envio_id` $\rightarrow$ `envios.id`**:
  * **Comportamiento `ON DELETE`**: `CASCADE`. Si se elimina un registro de cabecera en `envios`, se eliminan en cascada sus respuestas asociadas para evitar registros huérfanos.
  * **Comportamiento `ON UPDATE`**: `CASCADE`.
* **`respuestas.pregunta_id` $\rightarrow$ `preguntas.id`**:
  * **Comportamiento `ON DELETE`**: `RESTRICT`. No se permite eliminar físicamente una pregunta si existen respuestas históricas vinculadas a su `id`. Se debe utilizar el borrado lógico modificando el campo `activa = 0`.
  * **Comportamiento `ON UPDATE`**: `CASCADE`.

### 4.2 Garantía Transaccional ACID en Laravel
La persistencia de un envío se debe realizar mediante un bloque transaccional para garantizar la atomicidad del envío completo:

```php
use Illuminate\Support\Facades\DB;
use App\Models\Envio;
use App\Models\Respuesta;

DB::transaction(function () use ($respuestasInput) {
    $envio = Envio::create([
        'fecha_envio' => now(),
    ]);

    foreach ($respuestasInput as $item) {
        Respuesta::create([
            'envio_id'       => $envio->id,
            'pregunta_id'    => $item['pregunta_id'],
            'texto_pregunta' => $item['texto_pregunta'],
            'valor'          => $item['valor'],
        ]);
    }
});
```

---

## 5. Estrategia de Indexación y Optimización

Para asegurar tiempos de respuesta óptimos ($<50\text{ ms}$) en la API de Laravel bajo carga de usuarios simultáneos, se aplican los siguientes índices B-Tree en MariaDB:

1. **Índice Primario (`PRIMARY KEY`)**:
   * Implementado automáticamente en la columna `id` de todas las tablas mediante árboles B+ organizados secuencialmente.
2. **Índices Secundarios en Claves Foráneas**:
   * `CREATE INDEX idx_respuestas_envio_id ON respuestas(envio_id);`
   * `CREATE INDEX idx_respuestas_pregunta_id ON respuestas(pregunta_id);`
   * Agiliza los `JOIN` relacionales y la construcción de reportes estadísticos.
3. **Índice de Filtrado por Estado**:
   * `CREATE INDEX idx_preguntas_activa ON preguntas(activa);`
   * Optimiza la consulta `SELECT * FROM preguntas WHERE activa = 1` ejecutada en la encuesta pública `/encuesta`.
4. **Índice de Unicidad**:
   * `CREATE UNIQUE INDEX idx_users_email ON users(email);`
   * Garantiza la unicidad de credenciales de administradores y acelera la autenticación.

---

## 6. Script DDL de Migración SQL (MariaDB 11.4)

El siguiente script en sintaxis DDL estándar permite instanciar el esquema completo de base de datos en cualquier entorno MariaDB o MySQL:

```sql
-- Script de Creación del Esquema de Base de Datos
-- Proyecto: Encuesta Configurable con IA (Semanas 11 y 12 - UISEK)

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS respuestas;
DROP TABLE IF EXISTS envios;
DROP TABLE IF EXISTS preguntas;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Tabla de Usuarios Administradores
CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    remember_token VARCHAR(100) NULL,
    created_at TIMESTAMP NULL DEFAULT NULL,
    updated_at TIMESTAMP NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabla de Preguntas
CREATE TABLE preguntas (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    texto TEXT NOT NULL,
    activa TINYINT(1) NOT NULL DEFAULT 1,
    obligatoria TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NULL DEFAULT NULL,
    updated_at TIMESTAMP NULL DEFAULT NULL,
    INDEX idx_preguntas_activa (activa)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabla de Envíos (Cabecera)
CREATE TABLE envios (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    fecha_envio TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NULL DEFAULT NULL,
    updated_at TIMESTAMP NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabla de Respuestas (Detalle)
CREATE TABLE respuestas (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    envio_id BIGINT UNSIGNED NOT NULL,
    pregunta_id BIGINT UNSIGNED NOT NULL,
    texto_pregunta TEXT NOT NULL,
    valor VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NULL DEFAULT NULL,
    updated_at TIMESTAMP NULL DEFAULT NULL,
    CONSTRAINT fk_respuestas_envio FOREIGN KEY (envio_id) 
        REFERENCES envios(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_respuestas_pregunta FOREIGN KEY (pregunta_id) 
        REFERENCES preguntas(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_respuestas_envio_id (envio_id),
    INDEX idx_respuestas_pregunta_id (pregunta_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```
