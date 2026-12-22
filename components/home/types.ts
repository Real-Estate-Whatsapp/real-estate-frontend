import type { Listing } from "@/components/admin/types";

/** A listing as returned by GET /api/inventory (raw document). */
export type PublicListing = Omit<Listing, "poster"> & {
  sourceMeta?: {
    brokerName?: string;
    phone?: string;
    companyName?: string;
    groupName?: string;
    receivedAt?: string;
  };
};

export interface InventoryPage {
  data: PublicListing[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
