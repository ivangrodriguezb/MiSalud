import { ImageResponse } from "next/og";

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size: requestedSize } = await params;
  const size = Number(requestedSize);
  if (size !== 192 && size !== 512) return new Response("Not found", { status: 404 });

  return new ImageResponse(
    <div
      style={{
        alignItems: "center",
        background: "#19351f",
        display: "flex",
        height: "100%",
        justifyContent: "center",
        width: "100%",
      }}
    >
      <div
        style={{
          alignItems: "center",
          background: "#acf52f",
          borderRadius: "30%",
          color: "#19351f",
          display: "flex",
          fontSize: size * 0.3,
          fontWeight: 800,
          height: "72%",
          justifyContent: "center",
          letterSpacing: "-0.08em",
          width: "72%",
        }}
      >
        MS
      </div>
    </div>,
    { width: size, height: size }
  );
}
