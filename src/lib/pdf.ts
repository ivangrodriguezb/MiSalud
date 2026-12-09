// Genera PDF directamente en el celular o computador (funciona también en la app instalada en iPhone).
import type { PerfilFamiliar } from "@/lib/active-profile";
import type { Cita, Medicamento, Medicion } from "@/lib/agenda";
import { INDICADORES, medicionTexto } from "@/lib/agenda";
import { edad, estadoCita, fechaCorta, fechaHora, fechaLarga, hhmm, hoy } from "@/lib/format";

const BOSQUE: [number, number, number] = [25, 53, 31];
const LIMA: [number, number, number] = [172, 245, 47];
const ROJO: [number, number, number] = [141, 38, 53];
const GRIS: [number, number, number] = [63, 84, 70];

async function crear() {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  return { doc: new jsPDF({ unit: "mm", format: "a4" }), autoTable };
}

function guardar(doc: { output: (t: "blob") => Blob }, nombre: string) {
  const blob = doc.output("blob");
  const file = new File([blob], nombre, { type: "application/pdf" });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  // En celulares, el menú de compartir permite "Guardar en Archivos" o enviarlo por WhatsApp.
  if (nav.canShare?.({ files: [file] }) && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
    return navigator.share({ files: [file], title: nombre }).catch(() => descargar(blob, nombre));
  }
  descargar(blob, nombre);
}

function descargar(blob: Blob, nombre: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const archivo = (base: string, nombre: string) => `${base}-${nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase()}.pdf`;

export async function pdfFicha(p: PerfilFamiliar, meds: Medicamento[], qrDataUrl?: string) {
  const { doc } = await crear();
  const W = 210;
  doc.setFillColor(...ROJO); doc.rect(0, 0, W, 30, "F");
  doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(11);
  doc.text("FICHA DE EMERGENCIA · MI SALUD", 15, 12);
  doc.setFontSize(22); doc.text(p.nombre, 15, 23);
  let y = 42;
  const campo = (t: string, v: string, alerta = false) => {
    const lineas = doc.splitTextToSize(v || "No registrado", W - 30);
    const alto = 10 + lineas.length * 7;
    if (alerta) { doc.setFillColor(251, 227, 229); } else { doc.setFillColor(245, 248, 238); }
    doc.roundedRect(15, y - 6, W - 30, alto, 3, 3, "F");
    doc.setTextColor(...GRIS); doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.text(t.toUpperCase(), 20, y);
    doc.setTextColor(20, 38, 26); doc.setFont("helvetica", "normal"); doc.setFontSize(15); doc.text(lineas, 20, y + 8);
    y += alto + 5;
  };
  campo("Nacimiento", edad(p.fecha_nacimiento));
  campo("Grupo sanguíneo", p.grupo_sanguineo || "—");
  campo("Alergias", p.alergias || "No registradas", true);
  campo("Condiciones", p.condiciones || "No registradas");
  campo("Medicamentos actuales", meds.length ? meds.map((m) => `${m.nombre} ${m.dosis ?? ""} ${m.unidad}`.trim()).join(" · ") : "Ninguno registrado");
  campo("Contacto de emergencia", p.contacto_emergencia || "No registrado");
  if (qrDataUrl) {
    doc.addImage(qrDataUrl, "PNG", 15, y, 40, 40);
    doc.setTextColor(...GRIS); doc.setFontSize(10);
    doc.text(doc.splitTextToSize("Escanea el código con la cámara del celular para leer esta ficha.", 120), 60, y + 18);
    y += 46;
  }
  doc.setFontSize(9); doc.setTextColor(...GRIS);
  doc.text(`Generada el ${fechaLarga(hoy())} con Mi Salud.`, 15, 287);
  await guardar(doc, archivo("ficha-emergencia", p.nombre));
}

export async function pdfResumen(p: PerfilFamiliar, meds: Medicamento[], mediciones: Medicion[], citas: Cita[], omitidas: number) {
  const { doc, autoTable } = await crear();
  const W = 210;
  doc.setFillColor(...BOSQUE); doc.rect(0, 0, W, 32, "F");
  doc.setFillColor(...LIMA); doc.rect(0, 32, W, 2, "F");
  doc.setTextColor(172, 245, 47); doc.setFont("helvetica", "bold"); doc.setFontSize(10);
  doc.text("RESUMEN DE SALUD · MI SALUD", 15, 11);
  doc.setTextColor(255, 255, 255); doc.setFontSize(20); doc.text(p.nombre, 15, 21);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10);
  doc.text(`Nacimiento: ${edad(p.fecha_nacimiento)}  ·  Grupo sanguíneo: ${p.grupo_sanguineo || "—"}  ·  Generado: ${fechaLarga(hoy())}`, 15, 28);
  let y = 44;
  const titulo = (t: string) => { doc.setTextColor(...BOSQUE); doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.text(t, 15, y); y += 3; };
  const estilo = { headStyles: { fillColor: [242, 251, 226] as [number, number, number], textColor: BOSQUE, fontStyle: "bold" as const }, styles: { fontSize: 10, cellPadding: 2.5 }, margin: { left: 15, right: 15 } };
  const fin = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  titulo("Antecedentes");
  autoTable(doc, { ...estilo, startY: y, head: [["Alergias", "Condiciones", "Cirugías"]], body: [[p.alergias || "No registradas", p.condiciones || "No registradas", p.cirugias || "No registradas"]] });
  y = fin();
  titulo("Medicamentos actuales");
  autoTable(doc, { ...estilo, startY: y, head: [["Medicamento", "Dosis", "Horario", "Desde"]],
    body: meds.length ? meds.map((m) => [m.nombre, `${m.dosis ?? ""} ${m.unidad}`, (m.horarios ?? []).map(hhmm).join(", "), fechaCorta(m.fecha_inicio)]) : [["Ninguno registrado", "", "", ""]] });
  y = fin();
  if (omitidas > 0) { doc.setTextColor(138, 75, 0); doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.text(`Dosis omitidas en los últimos 30 días: ${omitidas}`, 15, y - 5); y += 3; }
  titulo("Mediciones (últimos 90 días)");
  const tipos = Object.keys(INDICADORES).filter((t) => mediciones.some((m) => m.tipo === t));
  autoTable(doc, { ...estilo, startY: y, head: [["Indicador", "Último valor", "Fecha", "Registros"]],
    body: tipos.length ? tipos.map((t) => { const l = mediciones.filter((m) => m.tipo === t); return [INDICADORES[t].nombre, medicionTexto(l[0]), fechaHora(l[0].medido_en), String(l.length)]; }) : [["Sin mediciones registradas", "", "", ""]] });
  y = fin();
  titulo("Citas");
  autoTable(doc, { ...estilo, startY: y, head: [["Fecha", "Motivo", "Profesional", "Estado"]],
    body: citas.length ? citas.map((c) => [`${fechaCorta(c.fecha)} ${hhmm(c.hora)}`, c.motivo || "Cita médica", c.medico, estadoCita[c.estado] ?? c.estado]) : [["Sin citas registradas", "", "", ""]] });
  doc.setFontSize(8); doc.setTextColor(...GRIS);
  doc.text("Información registrada por la persona usuaria en Mi Salud. No reemplaza la historia clínica oficial.", 15, 290);
  await guardar(doc, archivo("resumen-medico", p.nombre));
}
