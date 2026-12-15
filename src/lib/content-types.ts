export type BookMeta = {
  id: number;
  slug: string;
  title: string;
  author: string;
  language: string;
  sourceFile: string;
};

export type BookTopic = {
  id: number;
  title: string;
  sourceSectionNos: readonly number[];
  text: string;
};

export type SearchResult = {
  key: string;
  topic: BookTopic;
  snippet: string;
};
