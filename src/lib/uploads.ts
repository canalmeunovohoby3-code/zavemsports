import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { getStorageBucket, getSupabaseAdmin } from "@/lib/supabase";

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const ALLOWED_FOLDERS = new Set([
  "products",
  "categories",
  "sections",
  "brand",
]);

export type UploadFolder = "products" | "categories" | "sections" | "brand";

export function getUploadDir() {
  return path.resolve(
    /* turbopackIgnore: true */ process.cwd(),
    process.env.UPLOAD_DIR ?? path.join("data", "uploads"),
  );
}

export async function saveUploadedImage(
  file: File,
  folder: UploadFolder = "products",
) {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Selecione um arquivo de imagem.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("A imagem deve ter no máximo 8 MB.");
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Formato não aceito. Use JPG, PNG, WEBP ou AVIF.");
  }
  if (!ALLOWED_FOLDERS.has(folder)) {
    throw new Error("Pasta de destino inválida.");
  }

  const input = Buffer.from(await file.arrayBuffer());
  const pipeline = sharp(input, { failOn: "error" });
  const metadata = await pipeline.metadata();

  if (!metadata.width || !metadata.height) {
    throw new Error("Arquivo de imagem inválido.");
  }

  const filename = `${Date.now()}-${randomBytes(8).toString("hex")}.webp`;
  const output = await pipeline
    .rotate()
    .resize({
      width: 2000,
      height: 2600,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toBuffer();

  const objectPath = `${folder}/${filename}`;
  const supabase = getSupabaseAdmin();
  const bucket = getStorageBucket();
  const { error } = await supabase.storage
    .from(bucket)
    .upload(objectPath, output, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    throw new Error(`Não foi possível enviar a imagem: ${error.message}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);

  return {
    url: data.publicUrl,
    width: metadata.width,
    height: metadata.height,
  };
}

export function getUploadedFilePath(filename: string) {
  if (!/^[a-zA-Z0-9-]+\.webp$/.test(filename)) return null;
  const filePath = path.join(
    /* turbopackIgnore: true */ getUploadDir(),
    filename,
  );
  if (!fs.existsSync(filePath)) return null;
  return filePath;
}

export function isValidImageReference(value: string) {
  if (!value) return true;
  if (value.startsWith("/api/media/")) return true;
  if (value.startsWith("/")) {
    return (
      !value.startsWith("//") &&
      !value.includes("..") &&
      (/^\/(?:brand|editorial)\//.test(value) ||
        value === "/bannerprincipal.png" ||
        value === "/bannermobile.png")
    );
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}
