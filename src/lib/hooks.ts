"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";
import type { Cita, Evento, Medicamento, Toma } from "./agenda";

export function useLoad<T>(fn: (sb: SupabaseClient) => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef(fn);
  ref.current = fn;
  const recargar = useCallback(async () => {
    setLoading(true);
    try {
      setData(await ref.current(getSupabase()));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar la información.");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { recargar(); }, [recargar]);
  return { data, loading, error, recargar };
}

export function useAgendaData() {
  return useLoad(async (sb) => {
    const [c, m, t, e] = await Promise.all([
      sb.from("citas").select("*").order("fecha").order("hora"),
      sb.from("medicamentos").select("*").order("nombre"),
      sb.from("tomas").select("*"),
      sb.from("eventos").select("*").order("fecha"),
    ]);
    const err = c.error || m.error || t.error || e.error;
    if (err) throw new Error(err.message);
    return {
      citas: (c.data ?? []) as Cita[],
      meds: (m.data ?? []) as Medicamento[],
      tomas: (t.data ?? []) as Toma[],
      eventos: (e.data ?? []) as Evento[],
    };
  });
}

export function useUsuario() {
  return useLoad(async (sb) => {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return null;
    const { data, error } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
    if (error) throw new Error(error.message);
    return { user, perfil: data as Record<string, any> | null };
  });
}
