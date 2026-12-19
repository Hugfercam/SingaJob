import sharp from "sharp";
import { expect, it, vi } from "vitest";
import { appBrand } from "@/lib/company/app-brand";
import { appearanceStyle, contrast } from "@/lib/company/appearance";
import { palettes } from "@/lib/company/brand";

const findFirst = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ getPrisma: () => ({ companyBrand: { findFirst } }) }));

const colors = { primary: "#174B3E", secondary: "#A2C96F" };

it("consulta solo la marca activa de la empresa actual y limita la miniatura", async () => {
  expect(await appBrand("")).toBeNull();
  expect(findFirst).not.toHaveBeenCalled();
  const logo = await sharp({ create: { width: 640, height: 320, channels: 3, background: "green" } }).png().toBuffer();
  findFirst.mockResolvedValueOnce({ ...colors, logo }).mockResolvedValueOnce(null);
  const brand = await appBrand("a");
  expect(findFirst).toHaveBeenLastCalledWith({
    where: { companyId: "a", useInApp: true },
    select: { primary: true, secondary: true, logo: true },
  });
  const image = Buffer.from(brand!.logo!.split(",")[1], "base64");
  expect(await sharp(image).metadata()).toMatchObject({ width: 192, height: 96, format: "png" });
  expect(await appBrand("b")).toBeNull();
  expect(findFirst.mock.lastCall![0].where).toEqual({ companyId: "b", useInApp: true });
});

it("tolera un logo dañado y descarta paletas inválidas", async () => {
  findFirst.mockResolvedValueOnce({ ...colors, logo: Buffer.from("incorrecto") })
    .mockResolvedValueOnce({ ...colors, primary: "red" });
  expect(await appBrand("a")).toEqual({ ...colors, logo: null });
  expect(await appBrand("a")).toBeNull();
  expect(appearanceStyle({ ...colors, secondary: "invalid" })).toBeUndefined();
});

it.each([...palettes, ["Blanco", "#ffffff", "#ffffff"], ["Negro", "#000000", "#000000"],
  ["Gris", "#888888", "#777777"]] as const)("mantiene contraste y estados independientes con %s", (_, primary, secondary) => {
  const style = appearanceStyle({ primary, secondary })!;
  expect(contrast(style["--color-brand"], "#f7f4ed")).toBeGreaterThanOrEqual(7);
  expect(contrast(style["--color-accent-light"], style["--color-brand"])).toBeGreaterThanOrEqual(5);
  expect(contrast(style["--app-indicator"], style["--color-brand-soft"])).toBeGreaterThanOrEqual(4.5);
  expect(style["--app-stripe"]).toBe(secondary);
  expect(style).not.toHaveProperty("--color-danger");
});
