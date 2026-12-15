export type SearchResultItem = {
  id: string;
  type: string;
  title: string;
  description: string;
  module: string;
  icon: string;
  route: string | null;
  metadata?: Record<string, string | null> | null;
};

export type SearchResponse = {
  query: string;
  items: SearchResultItem[];
};
