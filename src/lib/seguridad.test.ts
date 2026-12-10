import { describe, expect, it } from "vitest";
import type { NextRequest } from "next/server";
import { codificar, decodificar, icsDe, enlacesGoogle, type Recordatorio } from "./compartir";
import { passwordProblem, PASSWORD_MIN_LENGTH } from "./password-policy";
import { isSameOrigin } from "./server-security";

const base: Recordatorio = { t: "cita", n: "Cita de control", f: "2026-12-10", h: ["09:00"] };
const pedido = (url: string, headers: Record<string, string>) =>
  ({ url, headers: new Headers(headers) }) as unknown as NextRequest;

describe("Enlaces compartidos: no aceptan datos manipulados", () => {
  it("rechaza texto basura, base64 roto y enlaces gigantes", () => {
    expect(decodificar(null)).toBeNull();
    expect(decodificar("%%%")).toBeNull();
    expect(decodificar("eyJ0IjoiY2l0YSJ9")).toBeNull(); // JSON incompleto
    expect(decodificar("A".repeat(5000))).toBeNull();
  });
  it("rechaza tipos, fechas y horas inválidas", () => {
    expect(decodificar(codificar({ ...base, t: "admin" as "cita" }))).toBeNull();
    expect(decodificar(codificar({ ...base, f: "2026-12-10'; drop table citas;--" }))).toBeNull();
    expect(decodificar(codificar({ ...base, h: ["25:99<script>"] }))).toBeNull();
    expect(decodificar(codificar({ ...base, h: [] }))).toBeNull();
  });
  it("recorta textos largos y limita a 8 horarios", () => {
    const r = decodificar(codificar({ ...base, n: "x".repeat(500), h: Array(20).fill("08:00") }))!;
    expect(r.n.length).toBeLessThanOrEqual(80);
    expect(r.h.length).toBe(8);
  });
  it("ignora campos extra que alguien meta en el enlace", () => {
    const r = decodificar(codificar({ ...base, admin: true } as Recordatorio)) as Record<string, unknown>;
    expect(r.admin).toBeUndefined();
  });
});

describe("Archivo de calendario: no se puede inyectar contenido", () => {
  it("un salto de línea en el nombre no crea campos nuevos", () => {
    const ics = icsDe({ ...base, n: "Cita\r\nATTENDEE:mailto:atacante@x.com\r\nURL:https://malo" });
    expect(ics).not.toMatch(/\r\nATTENDEE:/);
    expect(ics).not.toMatch(/\r\nURL:/);
  });
  it("los enlaces de Google Calendar siempre van a calendar.google.com", () => {
    for (const g of enlacesGoogle({ ...base, n: "x\" onerror=alert(1)" })) expect(new URL(g.url).hostname).toBe("calendar.google.com");
  });
});

describe("Contraseñas", () => {
  it(`exige mínimo ${PASSWORD_MIN_LENGTH} caracteres y rechaza las comunes`, () => {
    expect(passwordProblem("123")).not.toBeNull();
    expect(passwordProblem("password123")).not.toBeNull();
    expect(passwordProblem("Barranca-Salud-2026!")).toBeNull();
  });
});

describe("Protección contra pedidos desde otros sitios (CSRF)", () => {
  it("acepta solo pedidos del mismo sitio", () => {
    expect(isSameOrigin(pedido("https://misalud.app/api/x", { origin: "https://misalud.app" }))).toBe(true);
    expect(isSameOrigin(pedido("https://misalud.app/api/x", { origin: "https://sitio-malo.com" }))).toBe(false);
    expect(isSameOrigin(pedido("https://misalud.app/api/x", {}))).toBe(false);
    expect(isSameOrigin(pedido("https://misalud.app/api/x", { origin: "https://misalud.app", "sec-fetch-site": "cross-site" }))).toBe(false);
  });
});
