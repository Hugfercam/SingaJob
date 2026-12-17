import { Document, Page, Text, View } from "@react-pdf/renderer";
import { date, Footer, Heading, Lines, navy, styles, time } from "./document-layout";

export type QuotePdfData = {
  companyName: string;
  companyCif: string | null;
  companyAddress: string | null;
  companyPhone: string | null;
  number: string;
  title: string;
  date: Date;
  validUntil: Date | null;
  clientName: string;
  clientAddress: string | null;
  clientNif: string | null;
  projectName: string | null;
  lines: {
    description: string;
    kind: string;
    quantity: string;
    unitPrice: string;
    total: string;
  }[];
  subtotal: string;
  taxRate: number;
  tax: string;
  total: string;
  notes: string | null;
  terms: string | null;
  generatedAt: Date;
};

export function QuoteDocument({ data }: { data: QuotePdfData }) {
  return (
    <Document title={`Presupuesto ${data.number} — ${data.title}`} author={data.companyName}>
      <Page size="A4" style={styles.page}>
        <Heading data={data} number={data.number} issued={data.date} />
        <View style={styles.info} wrap={false}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Cliente</Text>
            <Text style={styles.name}>{data.clientName}</Text>
            {data.clientNif && <Text style={styles.small}>NIF {data.clientNif}</Text>}
            {data.clientAddress && <Text style={styles.small}>{data.clientAddress}</Text>}
          </View>
          {(data.projectName || data.validUntil) && (
            <View style={{ flex: 1 }}>
              {data.projectName && <Text style={styles.label}>Obra</Text>}
              {data.projectName && <Text style={styles.name}>{data.projectName}</Text>}
              {data.validUntil && <Text style={styles.small}>Válido hasta el {date.format(data.validUntil)}</Text>}
            </View>
          )}
        </View>

        <Text style={styles.section} minPresenceAhead={54}>Detalle del presupuesto</Text>
        {data.lines.length ? (
          <Lines lines={data.lines} color={navy} />
        ) : (
          <Text style={styles.small}>Sin conceptos añadidos.</Text>
        )}
        <View wrap={false} style={{ marginTop: 10, alignItems: "flex-end" }}>
          {[["Subtotal", data.subtotal], [`IVA (${data.taxRate}%)`, data.tax]].map(([label, amount]) => (
            <View key={label} style={[styles.row, { width: 243, justifyContent: "space-between", paddingVertical: 4 }]}>
              <Text>{label}</Text><Text>{amount}</Text>
            </View>
          ))}
          <View style={[styles.total, { backgroundColor: navy }]}>
            <Text>Total</Text><Text>{data.total}</Text>
          </View>
        </View>
        {[["Notas", data.notes], ["Condiciones", data.terms]].map(([label, body]) => body && (
          <View key={label}>
            <Text style={styles.section} minPresenceAhead={30}>{label}</Text>
            <Text>{body}</Text>
          </View>
        ))}
        <Footer text={`Presupuesto ${data.number} · Emitido por ${data.companyName} el ${time.format(data.generatedAt)}.${data.validUntil ? " Los precios se entienden sin validez una vez pasada la fecha indicada." : ""}`} />
      </Page>
    </Document>
  );
}
