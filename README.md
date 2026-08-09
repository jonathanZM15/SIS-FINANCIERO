# 💰 Sistema Financiero
Control de ingresos, gastos, préstamos y metas de ahorro — hecho a tu manera

Un sistema financiero personal con tipos de movimiento 100% personalizables, préstamos bidireccionales, metas de ahorro con seguimiento real, y reportes visuales mes a mes.

**Stack**: Node.js · TypeScript · Fastify · React · PostgreSQL · Prisma

## ✨ ¿Qué hace este sistema?
A diferencia de una hoja de cálculo o una app financiera genérica, este sistema está pensado para que tú definas la estructura, no al revés:
- 📊 **Tipos de movimiento personalizables** — crea tus propias categorías de ingreso o gasto con campos extra a la medida (ej. un "Gasto de Vehículo" con campo de placa y kilometraje).
- 💵 **Ingresos con detalle real** — separa tu sueldo fijo de tus ingresos variables (freelance, bonos, etc.), cada uno con su propia fuente.
- 🤝 **Préstamos en ambas direcciones** — lleva control tanto del dinero que prestas (te deben) como del dinero que debes (a un banco, a una persona), con abonos registrados como movimientos reales, no como ediciones sueltas.
- 🐷 **Metas de ahorro con progreso real** — define una cifra objetivo y ve depositando; cada depósito queda en tu historial de movimientos.
- 📈 **Dashboard con reportes visuales** — ingresos vs. gastos, distribución de gastos por categoría, evolución de ingreso fijo vs. variable, y balance de préstamos, mes a mes.
- 🔐 **Autenticación segura** — registro con email y contraseña, recuperación de contraseña por correo, sesiones de corta duración (por seguridad, no quedas conectado indefinidamente).
- 📧 **Notificaciones por correo** — recibe un correo de bienvenida al registrarte y pide un resumen de tus préstamos pendientes cuando quieras.

## 🧱 Stack Tecnológico

