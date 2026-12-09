import { describe, expect, it } from "vitest";
import { agendaDelDia, dosisDelDia, semanaDe, type Cita, type Evento, type Medicamento, type Toma } from "./agenda";

const medicamento = (overrides: Partial<Medicamento> = {}): Medicamento => ({
  id: "med-1",
  nombre: "Medicamento de prueba",
  dosis: 1,
  unidad: "mg",
  frecuencia: "Diaria",
  horarios: ["20:00", "08:00"],
  fecha_inicio: "2026-06-01",
  fecha_fin: null,
  medico: null,
  cantidad: null,
  instrucciones: null,
  observaciones: null,
  recordatorio: "En el momento",
  activo: true,
  ...overrides,
});

describe("dosisDelDia", () => {
  it("ordena las horas y conserva el estado registrado de cada toma", () => {
    const tomas: Toma[] = [
      { id: "toma-1", medicamento_id: "med-1", fecha: "2026-06-10", hora: "20:00:00", estado: "omitida" },
    ];

    expect(dosisDelDia([medicamento()], tomas, "2026-06-10").map(({ hora, estado }) => [hora, estado])).toEqual([
      ["08:00", "pendiente"],
      ["20:00", "omitida"],
    ]);
  });

  it("excluye tratamientos inactivos o fuera de su intervalo", () => {
    const meds = [
      medicamento({ id: "inactive", activo: false }),
      medicamento({ id: "not-started", fecha_inicio: "2026-06-11" }),
      medicamento({ id: "finished", fecha_fin: "2026-06-09" }),
    ];

    expect(dosisDelDia(meds, [], "2026-06-10")).toEqual([]);
  });
});

describe("agendaDelDia", () => {
  it("omite citas canceladas y combina citas, dosis y eventos por hora", () => {
    const citas: Cita[] = [
      { id: "cita-cancelada", medico: "Médico", especialidad: null, institucion: null, direccion: null, fecha: "2026-06-10", hora: "07:00", motivo: null, observaciones: null, estado: "cancelada", recordatorio: "", resultados: null, indicaciones: null },
      { id: "cita-1", medico: "Médica", especialidad: null, institucion: null, direccion: null, fecha: "2026-06-10", hora: "09:00", motivo: "Control", observaciones: null, estado: "programada", recordatorio: "", resultados: null, indicaciones: null },
    ];
    const eventos: Evento[] = [
      { id: "evento-1", titulo: "Examen", detalle: null, tipo: "Examen", fecha: "2026-06-10", hora: "07:30" },
    ];

    expect(agendaDelDia("2026-06-10", citas, [medicamento({ horarios: ["08:00"] })], [], eventos).map(({ hora, tipo }) => [hora, tipo])).toEqual([
      ["07:30", "Examen"],
      ["08:00", "Medicamento"],
      ["09:00", "Cita"],
    ]);
  });
});

describe("semanaDe", () => {
  it("devuelve siempre lunes a domingo incluso si la fecha cae al final de semana", () => {
    expect(semanaDe("2026-06-14")).toEqual([
      "2026-06-08",
      "2026-06-09",
      "2026-06-10",
      "2026-06-11",
      "2026-06-12",
      "2026-06-13",
      "2026-06-14",
    ]);
  });
});
