import { beforeEach, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QuoteForm } from "@/components/quotes/quote-form";
import { commercialDraft, parseCommercial, quoteTerms, suggestedValidity } from "@/lib/company/commercial";
import { createQuote, convertQuoteToWorkOrder } from "@/lib/quotes/actions";
import { createWorkOrder } from "@/lib/work-orders/actions";
import { updateCompany } from "@/lib/company/actions";

const db = vi.hoisted(() => ({
  company: { update: vi.fn() },
  client: { findFirst: vi.fn() },
  quote: { create: vi.fn(), count: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
  workOrder: { create: vi.fn() },
  role: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => db, isUniqueViolation: () => false }));
vi.mock("@/lib/auth/guards", () => ({ requireRole: db.role }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error("redirect " + url); } }));

const defaults = { validityDays: 30, payment: "Transferencia", warranty: "Cobertura", thanks: "Gracias", footer: "Taller" };
const company = { commercial: defaults };
beforeEach(() => {
  vi.clearAllMocks();
  db.role.mockResolvedValue({ company: { id: "demo" }, user: { id: "a" } });
  db.client.findFirst.mockResolvedValue({ id: "c", company });
  db.quote.count.mockResolvedValue(0);
  db.quote.create.mockResolvedValue({ id: "q" });
  db.workOrder.create.mockResolvedValue({ id: "p" });
});

function form() {
  const data = new FormData();
  data.set("clientId", "c");
  data.set("companyId", "otra");
  data.set("title", "Cocina");
  return data;
}

it("admite campos vacíos, normaliza saltos y rechaza valores fuera de límites", () => {
  expect(quoteTerms(null)).toBe("");
  expect(suggestedValidity(null)).toBe("");
  const draft = commercialDraft(defaults);
  expect(parseCommercial(draft)).toEqual(defaults);
  expect(parseCommercial({ ...draft, payment: "a\r\nb" })?.payment).toBe("a\nb");
  for (const validityDays of ["-1", "0", "1.5", "366", "abc"]) {
    expect(parseCommercial({ ...draft, validityDays })).toBeNull();
  }
  expect(parseCommercial({ ...draft, footer: "a\nb" })).toBeNull();
  expect(parseCommercial({ ...draft, thanks: "a".repeat(161) })).toBeNull();
});

it("propone una fecha de calendario incluso en cambios de mes y de hora", () => {
  expect(suggestedValidity(1, new Date("2024-02-28T15:00Z"))).toBe("2024-02-29");
  expect(suggestedValidity(30, new Date("2026-12-17T23:30Z"))).toBe("2027-01-17");
  expect(suggestedValidity(1, new Date("2026-03-29T00:30Z"))).toBe("2026-03-30");
  const html = renderToStaticMarkup(createElement(QuoteForm, { clients: [], projects: [],
    initialTerms: quoteTerms(defaults), initialValidity: "2027-01-17" }));
  expect(html).toContain("2027-01-17");
  expect(html).toContain("Transferencia");
  expect(html).toContain("Cobertura");
});

it("solo administración configura los textos de su propia empresa", async () => {
  const data = form();
  data.set("name","Taller");
  data.set("commercial","yes");
  for (const [k,v] of Object.entries(commercialDraft(defaults))) data.set(k,v);
  data.set("footer","f".repeat(121));
  expect(await updateCompany(null,data)).toHaveProperty("error");
  expect(db.company.update).not.toHaveBeenCalled();
  data.set("footer","Taller");
  await updateCompany(null,data);
  expect(db.role).toHaveBeenCalledWith("ADMIN");
  expect(db.company.update).toHaveBeenCalledWith(expect.objectContaining({
    where: {id:"demo"}, data: expect.objectContaining({commercial: {upsert:{create:defaults,update:defaults}}}),
  }));
});

it.each(["", "Condiciones pactadas"])("respeta la edición individual y redirige una sola vez (%s)", async terms => {
  const data = form();
  data.set("terms",terms);
  data.set("footer","ajeno");
  data.set("validUntil",terms ? "2028-02-29" : "");
  await expect(createQuote(null,data)).rejects.toThrow("redirect /presupuestos/q");
  expect(db.quote.create).toHaveBeenCalledTimes(1);
  expect(db.quote.create.mock.calls[0][0].data).toMatchObject({
    companyId:"demo", terms:terms || null, validUntil:terms ? expect.any(Date) : null,
    thanks:defaults.thanks,footer:defaults.footer,
  });
  expect(db.company.update).not.toHaveBeenCalled();
});

it("no crea presupuestos con fecha imposible o textos excesivos", async () => {
  const data = form();
  data.set("validUntil","2027-02-29");
  expect(await createQuote(null,data)).toHaveProperty("error");
  data.set("validUntil","");
  data.set("terms","a".repeat(1501));
  expect(await createQuote(null,data)).toHaveProperty("error");
  expect(db.quote.create).not.toHaveBeenCalled();
});

it("copia únicamente el cierre de la empresa al crear un parte directamente o por conversión", async () => {
  const data = form();
  data.set("quoteId","q");
  db.quote.findFirst.mockResolvedValue({id:"q",clientId:"c",company,lines:[],status:"ACCEPTED"});
  await expect(createWorkOrder(null,data)).rejects.toThrow("redirect /partes/p");
  await expect(convertQuoteToWorkOrder(data)).rejects.toThrow("redirect /partes/p");
  expect(db.workOrder.create).toHaveBeenCalledTimes(2);
  for (const [args] of db.workOrder.create.mock.calls) {
    expect(args.data).toMatchObject({companyId:"demo",thanks:"Gracias",footer:"Taller"});
    expect(args.data).not.toHaveProperty("payment");
  }
});
