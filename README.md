# Sistema 911 · CAD

Plataforma de despacho asistido por computadora (CAD) para centralizar la recepción de llamadas, el registro de incidentes y la coordinación de unidades de emergencia.

Integra una consola web de operación, cartografía táctica, telefonía SIP/WebRTC y una API para aplicaciones móviles de unidades en campo.

> Proyecto de desarrollo y demostración. Su uso en una central de emergencias real requiere validación operativa, auditoría de seguridad, respaldo, monitoreo y alta disponibilidad. No sustituye los servicios oficiales de emergencia.

## Funcionalidades

- **Gestión de incidentes:** registro, prioridad, ubicación, bitácora y seguimiento hasta resolución o cancelación.
- **Despacho de unidades:** asignación, aceptación o rechazo y seguimiento de estados operativos.
- **Mapa táctico:** incidentes y unidades georreferenciados, filtros por corporación y actualización de posición.
- **Telefonía integrada:** softphone SIP.js con WebRTC, registro, llamadas y transferencia mediante SIP REFER.
- **Actualizaciones en tiempo real:** eventos Socket.IO para cambios de llamadas, incidentes y unidades.
- **Usuarios y roles:** administración, supervisión, operación y cuentas de unidad vinculadas a una unidad específica.
- **API para unidades móviles:** consulta de asignación propia, respuesta al despacho, estado y envío de GPS.
- **Reportes y auditoría:** consulta de indicadores y registro de acciones del sistema.

## Tecnologías

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS, Leaflet, SIP.js y Socket.IO Client.
- **Backend:** NestJS 10, TypeScript, JWT, TypeORM y Socket.IO.
- **Persistencia:** PostgreSQL 15 con PostGIS; migraciones con node-pg-migrate.
- **Infraestructura:** Docker Compose, nginx y servicio Redis.
- **Telefonía:** Asterisk, PJSIP, ARI y transporte WSS para WebRTC.

## Organización

- `apps/frontend/`: consola web de despacho.
- `apps/backend/`: API REST, autenticación, eventos e integración ARI.
- `database/migrations/`: evolución del esquema de datos.
- `database/seeds/`: datos de inicialización y desarrollo; revisar antes de ejecutar.
- `asterisk/`: configuración auxiliar de telefonía. Los archivos locales con credenciales no se publican.
- `infrastructure/`: archivos auxiliares de infraestructura.
- `docker-compose.yml`: definición de PostgreSQL/PostGIS, Redis, backend y frontend.

La aplicación móvil es un cliente externo de la API; este repositorio contiene su integración backend, no una app nativa completa.

## Requisitos

- Node.js 22.12 o superior compatible con Vite 8 y npm.
- Docker con Compose v2 para los servicios de datos.
- PostgreSQL con PostGIS si se instala sin Docker.
- Asterisk accesible por red para habilitar telefonía. El desarrollo de la consola y API no implica tener llamadas configuradas.

## Desarrollo local

Ejecutar los comandos desde la raíz del repositorio, salvo indicación contraria.

### 1. Instalar dependencias

```bash
npm ci
npm ci --prefix database
```

### 2. Configurar el entorno

Copiar `.env.example` a `.env` y crear los archivos de entorno de cada aplicación a partir de sus ejemplos, si están disponibles.

Configurar en el backend las variables `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET` y `PORT`. Usar valores propios; las claves de ejemplo no son adecuadas para producción.

El contenedor PostgreSQL se publica en el puerto **5433** del host. Para ejecutar el backend fuera de Docker contra ese contenedor, usar `DB_HOST=localhost` y `DB_PORT=5433`. Dentro de Compose se utiliza `postgres:5432`.

Para migraciones, definir `DATABASE_URL` con el mismo usuario, contraseña, base y puerto. Evitar incluir credenciales reales en comandos compartidos o capturas.

### 3. Iniciar los servicios de datos

