import type { ImageMetadata } from "astro";
import { getImage } from "astro:assets";

const imageModules = import.meta.glob<{ default: ImageMetadata }>(
  "../assets/sayur/*.webp",
  { eager: true }
);

const assetMap = new Map<string, ImageMetadata>();
for (const [path, mod] of Object.entries(imageModules)) {
  const filename = path.split("/").pop();
  if (filename) {
    assetMap.set(`/images/sayur/${filename}`, mod.default);
  }
}

export type ImageVariant = "hero" | "detail" | "card" | "thumb";

const VARIANT_CONFIG: Record<ImageVariant, { width: number; height: number; quality: number }> = {
  hero: { width: 640, height: 480, quality: 80 },
  detail: { width: 720, height: 540, quality: 82 },
  card: { width: 480, height: 360, quality: 78 },
  thumb: { width: 192, height: 144, quality: 75 },
};

export interface ResolvedImage {
  src: string;
  width: number;
  height: number;
}

export async function resolveVegetableImage(
  legacyPath: string,
  variant: ImageVariant
): Promise<ResolvedImage> {
  const asset = assetMap.get(legacyPath);
  const cfg = VARIANT_CONFIG[variant];
  if (!asset) {
    return { src: legacyPath, width: cfg.width, height: cfg.height };
  }
  const optimized = await getImage({
    src: asset,
    width: cfg.width,
    height: cfg.height,
    format: "webp",
    quality: cfg.quality,
  });
  return {
    src: optimized.src,
    width: cfg.width,
    height: cfg.height,
  };
}
