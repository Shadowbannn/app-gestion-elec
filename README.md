# A pie de obra

Aplicación web móvil para gestionar obras eléctricas, trámites UTE, documentos,
mediciones, visitas, materiales, presupuestos y cobros. Usa Next.js y Supabase.

## Requisitos

- Node.js 20.9 o posterior
- npm
- Un proyecto Supabase configurado

## Configuración local

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. Copia `.env.example` a `.env.local` y completa los valores de tu proyecto
   Supabase:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon-o-publishable
   ```

   Estas variables se usan en el navegador; nunca pongas una clave
   `service_role` en ellas. `.env.local` está excluido de Git.

3. Configura Supabase:
   - La aplicación requiere las tablas base `clientes`, `trabajos` y
     `archivos_trabajo`. Las migraciones de este repositorio amplían esas tablas;
     no crean desde cero todo el esquema base.
   - Ejecuta los archivos de `supabase/migrations` en orden cronológico desde el
     SQL Editor de Supabase. Las migraciones no se aplican automáticamente.
   - Crea el bucket privado `planos` en Storage y configura políticas para que
     los usuarios autenticados puedan acceder a los archivos que necesitan.
   - Habilita inicio de sesión con correo y contraseña, y crea los usuarios
     desde Supabase Auth.

   Revisa las políticas RLS antes de invitar más usuarios: las políticas base
   actuales permiten el acceso a los datos a cualquier usuario autenticado.
   Ajústalas al modelo de acceso que quieras para producción.

4. Inicia el servidor:

   ```bash
   npm run dev
   ```

   Abre [http://localhost:3000](http://localhost:3000).

## Comprobaciones

```bash
npm run lint
npm run build
```

## Despliegue en Vercel desde GitHub

1. Sube el repositorio a GitHub. No incluyas `.env.local`, credenciales ni datos
   reales de clientes.
2. En Vercel, importa el repositorio. Vercel detecta Next.js automáticamente;
   deja el directorio raíz como `.` y usa los comandos predeterminados.
3. Antes del primer despliegue, agrega en **Project Settings → Environment
   Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

   Configúralas para los entornos que vayas a usar (Production, Preview y/o
   Development). Usa la URL y la clave pública/anon de Supabase, nunca la clave
   `service_role`.
4. Despliega y comprueba el inicio de sesión, la carga de archivos y las
   operaciones principales.
5. En Supabase Auth, agrega el dominio de Vercel a las URL permitidas de la
   aplicación y de redirección. Al usar un dominio propio, agrega también ese
   dominio.

Los cambios posteriores en la rama conectada a Vercel iniciarán nuevos
despliegues automáticamente.

## Funcionalidad PWA y mapas

La aplicación se puede instalar como PWA. El service worker conserva recursos
estáticos y ofrece una pantalla de respaldo sin conexión; los datos, documentos
y cambios requieren conexión a Internet.

Las direcciones se muestran en un mapa de OpenStreetMap mediante Nominatim, con
atribución. Los documentos guardados en el bucket privado se descargan desde
Supabase Storage. Los informes y presupuestos se imprimen desde el navegador;
desde el diálogo de impresión se puede elegir “Guardar como PDF”.
