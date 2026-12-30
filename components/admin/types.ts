export interface Poster {
  name: string | null;
  phone: string | null;
  email: string | null;
  companyName: string | null;
  groupName: string | null;
  postedAt: string | null;
}

export interface Listing {
  _id: string;
  listingType: string;
  transactionType?: string;
  type?: string;
  segment?: string;
  project?: { name?: string; developer?: string; unitTag?: string };
  address?: {
    city?: string;
    state?: string;
    locality?: string;
    /** several localities (a requirement for "DLF 1-4") */
    localities?: string[];
    society?: string;
    tower?: string;
    block?: string;
    pocket?: string;
    unitNumber?: string;
    floor?: number;
    floorType?: string;
  };
  configuration?: Record<string, unknown> & { bedrooms?: number; bathrooms?: number };
  area?: { superBuiltup?: number; carpet?: number; plot?: number; unit?: string };
  building?: Record<string, unknown> & { furnishing?: string };
  financial?: Record<string, unknown> & { price?: number; rent?: number };
  requirement?: {
    project?: string;
    towers?: string[];
    units?: string[];
    minFloor?: number;
    premiumBudget?: { min?: number; max?: number };
  };
  amenities?: Record<string, unknown>;
  legal?: Record<string, unknown>;
  payment?: Record<string, unknown>;
  plotDetails?: Record<string, unknown>;
  condition?: Record<string, unknown>;
  media?: Record<string, unknown>;
  rawMessage?: string;
  createdAt: string;
  updatedAt?: string;
  poster: Poster;
}

export interface FeedItem extends Listing {
  matchCounts: { exact: number; ninety: number; eighty: number };
  bestMatch: number;
}

export interface FeedResponse {
  items: FeedItem[];
  nextCursor: string | null;
  hasMore: boolean;
  stats?: { total: number; today: number; best100?: number; best90?: number; best80?: number };
}

export interface MatchDetail {
  field: string;
  matched: boolean;
  requirementValue: unknown;
  inventoryValue: unknown;
}

export interface MatchedInventory extends Listing {
  matchPercentage: number;
  matchCategory: string;
  matchDetails: MatchDetail[];
}

export type BucketKey = "exact" | "ninety" | "eighty";

export interface RequirementDetail {
  requirement: Listing;
  recommendations: Record<BucketKey, MatchedInventory[]>;
  totalCandidates: number;
}
