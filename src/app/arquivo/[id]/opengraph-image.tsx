import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";

export const alt = "Edição do IA News";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Imagem de compartilhamento da edição: o título, no mesmo modelo de leitura do site. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const edition = await prisma.newsletter
    .findFirst({
      where: {
        ...(/^\d{1,6}$/.test(id) ? { editionNumber: Number(id) } : { id }),
        status: "sent",
        isPublished: true,
      },
      select: { subject: true },
    })
    .catch(() => null);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#ffffff",
          color: "#1a1a1a",
        }}
      >
        <div style={{ fontSize: 36, fontWeight: 700 }}>IA News</div>
        <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.15 }}>
          {(edition?.subject ?? "Notícias sobre IA para quem não tem tempo de acompanhar").slice(0, 110)}
        </div>
        <div style={{ fontSize: 30, color: "#6b6b6b" }}>
          Notícias sobre IA para quem não tem tempo de acompanhar · ianews.cc
        </div>
      </div>
    ),
    size
  );
}
