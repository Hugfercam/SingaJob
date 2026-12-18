import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST as quote } from "@/app/api/presupuestos/[id]/enviar/route";
import { POST as order } from "@/app/api/partes/[id]/enviar/route";
import { quoteEmail } from "@/lib/email/templates";
import { readDocumentNote } from "@/lib/email/document-note";

const f = vi.hoisted(() => ({
  fetch: vi.fn(), buildQuote: vi.fn(), buildAlbaran: vi.fn(), update: vi.fn(),
  render: vi.fn(), actor: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ getPrisma: () => ({quote: {updateMany: f.update}}) }));
vi.mock("@/lib/api/auth", async original => ({...await original<typeof import("@/lib/api/auth")>(), getActor: f.actor}));
vi.mock("@/lib/pdf/render", () => ({renderQuote:f.render, renderAlbaran:f.render}));
vi.mock("@/lib/pdf/quote-build", () => ({buildQuote:f.buildQuote}));
vi.mock("@/lib/pdf/build", () => ({buildAlbaran:f.buildAlbaran}));

const logo = Buffer.from("89504e470d0a1a0a","hex");
const data = {
  title:"Reforma", companyName:"Taller <demo>", companyPhone:"600 000 000",
  companyAddress:"Calle A & B", thanks:"Gracias <equipo>", footer:"Firma de prueba",
  number:"P01", total:"100,00 €", validUntil:null, documentDate:new Date("2026-01-02T12:00Z"),
  brand:{primary:"#FFFFCC",secondary:"#AB1234",logo},
};
const built = {data, clientEmail:"cliente@example.org", clientName:"Ficticio", fileName:"ejemplo.pdf"};
const context = {params:Promise.resolve({id:"demo"})};
const request = (note?: string) => new Request("https://example.org/enviar", {
  method:"POST", headers:{"Content-Type":"application/json"},
  body:note === undefined ? undefined : JSON.stringify({note, to:"otro@example.org", companyName:"Otra"}),
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("RESEND_API_KEY","test");
  vi.stubEnv("EMAIL_FROM","Prueba <documentos@example.org>");
  vi.stubEnv("EMAIL_REPLY_TO","oficina@example.org");
  vi.stubGlobal("fetch",f.fetch);
  f.fetch.mockResolvedValue(Response.json({id:"test"}));
  f.actor.mockResolvedValue({role:"ADMIN",userId:"u",companyId:"a"});
  f.render.mockResolvedValue(Buffer.from("pdf-original"));
  f.buildQuote.mockResolvedValue({...built,status:"DRAFT"});
  f.buildAlbaran.mockResolvedValue({...built,status:"COMPLETED"});
});
afterEach(() => {vi.unstubAllEnvs();vi.unstubAllGlobals();});

it.each([quote,order])("envía la misma marca en el PDF y el mensaje sin modificar el destinatario",async send=>{
  const response = await send(request("Una nota\n<script>"),context);
  expect(response.status).toBe(200);
  expect(f.fetch).toHaveBeenCalledTimes(1);
  const payload = JSON.parse(f.fetch.mock.calls[0][1].body);
  expect(payload).toMatchObject({
    from:"Prueba <documentos@example.org>",reply_to:"oficina@example.org",to:[built.clientEmail],
    attachments:[{filename:built.fileName,content:Buffer.from("pdf-original").toString("base64")},
      {content_id:"logo-empresa",content:logo.toString("base64"),content_type:"image/png"}],
  });
  expect(payload.html).toContain("cid:logo-empresa");
  expect(payload.html).toContain("Una nota<br>&lt;script&gt;");
  expect(payload.html).toContain("Calle A &amp; B");
  expect(payload.html).toContain("#AB1234");
  expect(payload.html).toContain("color:#000000");
  expect(payload.html).not.toMatch(/<script>|SignaJob|https?:|data:image/);
  expect(payload.text).toContain("Gracias <equipo>");
  expect(payload.text).toContain("Firma de prueba");
  expect(payload.text).toContain("600 000 000");
  expect(f.render).toHaveBeenCalledWith(data);
  expect(f.update).toHaveBeenCalledTimes(send === quote ? 1 : 0);
});

it("mantiene los envíos anteriores y las empresas sin marca ni datos opcionales",async()=>{
  f.buildAlbaran.mockResolvedValue({...built,status:"COMPLETED",data:{...data,brand:null,companyPhone:null,companyAddress:null,thanks:null,footer:null}});
  expect((await order(request(),context)).status).toBe(200);
  const payload = JSON.parse(f.fetch.mock.calls[0][1].body);
  expect(payload.attachments).toHaveLength(1);
  expect(payload.html).not.toMatch(/cid:|<img|Firma de prueba|Tel\.|null|undefined/);
  expect(payload.text).toContain("Taller <demo>");
});

it("rechaza mensajes excesivos o mal formados antes de preparar el documento",async()=>{
  expect(await readDocumentNote(request("x".repeat(5000)))).toBeNull();
  expect(await readDocumentNote(request("x".repeat(600)))).toHaveLength(600);
  expect((await quote(request("x".repeat(601)),context)).status).toBe(400);
  expect((await order(new Request("https://example.org",{method:"POST",body:"{"}),context)).status).toBe(400);
  expect(f.fetch).not.toHaveBeenCalled();
  expect(f.render).not.toHaveBeenCalled();
});

it("no marca enviado si el proveedor rechaza el mensaje",async()=>{
  f.fetch.mockResolvedValue(new Response("error",{status:422}));
  expect((await quote(request(),context)).status).toBe(502);
  expect(f.update).not.toHaveBeenCalled();
  expect(f.fetch).toHaveBeenCalledTimes(1);
});

it("descarta colores no válidos y evita saltos de línea en el asunto",()=>{
  const content = quoteEmail({...data,clientName:"Demo",title:"A\r\nB",brand:{...data.brand,primary:"red;display:none"}});
  expect(content.html).not.toContain("red;display:none");
  expect(content.subject).not.toMatch(/[\r\n]/);
  expect(content.inline).toBeUndefined();
});
