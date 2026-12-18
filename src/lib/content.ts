import type { BookMeta, BookTopic, SearchResult } from '@/lib/content-types';
import type { BookData } from '@/data/book';
import { bookData } from '@/data/book';

export const bookMeta: BookMeta = bookData.meta as BookMeta;
export const topics: readonly BookTopic[] = bookData.topics as unknown as readonly BookTopic[];

export function getContent(data: BookData) {
  const editionMeta = data.meta as BookMeta;
  const editionTopics = data.topics as readonly BookTopic[];
  return {
    bookMeta: editionMeta,
    topics: editionTopics,
    getTopic: (topicNo: number) => editionTopics.find((topic) => topic.id === topicNo),
    getTopicIndex: (topicNo: number) => editionTopics.findIndex((topic) => topic.id === topicNo),
    searchBook: (rawQuery: string, limit = 60) => searchBook(rawQuery, limit, data),
  };
}

export function getTopic(topicNo: number): BookTopic | undefined {
  return topics.find((topic) => topic.id === topicNo);
}

export function getTopicIndex(topicNo: number): number {
  return topics.findIndex((topic) => topic.id === topicNo);
}

export function getTopicLabel(topic: BookTopic): string {
  return `Topic ${topic.id} of ${topics.length}`;
}

export function getTopicSummary(topic: BookTopic, maxLength = 160): string {
  const clean = topic.text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*|__|`/g, '')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*+]\s+/gm, '• ')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length > maxLength ? `${clean.slice(0, maxLength).trimEnd()}...` : clean;
}

export function normalizeSearchText(value: string): string {
  return value.toLowerCase().replace(/[\u064b-\u065f]/g, '').replace(/\s+/g, ' ').trim();
}

function makeSnippet(text: string, matchIndex: number, matchLength: number): string {
  const start = Math.max(0, matchIndex - 90);
  const end = Math.min(text.length, matchIndex + matchLength + 160);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < text.length ? '...' : '';
  return `${prefix}${text.slice(start, end).replace(/\s+/g, ' ').trim()}${suffix}`;
}

export function searchBook(rawQuery: string, limit = 60, data: BookData = bookData): SearchResult[] {
  const query = normalizeSearchText(rawQuery);
  if (!query) return [];
  const results: SearchResult[] = [];
  for (const topic of data.topics) {
    const haystack = normalizeSearchText(topic.text);
    const index = haystack.indexOf(query);
    if (index === -1) continue;
    results.push({ key: String(topic.id), topic, snippet: makeSnippet(topic.text, index, query.length) });
    if (results.length >= limit) return results;
  }
  return results;
}

export type { BookMeta, BookTopic, SearchResult };
