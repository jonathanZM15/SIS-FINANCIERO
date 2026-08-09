# Especificación técnica — Sistema de Control Financiero Personal

## 1. Resumen del producto

Sistema personal de finanzas que permite:
- Registrar ingresos de múltiples fuentes (sueldo fijo, freelance, variables, préstamos que me devuelven, etc.)
- Registrar gastos con categorías flexibles y campos personalizados
- Ver reportes mes a mes con gráficas
- Capturar movimientos por WhatsApp: foto (factura/recibo), texto o audio, y que el sistema clasifique automáticamente qué tipo de movimiento es (ingreso, gasto, préstamo, nuevo trabajo) y lo registre

No es solo un CRUD de transacciones: la pieza diferencial es que el modelo de datos tiene que soportar **tipos de movimiento extensibles con campos dinámicos**, y una **capa de ingesta multicanal** (web + WhatsApp) que normaliza todo a la misma estructura.

---

## 2. Stack tecnológico recomendado

| Capa | Tecnología sugerida | Por qué |
|---|---|---|
| Backend | Node.js + TypeScript + Fastify o Express | Rápido de escribir, buen soporte de librerías para WhatsApp e IA |
| Base de datos | PostgreSQL | Necesitas relaciones (usuario → fuentes de ingreso → transacciones) y JSONB para campos dinámicos |
| ORM | Prisma | Migraciones simples, tipado fuerte |
| Frontend | React + Vite + Tailwind + Recharts | Gráficas + UI simple |
| Auth | JWT propio o Clerk/Auth0 si quieres ahorrarte esa parte | Es una app personal, no necesitas algo muy robusto pero sí seguro |
| Mensajería WhatsApp | Twilio WhatsApp API o WhatsApp Business Cloud API (Meta) | Twilio es más rápido de integrar; Meta directo es gratis pero con más fricción de setup |
| Transcripción de audio | Whisper (API de OpenAI o self-hosted) | Convierte notas de voz a texto |
| OCR / lectura de fotos | Claude o GPT-4 Vision, o Google Vision API para OCR puro | Para leer montos y comercios en fotos de facturas |
| Clasificación de intención | Un modelo LLM (Claude/GPT) con function calling / structured output | Decide si es ingreso, gasto, préstamo, etc. y extrae campos |
| Hosting backend | Railway, Render o Fly.io | Deploy simple, soportan webhooks públicos (necesario para WhatsApp) |
| Hosting frontend | Vercel o Netlify | — |
| Storage de archivos (fotos/audios) | S3 o Cloudflare R2 | Guardar evidencia de las facturas |

---

## 3. Modelo de datos

### 3.1 Entidades principales

**User**
- id, nombre, email, password_hash, whatsapp_number, created_at

**IncomeSource** (fuente de ingreso — ej: "Trabajo fijo", "Freelance Cliente X")
- id, user_id, nombre, tipo (`fijo` | `variable`), created_at

**Category** (categorías de gasto/ingreso, extensibles por el usuario)
- id, user_id, nombre, tipo (`ingreso` | `gasto` | `prestamo`), color, icono, is_default (bool)

**TransactionType** (esto es lo que te permite "agregar otros tipos" sin tocar código)
- id, user_id, nombre (ej: "Préstamo dado", "Reembolso", "Bono")
- schema_json → define qué campos extra tiene ese tipo (ver 3.3)

**Transaction** (el corazón del sistema)
- id, user_id
- transaction_type_id → referencia a TransactionType
- income_source_id (nullable, solo si es ingreso)
- category_id (nullable)
- monto (decimal)
- moneda
- fecha
- descripcion
- es_recurrente (bool)
- metadata → **JSONB** — aquí van los campos dinámicos según el tipo (ver abajo)
- origen (`web` | `whatsapp_texto` | `whatsapp_audio` | `whatsapp_foto`)
- evidencia_url (nullable — foto de la factura si vino de WhatsApp)
- created_at

**Loan** (si quieres trackear préstamos como su propia entidad en vez de solo un tipo de transacción)
- id, user_id, persona, monto, fecha_prestamo, fecha_devolucion_esperada, estado (`pendiente` | `pagado` | `parcial`)
- Se relaciona con Transaction cuando se registra el pago

### 3.2 Por qué JSONB para "campos dinámicos"

En vez de crear una tabla nueva cada vez que quieras un "tipo" de movimiento distinto, cada `TransactionType` define su propio esquema de campos extra (ejemplo: un préstamo necesita "a quién", "fecha de devolución"; un sueldo variable necesita "horas trabajadas", "tarifa por hora"). Ese esquema se guarda como JSON y el frontend genera el formulario dinámicamente a partir de él. Así "agregar un tipo nuevo" es una acción del usuario en la UI, no un deploy nuevo.

