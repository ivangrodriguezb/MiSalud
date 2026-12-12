"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";
import type { Cita, Evento, Medicamento, Toma } from "./agenda";
import { usePerfilActivo } from "./active-profile";

export function useLoad<T>(fn: (sb: SupabaseClient) => Promise<T>, key = "") {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dataKey, setDataKey] = useState<string | null>(null);
  const ref = useRef(fn);
  const keyRef = useRef(key);
  const requestId = useRef(0);
  useEffect(() => {
    ref.current = fn;
    keyRef.current = key;
  }, [fn, key]);
  const recargar = useCallback(async () => {
    const currentRequest = ++requestId.current;
    const requestKey = keyRef.current;
    setLoading(true);
    try {
      const nextData = await ref.current(getSupabase());
      if (currentRequest !== requestId.current) return;
      setData(nextData);
      setDataKey(requestKey);
      setError(null);
    } catch (e) {
      if (currentRequest !== requestId.current) return;
      setData(null);
      setDataKey(requestKey);
      setError(e instanceof Error ? e.message : "No se pudo cargar la información.");
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => active ? recargar() : undefined);
    return () => { active = false; };
  }, [recargar, key]);
  const currentData = dataKey === key ? data : null;
  return {
    data: currentData,
    loading: loading || dataKey !== key,
    error: dataKey === key ? error : null,
    recargar,
  };
}

export function useAgendaData() {
  const { perfilActivoId, loading: profilesLoading, error: profilesError } = usePerfilActivo();
  const result = useLoad(async (sb) => {
    if (!perfilActivoId) return { citas: [], meds: [], tomas: [], eventos: [] };
    const [c, m, t, e] = await Promise.all([
      sb.from("citas").select("*").eq("perfil_id", perfilActivoId).order("fecha").order("hora"),
      sb.from("medicamentos").select("*").eq("perfil_id", perfilActivoId).order("nombre"),
      sb.from("tomas").select("*").eq("perfil_id", perfilActivoId),
      sb.from("eventos").select("*").eq("perfil_id", perfilActivoId).order("fecha"),
    ]);
    const err = c.error || m.error || t.error || e.error;
    if (err) throw new Error(err.message);
    return {
      citas: (c.data ?? []) as Cita[],
      meds: (m.data ?? []) as Medicamento[],
      tomas: (t.data ?? []) as Toma[],
      eventos: (e.data ?? []) as Evento[],
    };
  }, perfilActivoId ?? "sin-perfil");
  useEffect(() => {
    if (!perfilActivoId) return;
    const sb = getSupabase();
    const channel = sb.channel(`agenda-${perfilActivoId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "citas", filter: `perfil_id=eq.${perfilActivoId}` }, () => void result.recargar())
      .on("postgres_changes", { event: "*", schema: "public", table: "medicamentos", filter: `perfil_id=eq.${perfilActivoId}` }, () => void result.recargar())
      .on("postgres_changes", { event: "*", schema: "public", table: "tomas", filter: `perfil_id=eq.${perfilActivoId}` }, () => void result.recargar())
      .on("postgres_changes", { event: "*", schema: "public", table: "eventos", filter: `perfil_id=eq.${perfilActivoId}` }, () => void result.recargar())
      .on("postgres_changes", { event: "*", schema: "public", table: "mediciones", filter: `perfil_id=eq.${perfilActivoId}` }, () => void result.recargar())
      .subscribe();
    return () => { void sb.removeChannel(channel); };
  }, [perfilActivoId, result.recargar]);
  return {
    ...result,
    loading: profilesLoading || result.loading,
    error: profilesError ?? result.error,
  };
}

/** Agenda de TODA la familia: citas, medicamentos, tomas y eventos de todos los perfiles de la cuenta. */
export function useAgendaFamilia() {
  const result = useLoad(async (sb) => {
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
  }, "familia");
  useEffect(() => {
    const sb = getSupabase();
    let canal: ReturnType<typeof sb.channel> | null = null;
    let vivo = true;
    sb.auth.getSession().then(({ data }) => {
      const uid = data.session?.user.id;
      if (!uid || !vivo) return;
      canal = sb.channel(`agenda-familia-${uid}`);
      for (const tabla of ["citas", "medicamentos", "tomas", "eventos"]) {
        canal.on("postgres_changes", { event: "*", schema: "public", table: tabla, filter: `user_id=eq.${uid}` }, () => void result.recargar());
      }
      canal.subscribe();
    }).catch(() => {});
    return () => { vivo = false; if (canal) void sb.removeChannel(canal); };
  }, [result.recargar]);
  return result;
}

export function useUsuario() {
  return useLoad(async (sb) => {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return null;
    const { data, error } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
    if (error) throw new Error(error.message);
    return { user, perfil: data as PerfilUsuario | null };
  });
}

export type PerfilUsuario = {
  nombre: string;
  email: string | null;
  fecha_nacimiento: string | null;
  grupo_sanguineo: string | null;
  contacto_emergencia_nombre: string | null;
  contacto_emergencia_telefono: string | null;
  alergias: string | null;
  condiciones: string | null;
  cirugias: string | null;
};
