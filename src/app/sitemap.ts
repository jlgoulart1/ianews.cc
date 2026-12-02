import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const revalidate = 3600;

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.ianews.cc").replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const editions = await prisma.newsletter
    .findMany({
      where: { status: "sent", isPublished: true },
      orderBy: { sentAt: "desc" },
      select: { id: true, editionNumber: true, sentAt: true },
      take: 2000,
    })
    .catch(() => []);

  return [
    { url: SITE, changeFrequency: "daily", priority: 1 },
    { url: `${SITE}/arquivo`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE}/anuncie`, changeFrequency: "monthly", priority: 0.3 },
    ...editions.map((edition) => ({
      url: `${SITE}/arquivo/${edition.editionNumber ?? edition.id}`,
      lastModified: edition.sentAt ?? undefined,
      priority: 0.6,
    })),
  ];
}