Ejemplo de `schema_json` para el tipo "Préstamo dado":
```json
{
  "campos": [
    { "nombre": "persona", "tipo": "texto", "requerido": true },
    { "nombre": "fecha_devolucion", "tipo": "fecha", "requerido": false },
    { "nombre": "interes", "tipo": "numero", "requerido": false }
  ]
}
```

---

## 4. Funcionalidades del producto

1. **Gestión de fuentes de ingreso**: crear/editar/desactivar fuentes, marcar cuáles son fijas y cuáles variables.
2. **Registro de transacciones**: formulario dinámico según el tipo elegido.
3. **Tipos y categorías personalizables**: CRUD completo, no hardcodeado.
4. **Vista mensual**: totales por mes, comparativa mes anterior, desglose por fuente/categoría.
5. **Gráficas**:
   - Ingresos vs gastos por mes (barras)
   - Distribución de gastos por categoría (pie/dona)
   - Evolución de ingreso fijo vs variable en el tiempo (línea)
   - Balance de préstamos dados/pendientes
6. **Ingesta por WhatsApp** (ver sección 5).
7. **Dashboard general**: balance actual, alertas (ej: préstamo vencido, gasto inusualmente alto).

---

## 5. Integración con WhatsApp — arquitectura detallada

Esto es lo más delicado del sistema. Flujo recomendado:

```
Usuario manda mensaje/foto/audio por WhatsApp
        ↓
Webhook de Twilio o Meta recibe el mensaje → POST a tu backend
        ↓
Backend identifica tipo de contenido:
   - texto → va directo a paso de clasificación
   - audio → se descarga el archivo → Whisper lo transcribe → texto
   - foto → se descarga → se manda a modelo de visión (Claude/GPT-4V) para extraer:
            monto, comercio, fecha, posible categoría
        ↓
Texto (transcrito, escrito, o extraído de la foto) se manda a un LLM con
   structured output / function calling, con un prompt que dice:
   "Clasifica este movimiento en uno de estos tipos: [lista de TransactionType
    del usuario]. Devuelve JSON con: tipo, monto, categoria_sugerida,
    descripcion, campos_extra según el schema del tipo detectado."
        ↓
Backend crea un registro en estado "pendiente_confirmacion"
        ↓
Se responde al usuario por WhatsApp: "Detecté un gasto de $45 en 'Comida'
   el 8 de agosto. ¿Confirmas? (Sí / No / Corregir)"
        ↓
Usuario confirma → transaction pasa a estado "confirmado" y ya aparece
   en el dashboard
```

**Puntos clave de diseño:**
- **Nunca insertes directo sin confirmación** — la clasificación automática se equivoca, y meter datos financieros mal etiquetados sin que el usuario lo revise genera desconfianza en el sistema. El paso de confirmación por WhatsApp es barato (un mensaje) y evita eso.
- El webhook necesita una URL pública, por eso el hosting debe soportar eso (Railway/Render, no localhost).
- Verifica la firma del webhook (Twilio y Meta ambos dan un mecanismo de validación) para que nadie más pueda mandarte "transacciones falsas".
- Guarda siempre el archivo original (foto/audio) en storage, ligado a la transacción, como evidencia.
- Maneja rate limiting: si mandas muchas fotos seguidas, que no se disparen 10 llamadas a la API de visión en paralelo sin control de costos.

---

## 6. Autenticación, login con Google y manejo de sesión

Esto es un sistema financiero personal, así que la autenticación no puede ser un detalle menor. Requisitos:

### 6.1 Registro e inicio de sesión
- Registro con email + contraseña (contraseña hasheada con bcrypt/argon2, nunca en texto plano).
- **Inicio de sesión con Google (OAuth 2.0)** como alternativa: el usuario puede registrarse/entrar con su cuenta de Gmail sin crear contraseña. Usa `Google Identity Services` / `Passport.js` con la estrategia `passport-google-oauth20`, o si usas Clerk/Auth0/Supabase Auth, esto viene prácticamente listo (te ahorra bastante trabajo en un proyecto de este tamaño).
- Un mismo usuario puede tener ambos métodos vinculados a la misma cuenta (mismo email) — evita que se creen cuentas duplicadas si un día entra con contraseña y otro día con Google.

### 6.2 Recuperación de contraseña
- Flujo estándar: "Olvidé mi contraseña" → se genera un token de un solo uso con expiración corta (15-30 min) → se manda por email (usa Resend, SendGrid o Nodemailer con SMTP de Gmail) → el link lleva a un formulario de nueva contraseña → se invalida el token al usarlo.
- Si el usuario se registró solo con Google, no aplica recuperación de contraseña (no tiene una) — en ese caso el flujo debe decirle "esta cuenta usa Google, inicia sesión con Google" en vez de mandarle un link roto.

