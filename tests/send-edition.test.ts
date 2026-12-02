import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  newsletter: { findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
  news: { findMany: vi.fn() },
  subscriber: { findMany: vi.fn() },
  delivery: { findMany: vi.fn(), createMany: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { sendEdition, SendEditionError } from "@/lib/send-edition";

const updatedAt = new Date("2026-11-11T10:00:00Z");
const edition = { id: "e1", subject: "Assunto", status: "draft", sentAt: null, editionNumber: 2, updatedAt };
const newsItem = {
  id: "n1",
  title: "T",
  originalUrl: "https://x.com",
  source: "S",
  summary: "R",
  whyItMatters: null,
  publishedAt: new Date(),
};

beforeEach(() => {
  vi.clearAllMocks();
  db.newsletter.findUnique.mockResolvedValue(edition);
  db.newsletter.updateMany.mockResolvedValue({ count: 1 });
  db.newsletter.update.mockResolvedValue({});
  db.news.findMany.mockResolvedValue([newsItem]);
  db.delivery.findMany.mockResolvedValue([]);
  db.delivery.createMany.mockResolvedValue({ count: 0 });
  db.subscriber.findMany.mockResolvedValue(
    Array.from({ length: 250 }, (_, i) => ({ email: `u${i}@x.com` }))
  );
});

describe("sendEdition", () => {
  it("envia para todos e marca como enviada e publicada", async () => {
    const result = await sendEdition("e1");
    expect(result).toEqual({ sent: 250, failed: 0, newsCount: 1 });
    expect(db.newsletter.updateMany).toHaveBeenCalledWith({
      where: { id: "e1", status: "draft", updatedAt },
      data: { status: "sending" },
    });
    // Um registro por assinante, em três lotes
    expect(db.delivery.createMany).toHaveBeenCalledTimes(3);
    expect(db.newsletter.update).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "sent", isPublished: true, newsCount: 1 }),
      })
    );
  });

  it("recusa edição já enviada ou em envio", async () => {
    db.newsletter.findUnique.mockResolvedValue({ ...edition, status: "sent" });
    await expect(sendEdition("e1")).rejects.toThrow("já foi enviada");
    db.newsletter.findUnique.mockResolvedValue({ ...edition, status: "sending", updatedAt: new Date() });
    await expect(sendEdition("e1")).rejects.toThrow(SendEditionError);
    expect(db.newsletter.updateMany).not.toHaveBeenCalled();
  });

  it("recusa edição sem notícias ou sem assinantes", async () => {
    db.news.findMany.mockResolvedValue([]);
    await expect(sendEdition("e1")).rejects.toThrow("não tem notícias");
    db.news.findMany.mockResolvedValue([newsItem]);
    db.subscriber.findMany.mockResolvedValue([]);
    await expect(sendEdition("e1")).rejects.toThrow("Nenhum assinante confirmado");
    expect(db.subscriber.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { active: true, confirmedAt: { not: null } } })
    );
  });

  it("retoma envio parado e só manda para quem ainda não recebeu", async () => {
    db.newsletter.findUnique.mockResolvedValue({ ...edition, status: "sending" });
    db.delivery.findMany.mockResolvedValue(Array.from({ length: 200 }, (_, i) => ({ email: `u${i}@x.com` })));
    const result = await sendEdition("e1");
    expect(result.sent).toBe(50);
    const rows = db.delivery.createMany.mock.calls.flatMap((call) => call[0].data);
    expect(rows.map((r: { email: string }) => r.email)).toEqual(
      Array.from({ length: 50 }, (_, i) => `u${200 + i}@x.com`)
    );
    expect(db.newsletter.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "sent" }) })
    );
  });

  it("não envia se outro processo pegou a trava", async () => {
    db.newsletter.updateMany.mockResolvedValue({ count: 0 });
    await expect(sendEdition("e1")).rejects.toMatchObject({ status: 409 });
    expect(db.newsletter.update).not.toHaveBeenCalled();
  });
});
