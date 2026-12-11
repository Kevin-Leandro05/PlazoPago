# Backend PlazoPago

API REST separada del frontend Next.js.

## Desarrollo

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

El servidor inicia en `http://localhost:4000`.

## Modos de datos

- Sin variables `DB_SERVER` y `DB_DATABASE`: usa datos de prueba en memoria.
- Con SQL Server configurado: usa la base definida por `plazopago_sqlserver.sql`.

## Endpoints

- `GET /api/health`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `POST /api/auth/lookup`
- `POST /api/auth/register`
- `POST /api/auth/recover`
- `GET /api/deudas`
- `GET /api/admin/resumen`
- `GET /api/admin/actividad?limite=6`
