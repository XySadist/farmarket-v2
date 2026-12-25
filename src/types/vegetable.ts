export type VegetableCategory =
  | "Sayuran Daun"
  | "Buah & Umbi"
  | "Bumbu & Rempah"
  | "Organik Paket";

export type PriceType = "market" | "estimate";

export interface PriceInfo {
  amount: number;
  unit: string;
  type: PriceType; // "market" = snapshot acuan harga pasar, "estimate" = estimasi lokal
  source: string;
  region?: string;
  updatedAt: string; // format YYYY-MM-DD
}

export interface Vegetable {
  id: string;
  name: string;
  category: VegetableCategory;
  priceInfo: PriceInfo;
  available: boolean;
  image: string;
  thumb?: string;
  shortDesc: string;
  originNote?: string;
  benefitTags: string[];
  benefits: string[];
  storageTip: string;
  cookingIdeas: string[];
}
