import type { FieldDefinition } from "@/lib/work-orders/fields";

/**
 * Plantillas de ejemplo.
 *
 * Existen para que una empresa nueva no empiece con una hoja en blanco: el
 * primer parte con checklist se hace en dos minutos. Son datos puros, sin base
 * de datos, y se copian tal cual al crear la plantilla.
 */
export type TemplateExample = {
  key: string;
  name: string;
  description: string;
  fields: FieldDefinition[];
};

export const TEMPLATE_EXAMPLES: TemplateExample[] = [
  {
    key: "bano",
    name: "Reforma de baño",
    description: "Remates y comprobaciones antes de dar el trabajo por terminado.",
    fields: [
      {
        id: "f_bano_check",
        type: "CHECKLIST",
        label: "Comprobaciones de remate",
        required: true,
        requireAll: true,
        options: [
          "Juntas selladas",
          "Desagüe probado sin fugas",
          "Grifería sin goteo",
          "Silicona aplicada",
          "Residuos retirados",
        ],
      },
      {
        id: "f_bano_obs",
        type: "TEXT",
        label: "Observaciones para el cliente",
        required: false,
        help: "Lo que conviene que sepa: cuidados, plazos o pendientes.",
      },
    ],
  },
  {
    key: "electricidad",
    name: "Instalación eléctrica",
    description: "Seguridad del cuadro y mediciones del trabajo.",
    fields: [
      {
        id: "f_elec_check",
        type: "CHECKLIST",
        label: "Comprobaciones de seguridad",
        required: true,
        requireAll: true,
        options: [
          "Cuadro etiquetado",
          "Diferencial probado",
          "Toma de tierra verificada",
          "Cableado sin empalmes vistos",
        ],
      },
      {
        id: "f_elec_metros",
        type: "NUMBER",
        label: "Metros de cable instalados",
        required: false,
      },
      {
        id: "f_elec_obs",
        type: "TEXT",
        label: "Observaciones",
        required: false,
      },
    ],
  },
  {
    key: "mantenimiento",
    name: "Mantenimiento preventivo",
    description: "Revisión periódica con la próxima visita apuntada.",
    fields: [
      {
        id: "f_mant_check",
        type: "CHECKLIST",
        label: "Puntos revisados",
        required: false,
        options: [
          "Filtros limpios",
          "Niveles correctos",
          "Ruidos anómalos comprobados",
          "Limpieza general",
        ],
      },
      {
        id: "f_mant_fecha",
        type: "DATE",
        label: "Próxima revisión",
        required: false,
      },
      {
        id: "f_mant_obs",
        type: "TEXT",
        label: "Observaciones",
        required: false,
      },
    ],
  },
];

export function findTemplateExample(key: string): TemplateExample | undefined {
  return TEMPLATE_EXAMPLES.find((example) => example.key === key);
}
