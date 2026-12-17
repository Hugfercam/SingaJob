import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import { QuoteActions } from "@/components/quotes/quote-actions";
import { PdfActions } from "@/components/work-orders/pdf-actions";
import { albaranEmail, quoteEmail } from "@/lib/email/templates";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const company = { companyName: "Taller <demo>", clientName: "Cliente & equipo" };

it("identifica el emisor y escapa los datos del presupuesto una sola vez", () => {
  const { html } = quoteEmail({
    ...company, number: "A&B", title: "<Cocina>", total: "123,45 €", validUntil: null,
  });
  expect(html).toContain("Taller &lt;demo&gt;");
  expect(html).toContain("Presupuesto A&amp;B");
  expect(html).not.toContain("&amp;amp;");
  expect(html).toContain("&lt;Cocina&gt;");
  expect(html).toContain("123,45 €");
  expect(html).not.toMatch(/Válido hasta|te ha invitado/);
});

it("no promete adjuntos opcionales ni explica una invitación en el albarán", () => {
  const { html, text } = albaranEmail({ ...company, date: new Date(), workOrderTitle: "Revisión" });
  expect(html + text).not.toMatch(/firmas|ubicación|fotos|te ha invitado/);
  expect(html).toContain("PDF adjunto");
});

it("permite descargar un presupuesto cerrado sin ofrecer envío", () => {
  const html = renderToStaticMarkup(createElement(QuoteActions, {
    quoteId: "demo", clientEmail: "demo@example.org", disabled: true,
  }));
  expect(html).toContain("/api/presupuestos/demo/pdf");
  expect(html).not.toContain("Enviar");
});

it("explica cómo obtener el albarán sin correo y conserva compartir", () => {
  const html = renderToStaticMarkup(createElement(PdfActions, { workOrderId: "demo", title: "Obra" }));
  expect(html).toContain("/api/partes/demo/pdf");
  expect(html).toContain("Falta el correo");
  expect(html).toContain("Compartir");
  expect(html).not.toContain("<dialog");
});

it("muestra la dirección en la confirmación de envío", () => {
  const html = renderToStaticMarkup(createElement(PdfActions, {
    workOrderId: "demo", title: "Obra", clientEmail: "demo@example.org",
  }));
  expect(html).toMatch(/<dialog.*demo@example.org.*Enviar PDF/);
});
