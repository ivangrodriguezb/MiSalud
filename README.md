# Mi Salud

App web responsive (móvil, tablet, escritorio) de gestión de salud personal: citas, medicamentos, mediciones, historial, familia y accesibilidad.
Stack: **Next.js 14 (App Router) + TypeScript + Supabase (Auth, Postgres, Storage)**. Paleta del Figma: Bosque, Lima eléctrica, Amarillo solar, Bruma.

## 1. Supabase
1. Crea un proyecto en https://supabase.com.
2. **SQL Editor → New query**: pega todo `supabase/schema.sql` y ejecuta (crea tablas, RLS, bucket privado `documentos` y datos de ejemplo).
3. **Authentication → Providers → Email** habilitado. (Para probar rápido, desactiva "Confirm email"; en producción déjalo activo.)
4. **Authentication → URL Configuration**: añade tu URL de Vercel en *Site URL* y *Redirect URLs*.
5. **Project Settings → API**: copia `Project URL`, `anon public` y `service_role`.

## 2. Local
```bash
cp .env.example .env.local   # rellena las 3 variables
npm install
npm run dev                  # http://localhost:3000
```
Crea una cuenta y pulsa **"Cargar datos de ejemplo"** en Inicio.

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

## Seguridad incluida
- RLS en todas las tablas: cada usuario solo accede a sus filas. Storage privado por carpeta de usuario.
- `middleware.ts` protege todas las rutas salvo `/login`.
- La clave `service_role` solo se usa en `/api/cuenta/eliminar` (servidor).

## Pendiente / siguientes fases
- OAuth real de Google Calendar (hoy es demostración).
- Notificaciones push y locales (fase móvil con Capacitor).
- Perfiles familiares: hoy se registran, pero los datos médicos aún no se separan por perfil.
- Auditoría de seguridad y publicación en tiendas.
