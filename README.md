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

Para probar sin PostgreSQL, arranca el backend con `./mvnw spring-boot:test-run`
(base en memoria). Crea la primera cuenta en `/registro/inicial` con el código `FINIX-PRUEBA`.

## Scripts

| Comando           | Qué hace                              |
| ----------------- | ------------------------------------- |
| `npm run dev`     | Servidor de desarrollo                |
| `npm run build`   | Compila para producción en `dist/`    |
| `npm run preview` | Sirve la compilación de producción    |
| `npm run lint`    | Revisa el código con oxlint           |
| `npm test`        | Ejecuta las pruebas con Vitest        |

## Pantallas

Diseño pensado primero para celular (navegación inferior) y adaptado a computador
(navegación superior desde 900 px).

| Ruta              | Pantalla |
| ----------------- | -------- |
| `/ingresar`       | Iniciar sesión (correo + contraseña) |
| `/registro?inv=…` | Crear cuenta con enlace + código de invitación |
| `/registro/inicial` | Primera cuenta (administradora), solo una vez |
| `/2fa/configurar` | Alerta obligatoria + QR para vincular la app autenticadora |
| `/2fa/codigos`    | Códigos de recuperación (se muestran una sola vez) |
| `/2fa/verificar`  | Código de 6 dígitos o de recuperación |
| `/recuperar`      | Olvidé mi contraseña (correo + código 2FA) |
| `/`               | Inicio: cifras del mes, presupuesto por grupo en pesos y gasto por categoría |
| `/movimientos?mes=AAAA-MM` | Ingresos y gastos del mes; botón + para registrar, tocar uno para editarlo |
| `/facturas?mes=AAAA-MM` | Facturas del mes con su check de pagado (pide monto real y fecha) |
| `/facturas/gastos-fijos` | Gastos fijos: cada mes o por cuotas; crear, editar, terminar, eliminar |
| `/ahorro` | Total ahorrado, ahorro del mes frente al presupuesto y lista de bolsillos |
| `/ahorro/:id` | Un bolsillo: saldo, meta, aportar / retirar / rendimiento e historial por mes |
| `/perfil`         | Nombre, cambio de contraseña, acceso a la configuración y cerrar sesión |
| `/configuracion/categorias`  | Grupos y sus categorías: crear, editar, mover, eliminar |
| `/configuracion/presupuesto` | Porcentaje de cada grupo por mes (deben sumar 100 %) |
| `/configuracion/ingresos`    | Tipos de ingreso propios |
| `/invitaciones`   | Solo administradora: generar, ver y cancelar invitaciones |

## Sesión

El token de acceso (15 min) vive solo en memoria; el de renovación (30 días) se guarda
en `localStorage` para no pedir contraseña y código cada vez. `src/lib/api.ts` renueva
la sesión automáticamente cuando el acceso vence o el backend responde 401.

## Estructura

```
src/
├── App.tsx            # rutas
├── componentes/       # piezas reutilizables y marcos de pantalla
├── contexto/          # AuthContext: usuario y pasos del 2FA
├── lib/               # cliente de la API, sesión, formato COP, validaciones
├── paginas/           # una pantalla por archivo
└── estilos/tema.css   # paleta y estilos (mobile-first)
```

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
