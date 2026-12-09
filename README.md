# Mi Salud

App web responsive (móvil, tablet, escritorio) de gestión de salud personal: citas, medicamentos, mediciones, historial, familia y accesibilidad.
Stack: **Next.js 16 (App Router) + TypeScript + Supabase (Auth, Postgres, Storage)**. Paleta del Figma: Bosque, Lima eléctrica, Amarillo solar, Bruma.

La página pública en `/` presenta el servicio. La aplicación con cuenta está en `/app`. Se puede instalar como aplicación web desde navegadores compatibles; necesita conexión a internet.

## 1. Supabase
1. Crea un proyecto en https://supabase.com.
2. **SQL Editor → New query**: pega y ejecuta `supabase/schema.sql`.
3. Ejecuta en el SQL Editor, en este orden, el contenido de `supabase/migrations/perfiles.sql`, `supabase/migrations/notificaciones.sql`, `supabase/migrations/seguridad.sql` y `supabase/migrations/retirar_datos_ejemplo.sql`.
4. **Authentication → Providers → Email** habilitado. (Para probar rápido, desactiva "Confirm email"; en producción déjalo activo.)
5. **Authentication → URL Configuration**: añade tu URL de Vercel en *Site URL* y *Redirect URLs*.
6. **Project Settings → API**: copia `Project URL`, `anon public` y `service_role`.

### Confirmación de correo con diseño propio
En **Authentication → Email Templates → Confirm signup**, usa una plantilla HTML en español que incluya el botón `{{ .ConfirmationURL }}` y conserve los colores y el nombre de Mi Salud.
Configura **Site URL** con `https://misalud-app-tan.vercel.app` y añade esa misma URL a **Redirect URLs**. La aplicación solicita la confirmación con destino `/app?confirmado=1`.

### Google Calendar
La pantalla actual usa una demostración segura. Para sincronización real, crea un proyecto OAuth en Google Cloud, habilita Google Calendar API y configura Client ID/Secret. Antes de publicar debes implementar el intercambio OAuth y almacenar tokens cifrados por usuario.

## 2. Local
```bash
cp .env.example .env.local   # rellena las 3 variables
npm install
npm run dev                  # http://localhost:3000
```
Crea una cuenta; el perfil titular se genera automáticamente. Registra citas y mediciones desde la aplicación.

## 3. GitHub
```bash
git init && git add . && git commit -m "Mi Salud v1"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/mi-salud.git
git push -u origin main
```
`.env.local` está en `.gitignore`: no se sube.

## 4. Vercel
1. https://vercel.com → **Add New → Project** → importa el repositorio (detecta Next.js solo).
2. **Environment Variables**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
3. **Deploy**. Luego añade la URL final en Supabase (paso 1.4).
4. La URL pública muestra la página informativa. Inicia sesión para entrar a `/app`.

## Instalar en celular o computadora
Primero crea tu cuenta, confirma el correo e inicia sesión. Después, si quieres acceso directo:
- **iPhone/iPad**: en Safari → Compartir → **Añadir a pantalla de inicio**.
- **Android**: en Chrome → menú → **Instalar aplicación** o **Añadir a pantalla de inicio**.
- **Computadora**: en Chrome o Edge, usa el menú del navegador para instalar la aplicación.

Las instalaciones compatibles buscan actualizaciones al abrir la app o volver a ella con conexión a internet y se recargan cuando una versión nueva queda lista.

## Seguridad incluida
- RLS en las tablas: cada usuario solo accede a sus filas. Storage privado por carpeta de usuario.
- `middleware.ts` protege las rutas de la aplicación; solo la página informativa, login y recursos de instalación son públicos.
- Sin las variables públicas de Supabase, las rutas de la aplicación redirigen al login en lugar de quedar abiertas.
- La clave `service_role` solo se usa en `/api/cuenta/eliminar` (servidor).

## Pendiente / siguientes fases
- OAuth real de Google Calendar (hoy es demostración).
- Notificaciones push y locales (fase móvil con Capacitor).
- Perfiles familiares: hoy se registran, pero los datos médicos aún no se separan por perfil.
- Auditoría de seguridad y publicación en tiendas.