```bash
docker compose up -d postgres redis
```

### 4. Aplicar migraciones

Con `DATABASE_URL` configurada en el entorno de la terminal:

```bash
cd database
npx node-pg-migrate -m migrations up
cd ..
```

Revisar los datos de inicialización antes de usarlos. No ejecutar seeds de demostración sobre bases operativas.

### 5. Iniciar backend y frontend

En dos terminales:

```bash
npm run dev:backend
```

```bash
npm run dev:frontend
```

La API usa el prefijo `/api` y el puerto `3000` por defecto. Vite muestra la dirección local de la consola al iniciar.

En el frontend, configurar `VITE_API_URL` con el origen del backend, sin duplicar `/api`. Las variables `VITE_*` son públicas: nunca deben contener claves privadas o secretos del servidor.

## Telefonía

Para habilitar SIP/WebRTC se necesita configurar en Asterisk:

1. Endpoints PJSIP con credenciales propias y un dialplan adecuado.
2. Transporte WSS y certificados para el softphone web.
3. Usuario ARI con acceso restringido para el backend.
4. Conectividad de señalización y medios RTP entre los participantes.

Variables del backend: `ASTERISK_HOST`, `ASTERISK_ARI_URL`, `ASTERISK_ARI_USERNAME`, `ASTERISK_ARI_PASSWORD` y `ASTERISK_ARI_APP`.

Variables del frontend: `VITE_SIP_DOMAIN`, `VITE_SIP_WS` y `VITE_SIP_EXTENSION`.

El navegador requiere HTTPS —o localhost para desarrollo— y permiso de micrófono. Que WSS conecte no garantiza audio: también debe existir una ruta de medios RTP válida.

`asterisk/pjsip.conf` y `asterisk/ari.conf` se mantienen fuera de Git porque la instalación local contiene credenciales reales. Deben aprovisionarse de forma privada en cada instalación; este repositorio público no es un respaldo de secretos.

## Integración móvil de unidades

La app inicia sesión mediante `POST /api/auth/login` y utiliza `Authorization: Bearer <token>` en sus peticiones. La cuenta debe estar vinculada a una unidad.

Operaciones disponibles:

- `GET /api/units/me`: consultar la unidad del usuario y su asignación.
- `/api/units/me/status`: actualizar el estado operativo propio.
- `/api/units/me/location`: reportar coordenadas GPS.
- `/api/units/me/respond`: aceptar o rechazar un despacho pendiente.

Consultar `apps/backend/src/units/units.controller.ts` para los verbos HTTP y cuerpos vigentes antes de implementar un cliente.

Socket.IO utiliza su ruta propia `/socket.io`, no el prefijo REST `/api`. El cliente debe enviar el JWT en el handshake: `io(baseUrl, { auth: { token } })`. Emitir `authenticate` sin un handshake válido no concede acceso. Las sesiones caducadas o desactivadas se desconectan; los cambios de rol o unidad se revalidan cada 15 segundos.

La consola recibe eventos `incidents:changed`, `unit:location` y `calls:changed` en una sala de personal autenticado. Las cuentas de unidad no reciben esos datos globales: escuchan `units:changed` como aviso sin datos personales y vuelven a consultar `/api/units/me`. Mantener también polling de respaldo y manejar `connect_error`.

Flujo operativo: despacho → aceptación → en camino → en sitio → resolución y liberación. La API valida los cambios de estado y la pertenencia de la unidad en las operaciones propias.

La presencia es independiente del estado operativo: `en_linea` exige actividad autenticada de una cuenta de unidad activa en los últimos 90 segundos. `GET /units/me`, el GPS válido y una conexión Socket.IO de unidad autenticada renuevan esa actividad. La app debe mantener consultas periódicas o GPS mientras esté en servicio; cerrar o perder la conexión puede tardar hasta 90 segundos en reflejarse como desconexión. La consola consulta presencia cada 15 segundos y deja caducar los indicadores aun si pierde acceso a la API.

