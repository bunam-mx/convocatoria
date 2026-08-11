# API de prerregistro

## Configuración

1. Crea una cuenta exclusiva de Google Workspace para enviar correo y activa la verificación en dos pasos.
2. Genera una contraseña de aplicación y usa `smtp.gmail.com:587`.
3. En Google Cloud habilita Google Sheets API, crea una cuenta de servicio y descarga una clave JSON.
4. Crea una hoja con una pestaña `Prerregistro` y columnas `fecha`, `correo`, `estado`.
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

El sitio Astro debe construirse con `PUBLIC_PREREGISTRATION_API_URL` apuntando a la URL pública completa del endpoint. Para desarrollo local puede omitirse y usará `/api/preregistration`.
