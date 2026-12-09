import { redirect } from "next/navigation";

// La antelación de los avisos ahora se configura en un solo lugar.
export default function Preferencias() {
  redirect("/perfil/notificaciones");
}
