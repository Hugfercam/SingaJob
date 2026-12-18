import { documentTheme, type PdfBrand } from "./brand";
import { Document, Image as PdfImage, Page, Text, View } from "@react-pdf/renderer";
import { Footer, Thanks, green, Heading, Lines, styles, time } from "./document-layout";

export type AlbaranData = {
  thanks?: string | null;
  footer?: string | null;
  brand?: PdfBrand | null;
  companyName: string;
  companyCif: string | null;
  companyAddress: string | null;
  companyPhone: string | null;
  title: string;
  documentDate: Date;
  clientName: string;
  clientAddress: string | null;
  clientPhone: string | null;
  projectName: string | null;
  technicianName: string | null;
  createdAt: Date;
  completedAt: Date | null;
  startedAt: Date | null;
  fields: {
    label: string;
    value: string;
    /** Solo en listas de comprobación: cada punto con su estado. */
    items?: { label: string; done: boolean }[];
  }[];
  lines: {
    description: string;
    kind: string;
    quantity: string;
    unitPrice: string;
    total: string;
  }[];
  linesTotal: string | null;
  photos: { id: string; bytes: Buffer }[];
  signatures: {
    id: string;
    label: string;
    name: string;
    date: string;
    bytes: Buffer;
  }[];
  generatedAt: Date;
};

export function AlbaranDocument({ data }: { data: AlbaranData }) {
  const theme = documentTheme(data.brand, green);
  return (
    <Document title={`Albarán ${data.title}`} author={data.companyName}>
      <Page size="A4" style={data.footer ? [styles.page, { paddingBottom: 92 }] : styles.page}>
        <Heading theme={theme} data={data} issued={data.documentDate} />
        <View style={styles.info} wrap={false}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, theme.label]}>Cliente</Text>
            <Text style={styles.name}>{data.clientName}</Text>
            {data.clientAddress && <Text style={styles.small}>{data.clientAddress}</Text>}
            {data.clientPhone && <Text style={styles.small}>Tel. {data.clientPhone}</Text>}
            {data.projectName && <Text style={styles.small}>Obra · {data.projectName}</Text>}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, theme.label]}>Trabajo</Text>
            {data.technicianName && <Text style={styles.name}>{data.technicianName}</Text>}
            {data.startedAt && <Text style={styles.small}>Inicio · {time.format(data.startedAt)}</Text>}
            {data.completedAt && <Text style={styles.small}>Fin · {time.format(data.completedAt)}</Text>}
          </View>
        </View>

        {data.fields.length > 0 && (
          <View>
            <Text style={[styles.section, theme.label]} minPresenceAhead={32}>Parte de trabajo</Text>
            {data.fields.map((field, index) => (
              <View key={index} style={{ marginBottom: 6 }}>
                <Text style={styles.name} minPresenceAhead={15}>{field.label}</Text>
                {field.items?.length ? field.items.map((item, i) => (
                  <Text key={i} style={styles.small}>
                    <Text style={{ color: item.done ? green : "#913A10" }}>{item.done ? "Marcado" : "Sin marcar"}</Text> · {item.label}
                  </Text>
                )) : <Text style={{ marginTop: 2 }}>{field.value || "—"}</Text>}
              </View>
            ))}
          </View>
        )}

        {data.lines.length > 0 && (
          <View>
            <Text style={[styles.section, theme.label]} minPresenceAhead={54}>Materiales y mano de obra</Text>
            <Lines lines={data.lines} theme={theme} />
            {data.linesTotal && (
              <View wrap={false} style={[styles.total, theme.fill]}>
                <Text>Total</Text><Text>{data.linesTotal}</Text>
              </View>
            )}
          </View>
        )}

        {data.photos.length > 0 && (
          <View>
            {data.photos.map((photo, index) => index % 3 === 0 && (
              <View key={photo.id} wrap={false}>
                {index === 0 && <Text style={[styles.section, theme.label]}>Fotos ({data.photos.length})</Text>}
                <View style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>
                  {data.photos.slice(index, index + 3).map((item) => (
                    <PdfImage key={item.id} style={{ width: 169, height: 106, objectFit: "contain", backgroundColor: "#F4F7FA" }} src={item.bytes} />
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}

        {data.signatures.length > 0 && (
          <View wrap={false}>
            <Text style={[styles.section, theme.label]}>Conformidad</Text>
            <View style={{ flexDirection: "row", gap: 18 }}>
              {data.signatures.map((signature) => (
                <View key={signature.id} style={{ flex: 1, maxWidth: 251, borderWidth: 1, borderColor: "#DBE2E7", borderRadius: 5, padding: 9 }}>
                  <PdfImage style={{ width: "100%", height: 56, objectFit: "contain" }} src={signature.bytes} />
                  <Text style={styles.name}>{signature.name}</Text>
                  <Text style={styles.small}>{signature.label} · {signature.date}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
        {data.thanks && <Thanks message={data.thanks} theme={theme} />}
        <Footer customText={data.footer} theme={theme} text={`Documento generado por ${theme.custom ? data.companyName : "SignaJob"} el ${time.format(data.generatedAt)}.${data.signatures.length ? " La firma acredita la conformidad con el trabajo realizado." : ""}`} />
      </Page>
    </Document>
  );
}
