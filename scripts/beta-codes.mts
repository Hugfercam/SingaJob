import { Client } from "pg";

import { generateBetaCode } from "../lib/beta/codes.ts";

/**
 * Gestión de los códigos de acceso de la beta cerrada.
 *
 *   npm run beta:codes -- --count 5 --labels "Reformas Peña;Electricidad Soler"
 *   npm run beta:codes -- --list
 *   npm run beta:codes -- --revoke <id>
 *   npm run beta:codes -- --enable <id> / --disable <id>
 *
 * Los códigos se muestran **una sola vez**: en la base solo queda su hash.
 */

type Options = {
  count: number;
  labels: string[];
  maxUses: number;
  list: boolean;
  revoke?: string;
  disable?: string;
  enable?: string;
};

function parseArgs(argv: string[]): Options {
  const options: Options = { count: 5, labels: [], maxUses: 1, list: false };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "--count") {
      options.count = Number(argv[index + 1] ?? "5");
      index += 1;
    } else if (arg === "--labels") {
      options.labels = (argv[index + 1] ?? "")
        .split(";")
        .map((label) => label.trim())
        .filter(Boolean);
      index += 1;
    } else if (arg === "--max-uses") {
      options.maxUses = Number(argv[index + 1] ?? "1");
      index += 1;
    } else if (arg === "--list") {
      options.list = true;
    } else if (arg === "--revoke") {
      options.revoke = argv[index + 1];
      index += 1;
    } else if (arg === "--disable") {
      options.disable = argv[index + 1];
      index += 1;
    } else if (arg === "--enable") {
      options.enable = argv[index + 1];
      index += 1;
    }
  }

  return options;
}

async function main() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    console.error("Falta DATABASE_URL. Copia .env.example a .env.");
    process.exit(1);
  }

  const options = parseArgs(process.argv.slice(2));
  const client = new Client({ connectionString });
  await client.connect();

  try {
    if (options.list) {
      const { rows } = await client.query(
        `SELECT id, label, "maxUses", uses, active, "expiresAt", "createdAt"
           FROM beta_access_codes ORDER BY "createdAt"`,
      );

      if (rows.length === 0) {
        console.log("No hay códigos creados.");
        return;
      }

      console.table(
        rows.map((row) => ({
          id: row.id,
          etiqueta: row.label,
          usos: `${row.uses}/${row.maxUses ?? "∞"}`,
          activo: row.active ? "sí" : "no",
          creado: new Date(row.createdAt).toLocaleDateString("es-ES"),
        })),
      );
      return;
    }

    if (options.revoke) {
      await client.query(`DELETE FROM beta_access_codes WHERE id = $1`, [
        options.revoke,
      ]);
      console.log(`Código ${options.revoke} borrado.`);
      return;
    }

    if (options.disable || options.enable) {
      const id = options.disable ?? options.enable;
      await client.query(`UPDATE beta_access_codes SET active = $1 WHERE id = $2`, [
        Boolean(options.enable),
        id,
      ]);
      console.log(`Código ${id} ${options.enable ? "activado" : "desactivado"}.`);
      return;
    }

    if (!Number.isInteger(options.count) || options.count < 1 || options.count > 50) {
      console.error("--count debe ser un número entre 1 y 50.");
      process.exit(1);
    }

    const created: Array<{ code: string; label: string }> = [];

    for (let index = 0; index < options.count; index += 1) {
      const generated = generateBetaCode();
      const label = options.labels[index] ?? `Beta ${index + 1}`;

      await client.query(
        `INSERT INTO beta_access_codes (id, "codeHash", label, "maxUses", uses, active, "createdAt")
         VALUES ($1, $2, $3, $4, 0, true, now())`,
        [generated.normalized, generated.hash, label, options.maxUses],
      );

      created.push({ code: generated.code, label });
    }

    console.log("\nCódigos creados. Apúntalos ahora: no se pueden recuperar.\n");
    console.table(created.map((item) => ({ ...item })));
    console.log(
      `\nTope de altas por código: ${options.maxUses}. Se comparten con el equipo para entrar.`,
    );
  } finally {
    await client.end();
  }
}

await main();
