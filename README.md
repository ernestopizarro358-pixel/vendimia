# Vendimia

Registro de cosecha de uva por voz para productores de Tarija (Bolivia). El campesino graba un audio ("hoy cosechamos 120 cajas en la parcela norte"), la IA extrae los datos, él confirma, y el dueño ve un dashboard y genera un informe imprimible para entregar a la bodega.

## Stack

- Next.js 16 (App Router, TypeScript) + Tailwind CSS 4
- Supabase (Postgres), accedido solo desde las API routes con la secret/service role key
- Gemini (`@google/genai`), con modelo principal y respaldo automático
- Deploy en Vercel

## Puesta en marcha

1. En Supabase → SQL Editor, pega y ejecuta [`supabase/schema.sql`](supabase/schema.sql) (crea las tablas y carga datos de ejemplo).
2. Copia `.env.example` a `.env.local` y completa:
   - `SUPABASE_URL`: URL del proyecto.
   - `SUPABASE_SERVICE_ROLE_KEY`: la **secret key** (`sb_secret_...`) de Project Settings → API Keys.
   - `GEMINI_API_KEY`: key de Google AI Studio.
   - `GEMINI_MODEL`: modelo Flash vigente (por defecto `gemini-3.8-flash`).
   - `GEMINI_FALLBACK_MODELS`: respaldo si el principal está saturado (por defecto `gemini-3.6-flash,gemini-3.5-flash-lite`).
3. `npm install` y `npm run dev`.

> En el celular, el micrófono solo funciona sobre **HTTPS** (la URL de Vercel), no en `http://localhost` ni en una IP local.

## Rutas

| Ruta | Para qué sirve |
| --- | --- |
| `/grabar` | Botón grande para grabar, confirmación editable y campo de texto de respaldo |
| `/dashboard` | KPIs, avance por parcela y por bodega, incidentes y registros recientes |
| `/informes` y `/informe/[bodegaId]` | Informe A4 para la bodega (Imprimir / Guardar PDF) |
| `/registros` | Todos los registros, con filtro, edición y borrado |
| `POST /api/procesar` | Audio o texto → Gemini → eventos estructurados (no guarda nada) |
| `GET/POST /api/eventos`, `PATCH/DELETE /api/eventos/[id]` | CRUD de eventos |
| `GET /api/datos` | Parcelas, bodegas y eventos en una sola llamada |
| `POST /api/seed` | Restablece los datos de ejemplo (botón al final de Registros) |

## Cómo se procesa el audio

1. El navegador graba con `MediaRecorder` (webm en Chrome/Android, mp4 en Safari/iOS).
2. Antes de enviarlo, lo convierte a WAV mono de 16 kHz con Web Audio API, un formato que Gemini acepta siempre. Si la conversión falla, envía el archivo original.
3. El servidor llama a Gemini con un esquema JSON (transcripción y lista de eventos) y le pasa las parcelas, las bodegas, la fecha de hoy y la regla de 28 kg por caja.
4. El servidor normaliza el resultado: busca parcela y bodega por nombre, completa cajas ↔ kilos y calcula las pérdidas por porcentaje con las cajas estimadas de la parcela. Nunca inventa números.
5. Si un modelo devuelve 503 o tarda más de 4 s, se lanza en paralelo el siguiente modelo de respaldo, y gana la primera respuesta. Los modelos que fallan se saltan durante 2 minutos.
