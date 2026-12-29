# finix-frontend

Frontend de Finix: React 19 + Vite + TypeScript.

El backend vive en [finix-backend](https://github.com/Finix-software/finix-backend).

## Requisitos

- Node.js 22 o superior

## Empezar

```bash
npm install
cp .env.example .env.local   # ajusta VITE_API_URL si el backend no está en localhost:8080
npm run dev                  # http://localhost:5173
```

## Scripts

| Comando           | Qué hace                              |
| ----------------- | ------------------------------------- |
| `npm run dev`     | Servidor de desarrollo                |
| `npm run build`   | Compila para producción en `dist/`    |
| `npm run preview` | Sirve la compilación de producción    |
| `npm run lint`    | Revisa el código con oxlint           |

## Variables de entorno

| Variable       | Descripción                | Por defecto             |
| -------------- | -------------------------- | ----------------------- |
| `VITE_API_URL` | URL base de finix-backend  | `http://localhost:8080` |

## Despliegue (Vercel)

1. En Vercel: **Add New → Project** e importa `Finix-software/finix-frontend`.
   Vercel detecta Vite; la configuración está en `vercel.json`.
2. En **Environment Variables** agrega `VITE_API_URL` con la URL del backend en Render
   (por ejemplo `https://finix-backend.onrender.com`, sin `/` al final).
3. **Deploy.** Cada push a `main` vuelve a desplegar automáticamente.

Si cambias `VITE_API_URL`, vuelve a desplegar: Vite la incrusta al compilar.
