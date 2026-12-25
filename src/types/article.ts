export type ArticleCategory = "Penyimpanan" | "Nutrisi" | "Tips Belanja" | "Olahan";

export interface ArticleSection {
  heading: string;
  body: string;
  bullets?: string[];
}

export interface Article {
  id: string;
  title: string;
  category: ArticleCategory;
  excerpt: string;
  readTime: string;
  publishedAt: string; // format YYYY-MM-DD
  relatedVegetableIds?: string[];
  sections: ArticleSection[];
}

export interface ArticleSummary {
  id: string;
  title: string;
  category: ArticleCategory;
  excerpt: string;
  readTime: string;
}
