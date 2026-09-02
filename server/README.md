# API de prerregistro

## Configuración

1. Crea una cuenta exclusiva de Google Workspace para enviar correo y activa la verificación en dos pasos.
2. Genera una contraseña de aplicación y usa `smtp.gmail.com:587`.
3. En Google Cloud habilita Google Sheets API, crea una cuenta de servicio y descarga una clave JSON.
4. Crea una hoja con una pestaña `Prerregistro` y columnas `fecha`, `correo`, `estado`.
   Crea también una pestaña `Registro` con columnas `fecha`, `correo`, `nombre`, `teléfono`, `edad`, `país`, `cómo se enteró`.
5. Comparte la hoja con el correo de la cuenta de servicio como Editor.
6. Copia `.env.example` a `.env` y completa las credenciales. Nunca publiques `.env` ni la clave JSON.

## Ejecutar

```bash
cd server
npm install
npm start
```

También puede ejecutarse desde la raíz con `npm run server`.

## Endpoints

- `GET /health`
- `POST /api/preregistration` con `{ "email": "persona@ejemplo.com" }`
- `POST /api/registration` con `{ "email", "name", "phone", "age", "country", "referral" }`

El sitio Astro debe construirse con `PUBLIC_PREREGISTRATION_API_URL` apuntando a la URL pública completa del endpoint. Para desarrollo local puede omitirse y usará `/api/preregistration`.
Para el formulario de registro, configura `PUBLIC_REGISTRATION_API_URL` con la URL pública completa de `/api/registration` (por ejemplo, `https://lat.bunam.unam.mx/convocatoria/api/registration`).

El correo incluye un botón HTML de ayuda. Configura `REGISTRATION_HELP_URL` con la URL de destino; si se omite, enlaza a `https://www.bunam.unam.mx/convocatoria/registro`. El enlace agrega la dirección como parámetro `email` (por ejemplo, `?email=persona%40ejemplo.com`) para que la página de destino pueda leerla y registrarla. También se envía una versión de texto como alternativa.

El rango de la pestaña de registro se puede cambiar con `REGISTRATION_SHEET_RANGE`; por defecto es `Registro!A:G`.
