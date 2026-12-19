import type { OpportunityStage } from "@/lib/generated/prisma/client";

export const stageLabels = {
  POTENTIAL: "Potencial", CONTACTED: "Contactado", QUOTED: "Presupuestado",
  NEGOTIATING: "Negociación", WON: "Ganado", LOST: "Perdido",
} satisfies Record<OpportunityStage, string>;

export const stages = Object.keys(stageLabels) as OpportunityStage[];

export function isStage(value: string): value is OpportunityStage {
  return Object.hasOwn(stageLabels, value);
}

export type Deal = {
  id: string;
  version: number;
  clientId: string;
  title: string;
  stage: OpportunityStage;
  estimateCents: number | null;
  quoteId: string | null;
};

export type Pipeline = {
  deals: Deal[];
  clients: { id: string; name: string }[];
  quotes: { id: string; clientId: string; number: string; title: string; totalCents: number }[];
};

export function groupDeals({ deals, quotes, clients }: Pipeline) {
  const names = new Map(clients.map(c => [c.id, c.name]));
  const prices = new Map(quotes.map(q => [q.id, q]));
  return stages.map(stage => {
    const cards = deals.filter(d => d.stage === stage).map(d => {
      const quote = d.quoteId ? prices.get(d.quoteId) : undefined;
      return { ...d, name: names.get(d.clientId), quote, cents: quote?.totalCents ?? d.estimateCents };
    });
    const total = cards.reduce((sum, d) => sum + (d.cents ?? 0), 0);
    return { stage, cards, total, open: stage !== "WON" && stage !== "LOST" };
  });
}
