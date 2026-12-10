import "server-only";
import { createHash } from "node:crypto";

/**
 * Revisa si la contraseña apareció en filtraciones públicas (Have I Been Pwned) sin enviarla:
 * solo viajan los 5 primeros caracteres de su huella SHA-1 (k-anonimato). Gratis.
 * Si el servicio no responde a tiempo, no bloquea el registro.
 */
export async function contrasenaFiltrada(password: string): Promise<boolean> {
  const huella = createHash("sha1").update(password, "utf8").digest("hex").toUpperCase();
  const prefijo = huella.slice(0, 5), resto = huella.slice(5);
  try {
    const r = await fetch(`https://api.pwnedpasswords.com/range/${prefijo}`, {
      headers: { "Add-Padding": "true", "User-Agent": "MiSalud-app" },
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });
    if (!r.ok) return false;
    const texto = await r.text();
    return texto.split("\n").some((linea) => {
      const [suf, veces] = linea.trim().split(":");
      return suf === resto && Number(veces) > 0;
    });
  } catch {
    return false;
  }
}
