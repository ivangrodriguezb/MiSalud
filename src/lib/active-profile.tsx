"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export type PerfilFamiliar = {
  id: string;
  nombre: string;
  parentesco: string | null;
  es_titular: boolean;
  fecha_nacimiento: string | null;
  grupo_sanguineo: string | null;
  alergias: string | null;
  condiciones: string | null;
  cirugias: string | null;
  contacto_emergencia: string | null;
};

type PerfilContextValue = {
  perfiles: PerfilFamiliar[];
  perfilActivo: PerfilFamiliar | null;
  perfilActivoId: string | null;
  loading: boolean;
  error: string | null;
  seleccionarPerfil: (id: string) => void;
  recargarPerfiles: () => Promise<void>;
};

const STORAGE_KEY = "mi-salud-perfil-activo";
const PerfilContext = createContext<PerfilContextValue | null>(null);

export function PerfilActivoProvider({ children }: { children: React.ReactNode }) {
  const [perfiles, setPerfiles] = useState<PerfilFamiliar[]>([]);
  const [perfilActivoId, setPerfilActivoId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const recargarPerfiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabase();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        setPerfiles([]);
        setPerfilActivoId(null);
        return;
      }
      const { data, error: profilesError } = await supabase
        .from("perfiles_familiares")
        .select("id,nombre,parentesco,es_titular,fecha_nacimiento,grupo_sanguineo,alergias,condiciones,cirugias,contacto_emergencia")
        .order("es_titular", { ascending: false })
        .order("created_at");
      if (profilesError) {
        if (["42P01", "42703", "PGRST204"].includes(profilesError.code)) {
          throw new Error("Falta actualizar la base de datos. En Supabase ejecuta el archivo supabase/migrations/perfiles.sql desde SQL Editor.");
        }
        if (profilesError.code === "42501") {
          throw new Error("Supabase no permitió consultar tus perfiles. Revisa las políticas de acceso ejecutando las migraciones de seguridad.");
        }
        throw new Error(profilesError.message);
      }
      const ownedProfiles = (data ?? []) as PerfilFamiliar[];
      setPerfiles(ownedProfiles);

      let rememberedId: string | null = null;
      try {
        rememberedId = localStorage.getItem(STORAGE_KEY);
      } catch {
        rememberedId = null;
      }
      const selected = ownedProfiles.find((profile) => profile.id === rememberedId)
        ?? ownedProfiles.find((profile) => profile.es_titular)
        ?? ownedProfiles[0];
      setPerfilActivoId(selected?.id ?? null);
      if (selected) {
        try {
          localStorage.setItem(STORAGE_KEY, selected.id);
        } catch {
          // Profile selection remains available for the current page session.
        }
      }
    } catch (cause) {
      const message = cause instanceof Error
        ? cause.message
        : cause && typeof cause === "object" && "message" in cause && typeof cause.message === "string"
          ? cause.message
          : "No se pudieron cargar los perfiles. Inténtalo de nuevo.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const supabase = getSupabase();
    let profileChannel: ReturnType<typeof supabase.channel> | null = null;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        setPerfiles([]);
        setPerfilActivoId(null);
        setLoading(false);
        if (profileChannel) void supabase.removeChannel(profileChannel);
        return;
      }
      if (event !== "INITIAL_SESSION" && event !== "SIGNED_IN") return;
      window.setTimeout(() => {
        if (active) {
          void recargarPerfiles();
          profileChannel = supabase.channel(`perfiles-${session.user.id}`)
            .on("postgres_changes", { event: "*", schema: "public", table: "perfiles_familiares", filter: `user_id=eq.${session.user.id}` }, () => void recargarPerfiles())
            .subscribe();
        }
      }, 0);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
      if (profileChannel) void supabase.removeChannel(profileChannel);
    };
  }, [recargarPerfiles]);

  // Al iniciar sesión desde el servidor (correo y contraseña) no llega el aviso SIGNED_IN al navegador.
  // Si al cambiar de pantalla todavía no hay perfiles cargados, se vuelven a pedir.
  const pathname = usePathname();
  const perfilesCargados = perfiles.length > 0;
  const ultimaRuta = useRef<string | null>(null);
  useEffect(() => {
    if (ultimaRuta.current === pathname) return;
    const primeraVez = ultimaRuta.current === null;
    ultimaRuta.current = pathname;
    if (primeraVez || perfilesCargados) return;
    void recargarPerfiles();
  }, [pathname, perfilesCargados, recargarPerfiles]);

  const seleccionarPerfil = useCallback((id: string) => {
    if (!perfiles.some((profile) => profile.id === id)) return;
    setPerfilActivoId(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // The selected profile is still active until the page is closed.
    }
  }, [perfiles]);

  const value = useMemo(() => ({
    perfiles,
    perfilActivo: perfiles.find((profile) => profile.id === perfilActivoId) ?? null,
    perfilActivoId,
    loading,
    error,
    seleccionarPerfil,
    recargarPerfiles,
  }), [perfiles, perfilActivoId, loading, error, seleccionarPerfil, recargarPerfiles]);

  return <PerfilContext.Provider value={value}>{children}</PerfilContext.Provider>;
}

export function usePerfilActivo() {
  const value = useContext(PerfilContext);
  if (!value) throw new Error("usePerfilActivo debe usarse dentro de PerfilActivoProvider.");
  return value;
}
