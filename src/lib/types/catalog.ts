export type SunlightLevel = "LOW_LIGHT" | "INDIRECT_BRIGHT" | "PARTIAL_SUN" | "FULL_SUN";
export type WateringNeed = "LOW" | "MODERATE" | "FREQUENT";
export type MaintenanceLevel = "EASY" | "MODERATE" | "EXPERT";
export type PlacementType = "INDOOR" | "OUTDOOR" | "BOTH";

export interface ProductVariantView {
  id: string;
  sku: string;
  name: string;
  plantSize?: string | null;
  potSize?: string | null;
  potMaterial?: string | null;
  mrp: number;
  sellingPrice: number;
  availableStock: number;
}

export interface ProductReviewView {
  id: string;
  authorName: string;
  rating: number;
  title?: string | null;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface CatalogProductView {
  id: string;
  slug: string;
  name: string;
  botanicalName?: string | null;
  shortDescription: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  placement: PlacementType;
  sunlight: SunlightLevel;
  watering: WateringNeed;
  maintenance: MaintenanceLevel;
  petFriendly: boolean;
  airPurifying: boolean;
  isBestseller: boolean;
  isFeatured: boolean;
  careInstructions: string;
  replacementPolicy: string;
  images: Array<{ url: string; alt: string }>;
  variants: ProductVariantView[];
  minPrice: number;
  minMrp: number;
  totalAvailableStock: number;
  averageRating: number | null;
  reviewCount: number;
  reviews?: ProductReviewView[];
  tags: string[];
}

export interface CategoryView {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  productCount: number;
}

export interface PlantCareArticleView {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readMinutes: number;
  imageUrl: string;
  content: string;
  publishedAt: string;
}

export interface ServiceabilityResult {
  pincode: string;
  serviceable: boolean;
  areaName?: string;
  city?: string;
  zoneName?: string;
  estimatedDays?: number;
  deliveryFee?: number;
  freeDeliveryAbove?: number;
  codEnabled?: boolean;
  fulfilmentSourceHint?: "OWN" | "PARTNER" | "UNAVAILABLE";
  message: string;
}