Solo se dibujan unidades en línea con GPS recibido en los últimos 120 segundos. Coordenadas guardadas, edición del catálogo o estado `DISPONIBLE` no demuestran conexión. Las unidades sin GPS reciente siguen visibles en el catálogo, pero no en el mapa. Los incidentes resueltos y cancelados permanecen consultables en Incidentes y se excluyen de los mapas operativos.

Aplicar la migración `1795900000000_unit-presence.js` antes de arrancar esta versión del backend. No rellena fechas para unidades antiguas: deben reportar actividad real para aparecer en línea.

## Verificación

```bash
npm run build
npm run test -w apps/backend -- --runInBand
```

Pruebas adicionales de persistencia, después de compilar el backend y configurar una **base de pruebas independiente**:

```bash
cd apps/backend
node test/persistence.integration.cjs
node test/users.integration.cjs
```

Estas pruebas requieren PostgreSQL y pueden modificar datos. No ejecutarlas contra producción.

El lint del backend incluye `--fix`; revisar sus cambios antes de confirmar archivos.

## Despliegue

Compose incluye los servicios de la aplicación, pero **la configuración actual de nginx está adaptada a una instalación específica**: contiene rutas de certificados y un upstream SIP que deben ajustarse para otro entorno.

Antes de desplegar:

- Configurar dominio, certificados HTTPS y renovación.
- Revisar `apps/frontend/nginx.conf`, especialmente certificados y proxy `/ws`.
- Definir variables propias en `.env`; no usar las contraseñas predeterminadas de Compose.
- Restringir la exposición de PostgreSQL, Redis, backend y administración de Asterisk.
- Aplicar migraciones con respaldo previo y plan de recuperación.
- Configurar conectividad de Asterisk, incluyendo medios RTP, y comprobar llamadas reales.

Después de preparar el entorno:

```bash
docker compose build backend frontend
docker compose up -d
docker compose ps
```

Las variables de Vite se incorporan al compilar: cambiarlas exige reconstruir el frontend.

## Seguridad y límites actuales

- No publicar `.env`, claves SSH, certificados privados, respaldos o registros con datos personales.
- Cambiar todas las cuentas y contraseñas de demostración antes de exponer una instalación.
- Configurar `JWT_SECRET` con un valor propio de al menos 32 caracteres; el backend rechaza el secreto de ejemplo o uno demasiado corto.
- Configurar `CORS_ORIGINS` con los orígenes web permitidos separados por comas. El valor predeterminado admite únicamente Vite local; CORS no sustituye autenticación ni un firewall.
- Los operadores atienden llamadas, incidentes y despacho; reportes y auditoría requieren supervisor o administrador. La administración de usuarios es exclusiva del administrador. Las cuentas `UNIT` acceden a su sesión y a `/units/me/*`; pueden leer y agregar notas exclusivamente al incidente asignado. Solo pueden finalizarlo con `RESUELTO` tras aceptar y marcar `EN_SITIO`, nunca cancelar incidentes ni liberar otras unidades.
- El login limita a 10 intentos por cuenta en 15 minutos por proceso. Para múltiples réplicas y defensa contra abuso distribuido se requiere un limitador compartido y controles en el proxy.
- Al crear o editar una cuenta `UNIT`, indicar `unidad_codigo`; los demás roles no pueden vincularse a una unidad.
- El softphone conserva credenciales SIP en el almacenamiento del navegador para reconexión; considerar este riesgo en equipos compartidos.
- El despliegue con un único servidor de datos o telefonía no ofrece alta disponibilidad por sí mismo.
- Usar únicamente información ficticia para demostraciones y capturas públicas.

## Licencia

No se ha definido una licencia de distribución en este repositorio. Que el código sea visible públicamente no concede por sí solo permisos de reutilización o redistribución. Las dependencias conservan sus propias licencias.