| Capa | Tecnología |
|---|---|
| Backend | Node.js + TypeScript + [Fastify](https://fastify.dev/) |
| Base de datos | PostgreSQL + [Prisma ORM](https://www.prisma.io/) |
| Autenticación | JWT propio (`@fastify/jwt`) + `argon2` para hash de contraseñas |
| Correos | Nodemailer + SMTP de Gmail |
| Frontend | React + Vite + TypeScript |
| Estilos | Tailwind CSS |
| Gráficas | Recharts |
| Iconos | Lucide React |

## 📋 Requisitos previos
Antes de instalar, asegúrate de tener:
- Node.js v18 o superior — [descargar aquí](https://nodejs.org/)
- PostgreSQL instalado y corriendo localmente (o accesible remotamente) — [descargar aquí](https://www.postgresql.org/download/)
- Una cuenta de Gmail (opcional, solo si quieres que funcione la recuperación de contraseña y los correos de notificación — ver sección de abajo)

## 🚀 Instalación

### 1. Clona el repositorio
```bash
git clone https://github.com/jonathanZM15/SIS-FINANCIERO.git
cd SIS-FINANCIERO
```

### 2. Configura el Backend
```bash
cd backend
npm install
```
Crea tu archivo de variables de entorno copiando el ejemplo:
```bash
cp .env.example .env
```
Abre `.env` y completa los valores (ver la sección Variables de Entorno más abajo para el detalle de cada una).

Crea la base de datos en PostgreSQL (puedes usar psql, pgAdmin, o el cliente que prefieras):
```sql
CREATE DATABASE financiero;
```

Aplica las migraciones y siembra los datos base:
```bash
npx prisma migrate dev
npx tsx prisma/seed.ts
```

Levanta el servidor:
```bash
npm run dev
```
El backend quedará corriendo en `http://localhost:3001`.

### 3. Configura el Frontend
En otra terminal:
```bash
cd frontend
npm install
npm run dev
```
El frontend quedará disponible en `http://localhost:5173`.

### 4. ¡Listo!
Entra a `http://localhost:5173`, regístrate con tu email y contraseña, y empieza a usar el sistema.

## 🔑 Variables de Entorno
Todas las variables van en `backend/.env`. Nunca subas este archivo a Git — ya está incluido en `.gitignore`.

| Variable | Descripción | Ejemplo |
|---|---|---|
| DATABASE_URL | Cadena de conexión a tu BD | postgresql://usuario:contraseña@localhost:5432/financiero |
| JWT_SECRET | Clave secreta para firmar los tokens | un-secreto-largo-y-aleatorio-de-32-caracteres-o-mas |
| JWT_EXPIRES_IN | Duración de la sesión antes de pedir login | 60m |
| SMTP_HOST | Servidor SMTP para enviar correos | smtp.gmail.com |
| SMTP_PORT | Puerto del servidor SMTP | 587 |
| SMTP_USER | Tu correo de Gmail que enviará mensajes | tu-correo@gmail.com |
| SMTP_PASS | Contraseña de aplicación de Gmail | xxxx xxxx xxxx xxxx |
| FRONTEND_URL | URL donde corre tu frontend | http://localhost:5173 |
| PORT | Puerto donde correrá el backend | 3001 |

### 📧 Cómo obtener tu contraseña de aplicación de Gmail
Para que funcione la recuperación de contraseña y las notificaciones por correo, necesitas una contraseña de aplicación de Google (no la contraseña normal de tu cuenta):
1. Activa la verificación en 2 pasos en tu cuenta de Google, si no la tienes ya: [myaccount.google.com/security](https://myaccount.google.com/security)
2. Ve a [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
3. Genera una nueva contraseña de aplicación (puedes nombrarla "Sistema Financiero")
4. Copia el código de 16 caracteres que te da Google y pégalo en `SMTP_PASS` en tu `.env`

⚠️ **Importante**: esta contraseña de aplicación le da acceso a enviar correos desde tu cuenta. Trátala como un secreto — nunca la compartas ni la subas a un repositorio público. Si crees que se filtró, revócala inmediatamente desde la misma página y genera una nueva.

Si no configuras el SMTP, el sistema sigue funcionando con normalidad — simplemente no podrás usar la recuperación de contraseña por correo ni recibir notificaciones. En ese caso tendrías que restablecer la contraseña directamente en la base de datos.

## 🗂️ Estructura del Proyecto
```text
sistema-financiero/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma   # Modelo de datos completo
│   │   └── seed.ts         # Datos base (categorías, tipos de movimiento)
│   ├── scripts/            # Scripts de utilidad (limpieza, backfill)
│   └── src/
│       ├── routes/         # Endpoints de la API
│       ├── services/       # Lógica de negocio (auth, correos, reportes)
│       ├── plugins/        # Plugins de Fastify (JWT, Prisma, CORS)
│       └── schemas/        # Validación con Zod
└── frontend/
    └── src/
        ├── pages/          # Vistas principales (Dashboard, Transacciones, etc.)
        ├── components/     # Componentes reutilizables
        ├── api/            # Clientes para consumir el backend
        └── context/        # Contexto de autenticación
```

## 🖱️ Guía rápida de uso
1. Regístrate con tu correo y contraseña.
2. Ve a Configuración y revisa las categorías, fuentes de ingreso y tipos de movimiento — ya vienen algunas creadas por defecto, pero puedes personalizarlas o agregar las tuyas.
3. Empieza a registrar movimientos desde Transacciones, o usa el botón de acceso rápido (+) en el Dashboard para registrar algo sin salir de la pantalla principal.
4. Si prestaste o debes dinero, gestiónalo desde Préstamos — cada abono queda registrado como un movimiento real en tu historial.
5. Define una meta en Metas de Ahorro y ve depositando poco a poco; verás tu progreso en tiempo real.
6. Revisa tu Dashboard para ver el panorama completo: balance del mes, gráficas de ingresos vs. gastos, distribución por categoría, y más.

## 🔒 Seguridad
- Las contraseñas se guardan con hash `argon2`, nunca en texto plano.
- Las sesiones son de corta duración por diseño — al cerrar la pestaña o pasar el tiempo límite, tendrás que iniciar sesión de nuevo.
- Cada usuario solo puede ver y modificar sus propios datos (aislamiento estricto por `user_id` en cada endpoint).
- Nunca subas tu archivo `.env` con credenciales reales a un repositorio público.

## 📜 Licencia
Este proyecto es de uso personal. Adáptalo libremente a tus necesidades.
Hecho con ☕ y control de gastos responsable.
