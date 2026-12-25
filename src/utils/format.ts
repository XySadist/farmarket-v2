import type { PriceType, VegetableCategory } from "../types/vegetable";

export const CATEGORIES: Array<"Semua" | VegetableCategory> = [
  "Semua",
  "Sayuran Daun",
  "Buah & Umbi",
  "Bumbu & Rempah",
  "Organik Paket",
];

export interface CategoryShowcaseItem {
  category: "Semua" | VegetableCategory;
  label: string;
  subtitle: string;
  image: string;
  bgClass: string;
  borderClass: string;
  accentClass: string;
}

export const CATEGORY_SHOWCASE: CategoryShowcaseItem[] = [
  {
    category: "Sayuran Daun",
    label: "Sayuran Daun",
    subtitle: "Kaya serat & zat besi",
    image: "/images/sayur/bayam-hijau.webp",
    bgClass: "bg-[#E3EDE4]",
    borderClass: "border-[#D0DFD2]",
    accentClass: "text-[#1D4433]",
  },
  {
    category: "Buah & Umbi",
    label: "Buah & Umbi",
    subtitle: "Vitamin A & energi alami",
    image: "/images/sayur/wortel.webp",
    bgClass: "bg-[#F7E3D7]",
    borderClass: "border-[#EAD0C1]",
    accentClass: "text-[#8A3B18]",
  },
  {
    category: "Bumbu & Rempah",
    label: "Bumbu & Rempah",
    subtitle: "Antioksidan & imun tubuh",
    image: "/images/sayur/bawang-merah.webp",
    bgClass: "bg-[#F5E8C9]",
    borderClass: "border-[#E6D4AA]",
    accentClass: "text-[#7A5212]",
  },
  {
    category: "Organik Paket",
    label: "Organik Paket",
    subtitle: "Kombinasi gizi seimbang",
    image: "/images/sayur/paket-sop.webp",
    bgClass: "bg-[#EAECDA]",
    borderClass: "border-[#D7DBC2]",
    accentClass: "text-[#3B4A1E]",
  },
  {
    category: "Semua",
    label: "Semua Komoditas",
    subtitle: "Jelajahi seluruh panduan",
    image: "/images/sayur/paket-salad.webp",
    bgClass: "bg-[#EFE5DA]",
    borderClass: "border-[#DFD1C2]",
    accentClass: "text-[#4D3B2B]",
  },
];

export const BENEFIT_QUICK_TAGS: Array<{ label: string; query: string }> = [
  { label: "Anemia & Zat Besi", query: "anemia" },
  { label: "Tulang", query: "tulang" },
  { label: "Imun", query: "imun" },
  { label: "Mata", query: "mata" },
  { label: "Serat", query: "serat" },
  { label: "Antioksidan", query: "antioksidan" },
];

export const GOAL_CHIPS: Array<{ label: string; query: string }> = [
  { label: "Cegah Anemia", query: "anemia" },
  { label: "Daya Tahan Tubuh", query: "imun" },
  { label: "Kesehatan Mata", query: "mata" },
  { label: "Tulang Kuat", query: "tulang" },
  { label: "Pencernaan & Serat", query: "serat" },
  { label: "Antioksidan", query: "antioksidan" },
];

export const COOKING_QUICK_TAGS: Array<{ label: string; query: string }> = [
  { label: "Sayur sop", query: "sop" },
  { label: "Tumis", query: "tumis" },
  { label: "Sambal", query: "sambal" },
  { label: "Salad", query: "salad" },
];

const ARTICLE_THUMBNAILS: Record<string, string> = {
  "cara-simpan-sayur-daun-agar-awet": "/images/sayur/kangkung.webp",
  "beda-harga-pasar-dan-organik": "/images/sayur/bawang-merah.webp",
  "panduan-memilih-sayur-berdasarkan-manfaat": "/images/sayur/paket-salad.webp",
};

export function getArticleThumbnail(articleId: string): string {
  return ARTICLE_THUMBNAILS[articleId] ?? "/images/sayur/paket-sop.webp";
}

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatRupiah(amount: number): string {
  return rupiahFormatter.format(amount);
}

export function formatTanggalIndo(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return dateFormatter.format(new Date(year, month - 1, day));
}

export function getPriceTypeLabel(type: PriceType): string {
  return type === "market" ? "Acuan Pasar" : "Estimasi Lokal";
}
