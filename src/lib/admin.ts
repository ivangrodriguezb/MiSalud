import type { User } from "@supabase/supabase-js";

/** El rol de administrador vive en app_metadata, que solo se cambia desde el servidor. */
export const esAdmin = (user: Pick<User, "app_metadata"> | null | undefined) => user?.app_metadata?.role === "admin";
