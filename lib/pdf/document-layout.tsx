import type { DocumentTheme } from "./brand";
import { Image as PdfImage, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { QuotePdfData } from "./quote";

export const navy = "#002C69";
export const green = "#14532D";
const muted = "#525865";
const bold = "Helvetica-Bold";
const rule = "#DBE2E7";

export const date = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit", month: "2-digit", year: "numeric",
});
export const time = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit", month: "2-digit", year: "numeric",
  hour: "2-digit", minute: "2-digit",
});

export const styles = StyleSheet.create({
  page: { paddingTop: 36, paddingBottom: 64, paddingHorizontal: 36, fontSize: 10, fontFamily: "Helvetica", color: "#1C2534" },
  header: { flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 2, paddingBottom: 14, gap: 20 },
  company: { fontFamily: bold, fontSize: 16, marginBottom: 2 },
  small: { color: muted, fontSize: 9, marginTop: 3 },
  title: { fontFamily: "Times-Bold", fontSize: 21, marginVertical: 10 },
  label: { fontSize: 8, letterSpacing: 1, textTransform: "uppercase", fontFamily: bold, color: "#00685F", marginBottom: 5 },
  info: { flexDirection: "row", backgroundColor: "#F7F5F0", padding: 12, gap: 18, borderRadius: 5 },
  name: { fontFamily: bold, fontSize: 11 },
  section: { marginTop: 14, marginBottom: 6, color: "#25354C", fontFamily: bold, fontSize: 12 },
  row: { flexDirection: "row", paddingHorizontal: 9, paddingVertical: 7, gap: 6, alignItems: "center" },
  quantity: { width: 52, textAlign: "right" },
  amount: { width: 94, textAlign: "right" },
  total: { flexDirection: "row", justifyContent: "space-between", alignSelf: "flex-end", alignItems: "center", width: 243, padding: 10, borderRadius: 4, color: "white", fontFamily: bold, fontSize: 13, marginTop: 6 },
  footer: { position: "absolute", bottom: 23, left: 36, right: 36, borderTopWidth: 1, borderTopColor: rule, paddingTop: 7, flexDirection: "row", justifyContent: "space-between", color: muted, fontSize: 8 },
});

type Company = Pick<QuotePdfData, "companyName" | "companyAddress" | "companyCif" | "companyPhone" | "title">;

export function Heading({ data, number, issued, theme }: { theme: DocumentTheme; data: Company; number?: string; issued: Date }) {
  const color = theme.heading;
  return (
    <View wrap={false}>
      <View style={[styles.header, { borderBottomColor: theme.accent }]}>
        <View style={{ flex: 1 }}>
          {theme.logo && <PdfImage src={theme.logo} cache={false} style={{ width: 120, height: 46, objectFit: "contain", objectPosition: "left center", marginBottom: 7 }} />}
          <Text style={[styles.company, { color }]}>{data.companyName}</Text>
          {data.companyCif && <Text style={styles.small}>CIF {data.companyCif}</Text>}
          {data.companyAddress && <Text style={styles.small}>{data.companyAddress}</Text>}
          {data.companyPhone && <Text style={styles.small}>Tel. {data.companyPhone}</Text>}
        </View>
        <View style={{ textAlign: "right", width: 182 }}>
          <Text style={[styles.label, { color, fontSize: 10 }, theme.custom ? { ...theme.fill, padding: 8, borderRadius: 3, textAlign: "center" } : {}]}>{number ? "Presupuesto" : "Albarán de trabajo"}</Text>
          {number && <Text style={styles.name}>Nº {number}</Text>}
          <Text style={styles.small}>Fecha de emisión · {date.format(issued)}</Text>
        </View>
      </View>
      <Text style={[styles.title, { color }]}>{data.title}</Text>
    </View>
  );
}

export function Lines({ lines, theme }: { lines: QuotePdfData["lines"]; theme: DocumentTheme }) {
  return (
    <View>
      <View minPresenceAhead={28} style={[styles.row, { ...theme.fill, fontFamily: bold, fontSize: 9 }]}>
        <Text style={{ flex: 1 }}>Descripción</Text>
        <Text style={styles.quantity}>Cant.</Text>
        <Text style={styles.amount}>Precio unitario</Text>
        <Text style={styles.amount}>Importe</Text>
      </View>
      {lines.map((line, index) => (
        <View key={index} wrap={false} style={[styles.row, { backgroundColor: index % 2 ? "#F4F7FA" : "#FFFFFF" }]}>
          <Text style={{ flex: 1 }}>{line.description} <Text style={{ color: muted, fontSize: 8 }}>· {line.kind}</Text></Text>
          <Text style={styles.quantity}>{line.quantity}</Text>
          <Text style={styles.amount}>{line.unitPrice}</Text>
          <Text style={[styles.amount, { fontFamily: bold }]}>{line.total}</Text>
        </View>
      ))}
    </View>
  );
}

export function Thanks({ message, theme }: { message: string; theme: DocumentTheme }) {
  return (
    <View wrap={false} style={{ marginTop: 16, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 4, backgroundColor: "#F7F5F0" }}>
      <Text style={{ textAlign: "center", fontFamily: bold, color: theme.heading }}>{message}</Text>
    </View>
  );
}

export function Footer({ text, theme, customText }: {
  text: string; theme: DocumentTheme; customText?: string | null;
}) {
  return (
    <View style={[styles.footer, theme.custom ? { borderTopColor: theme.accent, borderTopWidth: 2 } : {}]} fixed>
      <View style={{ width: "82%" }}>
        {customText && <Text style={{ fontFamily: bold, color: theme.heading, marginBottom: 3 }}>{customText}</Text>}
        <Text>{text}</Text>
      </View>
      <Text render={({ pageNumber, totalPages }) => `Pág. ${pageNumber} / ${totalPages}`} />
    </View>
  );
}
