const MAX_TAGS = 10;
const MAX_TAG_LENGTH = 24;

/**
 * Convierte «urgente, comunidad,  repetido » en etiquetas limpias.
 *
 * Sirve para etiquetas de cliente y para especialidades del equipo: sin
 * repetidas, sin vacías y con límite, para que el campo no se convierta en texto
 * libre inmanejable.
 */
export function parseTags(input: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];

  for (const raw of input.split(",")) {
    const tag = raw.trim().replace(/\s+/g, " ").slice(0, MAX_TAG_LENGTH);

    if (tag.length === 0) {
      continue;
    }

    const key = tag.toLowerCase();

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    tags.push(tag);

    if (tags.length >= MAX_TAGS) {
      break;
    }
  }

  return tags;
}
