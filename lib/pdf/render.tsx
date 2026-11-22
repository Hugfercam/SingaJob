import { renderToBuffer } from "@react-pdf/renderer";

import { AlbaranDocument } from "./albaran";
import type { AlbaranData } from "./albaran";
import { QuoteDocument } from "./quote";
import type { QuotePdfData } from "./quote";

export type { AlbaranData, QuotePdfData };

/** El PDF se renderiza en servidor, sin navegador ni Chrome. */
export async function renderAlbaran(data: AlbaranData): Promise<Buffer> {
  return renderToBuffer(<AlbaranDocument data={data} />);
}
/** Presupuesto en PDF, mismo servidor y misma técnica que el albarán. */
export async function renderQuote(data: QuotePdfData): Promise<Buffer> {
  return renderToBuffer(<QuoteDocument data={data} />);
}
