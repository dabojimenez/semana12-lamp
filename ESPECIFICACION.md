# ESPECIFICACION.md — Encuesta Configurable para Emprendimiento 

## 1 Aplicación
Sistema web interactivo de encuesta única dirigida a emprendedores. Permite a los administradores gestionar reactivos y a los participantes enviar respuestas y recibir sugerencias instantáneas. 

## 2. Tecnologías
- Backend: Laravel 12.x (PHP 8.3)
- Frontend: React 19 + Vite + TypeScript
- Base de Datos: MariaDB 11.4
- Entorno: Docker Desktop & Docker Compose v2

## 3. Estructura y Orquestación 
- `/backend`: Código Laravel y pruebas automatizadas.
- `/frontend` o `/resources/js`: Componentes React.
- `compose.yaml`: Definición del servicio MariaDB y la aplicación Laravel.
- `preparar.ps1`: Script PowerShell de inicialización automatizada.

## 4. Funcionalidades del Sistema
- `/admin`: Panel administrativo protegido. Permite crear, editar, alternar estado (activa/inactiva), reordenar y marcar preguntas como obligatorias.
- `/encuesta`: Interfaz pública. Carga dinámicamente las preguntas activas, valida campos obligatorios en cliente/servidor, registra el envío en una transacción y muestra recomendaciones por respuesta.

## 5. Datos y Persistencia 
- Tablas: `preguntas`, `envios`, `respuestas`.
- Transaccionalidad: Toda encuesta enviada debe persistirse atómicamente (`DB::transaction`).

## 6. Diseño y Accesibilidad
- Estilos CSS propios en `resources/css/estilos.css` con CSS Custom Properties (`--color-primary`, `--spacing-md`).
- Diseño 100% responsive (Mobile First), con contraste accesible (WCAG AA).

## 7. Calidad de Software 
- Validación de datos en servidor mediante `FormRequest`.
- Cobertura de pruebas unitarias/integración con PHPUnit/Pest.
- Registro de logs estructurado.

## 8. Reglas de Trabajo con IA
- La IA propone un plan de etapas antes de escribir código.
- Los cambios se entregan en bloques pequeños y revisables.