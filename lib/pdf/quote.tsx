import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";

/**
 * Presupuesto en PDF.
 *
 * Misma familia visual que el albarán para que los dos documentos se
 * reconozcan como de la misma empresa.
 */
const styles = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingBottom: 52,
    paddingHorizontal: 32,
    fontSize: 9,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 2,
    borderBottomColor: "#002c69",
    paddingBottom: 10,
    marginBottom: 14,
  },
  company: { fontSize: 14, fontFamily: "Helvetica-Bold", color: "#002c69" },
  companySmall: { fontSize: 8, color: "#555555", marginTop: 2 },
  docTitle: { fontSize: 13, fontFamily: "Helvetica-Bold", textAlign: "right" },
  docMeta: { fontSize: 8, color: "#555555", textAlign: "right", marginTop: 2 },
  section: { marginBottom: 12 },
  sectionTitle: {
    fontSize: 8,
    letterSpacing: 1,
    color: "#666666",
    marginBottom: 4,
    textTransform: "uppercase",
  },
  row: { flexDirection: "row", marginBottom: 2 },
  label: { width: 90, color: "#666666" },
  value: { flex: 1 },
  tableHead: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#002c69",
    paddingBottom: 3,
    marginBottom: 4,
  },
  thDescription: { flex: 1, fontFamily: "Helvetica-Bold", fontSize: 8 },
  thQty: { width: 46, textAlign: "right", fontFamily: "Helvetica-Bold", fontSize: 8 },
  thPrice: { width: 70, textAlign: "right", fontFamily: "Helvetica-Bold", fontSize: 8 },
  thTotal: { width: 76, textAlign: "right", fontFamily: "Helvetica-Bold", fontSize: 8 },
  line: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#dddddd",
    paddingVertical: 3,
  },
  tdDescription: { flex: 1 },
  tdQty: { width: 46, textAlign: "right" },
  tdPrice: { width: 70, textAlign: "right" },
  tdTotal: { width: 76, textAlign: "right" },
  totals: { marginTop: 8, alignItems: "flex-end" },
  totalRow: {
    flexDirection: "row",
    width: 220,
    justifyContent: "space-between",
    paddingVertical: 1.5,
  },
  totalLabel: { color: "#555555" },
  grandTotal: {
    flexDirection: "row",
    width: 220,
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#002c69",
    marginTop: 3,
    paddingTop: 3,
  },
  grandTotalText: { fontFamily: "Helvetica-Bold", fontSize: 11, color: "#002c69" },
  freeText: { fontSize: 9, lineHeight: 1.5, color: "#333333" },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 32,
    right: 32,
    fontSize: 7,
    color: "#888888",
    textAlign: "center",
  },
});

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

const DATE = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const DATE_TIME = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function QuoteDocument({ data }: { data: QuotePdfData }) {
  return (
    <Document
      title={`Presupuesto ${data.number} — ${data.title}`}
      author={data.companyName}
      subject="Presupuesto"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.company}>{data.companyName}</Text>
            {data.companyCif ? (
              <Text style={styles.companySmall}>CIF {data.companyCif}</Text>
            ) : null}
            {data.companyAddress ? (
              <Text style={styles.companySmall}>{data.companyAddress}</Text>
            ) : null}
            {data.companyPhone ? (
              <Text style={styles.companySmall}>Tel. {data.companyPhone}</Text>
            ) : null}
          </View>
          <View>
            <Text style={styles.docTitle}>PRESUPUESTO</Text>
            <Text style={styles.docMeta}>Nº {data.number}</Text>
            <Text style={styles.docMeta}>Fecha: {DATE.format(data.date)}</Text>
            {data.validUntil ? (
              <Text style={styles.docMeta}>
                Válido hasta: {DATE.format(data.validUntil)}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cliente</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Nombre</Text>
            <Text style={styles.value}>{data.clientName}</Text>
          </View>
          {data.clientNif ? (
            <View style={styles.row}>
              <Text style={styles.label}>NIF</Text>
              <Text style={styles.value}>{data.clientNif}</Text>
            </View>
          ) : null}
          {data.clientAddress ? (
            <View style={styles.row}>
              <Text style={styles.label}>Dirección</Text>
              <Text style={styles.value}>{data.clientAddress}</Text>
            </View>
          ) : null}
          {data.projectName ? (
            <View style={styles.row}>
              <Text style={styles.label}>Obra</Text>
              <Text style={styles.value}>{data.projectName}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{data.title}</Text>

          <View style={styles.tableHead}>
            <Text style={styles.thDescription}>Descripción</Text>
            <Text style={styles.thQty}>Cant.</Text>
            <Text style={styles.thPrice}>Precio</Text>
            <Text style={styles.thTotal}>Importe</Text>
          </View>

          {data.lines.map((line, index) => (
            <View key={`${line.description}-${index}`} style={styles.line}>
              <Text style={styles.tdDescription}>
                {line.description}
                {line.kind === "Mano de obra" ? " (mano de obra)" : ""}
              </Text>
              <Text style={styles.tdQty}>{line.quantity}</Text>
              <Text style={styles.tdPrice}>{line.unitPrice}</Text>
              <Text style={styles.tdTotal}>{line.total}</Text>
            </View>
          ))}

          <View style={styles.totals}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text>{data.subtotal}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>IVA ({data.taxRate}%)</Text>
              <Text>{data.tax}</Text>
            </View>
            <View style={styles.grandTotal}>
              <Text style={styles.grandTotalText}>Total</Text>
              <Text style={styles.grandTotalText}>{data.total}</Text>
            </View>
          </View>
        </View>

        {data.notes ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notas</Text>
            <Text style={styles.freeText}>{data.notes}</Text>
          </View>
        ) : null}

        {data.terms ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Condiciones</Text>
            <Text style={styles.freeText}>{data.terms}</Text>
          </View>
        ) : null}

        <Text style={styles.footer} fixed>
          Presupuesto emitido por {data.companyName} el{" "}
          {DATE_TIME.format(data.generatedAt)}. Los precios se entienden sin
          validez una vez pasada la fecha indicada.
        </Text>
      </Page>
    </Document>
  );
}
