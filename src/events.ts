export const CATEGORIES = [
  'Music', 'Food & Drink', 'Arts & Culture', 'Comedy', 'Community',
  'Sports & Outdoors', 'Nightlife', 'Markets', 'Other',
] as const;
export type EventCategory = typeof CATEGORIES[number];

export interface RawEventRecord {
  readonly sourceUrl: string;
  readonly sourceSite: string;
  readonly rawTitle: string;
  readonly rawDateText: string | null;
  readonly rawVenue: string | null;
  readonly rawNeighborhood: string | null;
  readonly rawPriceText: string | null;
  readonly rawDescription: string | null;
  readonly scrapedAt: string;
}

export interface ProcessedEvent extends RawEventRecord {
  summary: string | null;
  startDateIso: string | null;
  category: EventCategory;
  isFree: boolean | null;
  tags: string[];
  processingStatus: 'raw' | 'processed' | 'ai_failed';
}

export interface StoredEvent extends ProcessedEvent {
  listingIndex: number;
  isSaved: boolean;
  savedAt: string | null;
}

export function rawEvent(raw: RawEventRecord): ProcessedEvent {
  return {
    ...raw, summary: null, startDateIso: null, category: 'Other',
    isFree: null, tags: [], processingStatus: 'raw',
  };
}
