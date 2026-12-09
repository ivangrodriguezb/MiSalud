import { ImageResponse } from "next/og";

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size: requestedSize } = await params;
  const size = Number(requestedSize);
  if (size !== 192 && size !== 512) return new Response("Not found", { status: 404 });

  // Logo de Mi Salud: corazón con línea de pulso, en lima sobre verde bosque.
  return new ImageResponse(
    <div style={{ alignItems: "center", background: "linear-gradient(135deg, #1f6b3f 0%, #19351f 70%)", display: "flex", height: "100%", justifyContent: "center", width: "100%" }}>
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="none" stroke="#acf52f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        <path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27" stroke="#ffe46a" />
      </svg>
    </div>,
    { width: size, height: size }
  );
}