### 6.3 Manejo de sesión (que pida usuario y contraseña cada vez que se reabre)
Esto es una decisión de seguridad explícita: **no persistir sesión indefinidamente**. Cómo lograrlo bien:
- Usa JWT de **corta duración** (ej. 15-60 min) como access token.
- No guardes el token en `localStorage` en el frontend web (es vulnerable a XSS); si quieres que la sesión no sobreviva a cerrar la pestaña/app, guárdalo en memoria (variable de estado de la app) o en `sessionStorage`, que se borra automáticamente al cerrar la ventana/pestaña.
- Si en algún momento quieres "recordarme" opcional, eso sería un refresh token en cookie `httpOnly` + `secure` con expiración larga — pero por lo que describes (pedir usuario y contraseña cada vez que se reabre), lo correcto es **no implementar refresh token / recordar sesión** y dejar que expire con la pestaña.
- Si esto también corre como app (Claude Desktop-like, Electron, o app móvil), aplica el mismo principio: no guardes el token en storage persistente del dispositivo; pide login en cada apertura de la app.
- Con login de Google, esto igual aplica: Google te da el token de identidad al autenticar, pero tu backend decide cuánto dura *tu* sesión — no dejes que "recuerde" solo porque Google recuerda la cuenta.

### 6.4 Endpoints de auth (agregado a la sección 6 original)

```
POST   /auth/register              (email + password)
POST   /auth/login                 (email + password)
GET    /auth/google                (inicia flujo OAuth)
GET    /auth/google/callback       (callback de Google, crea/loguea usuario)
POST   /auth/forgot-password       (envía email con token)
POST   /auth/reset-password        (valida token, setea nueva password)
POST   /auth/logout
GET    /auth/me                    (valida sesión actual)
```

---

## 7. Endpoints de API sugeridos (backend)

```
GET    /income-sources
POST   /income-sources
PATCH  /income-sources/:id

GET    /transaction-types
POST   /transaction-types          (crear tipo nuevo con su schema)

GET    /transactions?mes=2026-08
POST   /transactions
PATCH  /transactions/:id
DELETE /transactions/:id

GET    /reports/monthly?mes=2026-08
GET    /reports/summary?desde=&hasta=

POST   /webhooks/whatsapp          (recibe mensajes entrantes)
POST   /webhooks/whatsapp/confirm  (o se maneja como respuesta al mismo webhook)
```

---

## 8. Seguridad y privacidad (no negociable en un sistema financiero)

- Todo dato financiero encriptado en tránsito (HTTPS) — en reposo si el hosting lo permite.
- Nunca loguees montos ni datos personales en logs de texto plano.
- El número de WhatsApp debe estar verificado y asociado 1:1 a un usuario antes de aceptar mensajes de esa fuente.
- Rate limit en el webhook para evitar abuso.
- Backups automáticos de la base de datos (diarios como mínimo).

---

## 9. Fases de construcción sugeridas (orden de prioridad)

**Fase 0 — Autenticación**
- Registro/login con email+password y con Google, recuperación de contraseña, manejo de sesión de corta duración (sección 6)

**Fase 1 — Core**
- Modelo de datos + backend con CRUD de transacciones, fuentes de ingreso, categorías y tipos dinámicos
- Frontend con formularios y tabla de transacciones

**Fase 2 — Reportes**
- Vista mensual + las 4 gráficas mencionadas en sección 4

**Fase 3 — WhatsApp texto**
- Webhook + clasificación por LLM solo para mensajes de texto, con confirmación

**Fase 4 — WhatsApp audio y foto**
- Suma transcripción (Whisper) y visión (Claude/GPT-4V)

**Fase 5 — Pulido**
- Alertas, préstamos con seguimiento de estado, exportar a Excel/PDF

---

## 10. Prompt sugerido para dárselo a tu agente de código

> Construye un sistema de control financiero personal con backend en Node.js + TypeScript (Fastify) + PostgreSQL (Prisma) y frontend en React + Vite + Tailwind + Recharts. El modelo de datos debe soportar tipos de transacción extensibles por el usuario mediante un campo JSONB de schema dinámico (ver especificación adjunta, sección 3). Empieza por la Fase 0 del roadmap (sección 9): autenticación con email+password y login con Google (sección 6), recuperación de contraseña, y sesión de corta duración que exija volver a iniciar sesión cada vez que se reabra la app (no persistir el token en storage). Luego sigue con la Fase 1: modelo de datos completo, endpoints CRUD, y frontend básico con formulario dinámico que renderiza campos según el `TransactionType` seleccionado. No implementes todavía la integración de WhatsApp — eso es Fase 3-4. Usa la especificación completa como fuente de verdad para nombres de entidades, campos y endpoints.

Adjúntale este archivo completo al agente junto con ese prompt.
