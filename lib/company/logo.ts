import sharp from "sharp";
import { logoLimit, logoTypes } from "./brand";

export function logoUrl(bytes: Uint8Array) {
  return "data:image/png;base64," + Buffer.from(bytes).toString("base64");
}

export async function optimizeLogo(file: File) {
  if (!file.size || file.size > logoLimit || !logoTypes.includes(file.type)) return null;
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const magic = input.subarray(0, 12).toString("hex");
    const format = magic.startsWith("89504e470d0a1a0a") ? "png" :
      magic.startsWith("ffd8ff") ? "jpeg" : /^52494646.{8}57454250$/.test(magic) ? "webp" : null;
    if (!format || file.type !== "image/" + format) return null;
    const image = sharp(input, { limitInputPixels: 12000000, failOn: "warning" });
    const metadata = await image.metadata();
    if (metadata.format !== format || (metadata.pages ?? 1) > 1) return null;
    const output = await image.rotate().resize(640, 320, { fit: "inside", withoutEnlargement: true })
      .png({ compressionLevel: 9 }).toBuffer();
    return output.length <= 320 * 1024 ? Uint8Array.from(output) : null;
  } catch {
    return null;
  }
}
