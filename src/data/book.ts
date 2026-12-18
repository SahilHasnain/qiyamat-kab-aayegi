import type { BookMeta, BookTopic } from '@/lib/content-types';
import { projectId } from '@/lib/brand';

import { bookData as addawlatulRomanUrduData } from '../../brands/addawlatul-makkiyyah/content/addawlatul-roman-urdu';
import { bookData as addawlatulEnglishData } from '../../brands/addawlatul-makkiyyah/content/addawlatul-english';
import { bookData as ikhteyarateRomanUrduData } from '../../brands/ikhteyarate-mustafa/content/ikhteyarate-mustafa-roman-urdu';
import { bookData as ikhteyarateHindiData } from '../../brands/ikhteyarate-mustafa/content/ikhteyarate-mustafa-hindi';
import { bookData as ikhteyarateEnglishData } from '../../brands/ikhteyarate-mustafa/content/ikhteyarate-mustafa-english';
import { bookData as qiyamatData } from '../../brands/qiyamat-kab-aayegi/content/book';
import { bookData as qiyamatHindiData } from '../../brands/qiyamat-kab-aayegi/content/qiyamat-kab-aayegi-hindi';

export type BookData = {
  meta: BookMeta;
  topics: readonly BookTopic[];
};

export type BookEdition = BookData & {
  id: string;
};

const catalog: Record<string, BookData> = {
  'addawlatul-makkiyyah': addawlatulRomanUrduData as BookData,
  'ikhteyarate-mustafa': ikhteyarateRomanUrduData as BookData,
  'qiyamat-kab-aayegi': qiyamatData as BookData,
};

const defaultBookData = catalog[projectId] ?? catalog['qiyamat-kab-aayegi'];

// Add translated editions for a brand here as they become available. Each
// edition keeps its own language, progress, bookmarks, and reading catalog.
const editionCatalog: Record<string, readonly BookEdition[]> = {
  'addawlatul-makkiyyah': [
    {
      ...addawlatulRomanUrduData,
      id: 'addawlatul-makkiyyah-roman-urdu',
    },
    { ...addawlatulEnglishData, id: 'addawlatul-makkiyyah-english' },
  ],
  'ikhteyarate-mustafa': [
    {
      ...ikhteyarateRomanUrduData,
      meta: { ...ikhteyarateRomanUrduData.meta, title: 'The Power of Al-Mustafa' },
      id: 'ikhteyarate-mustafa-roman-urdu',
    },
    {
      ...ikhteyarateHindiData,
      meta: { ...ikhteyarateHindiData.meta, title: 'The Power of Al-Mustafa' },
      id: 'ikhteyarate-mustafa-hindi',
    },
    {
      ...ikhteyarateEnglishData,
      meta: { ...ikhteyarateEnglishData.meta, title: 'The Power of Al-Mustafa' },
      id: 'ikhteyarate-mustafa-english',
    },
  ],
  'qiyamat-kab-aayegi': [
    { ...qiyamatData, id: 'qiyamat-kab-aayegi-roman-urdu' },
    { ...qiyamatHindiData, id: 'qiyamat-kab-aayegi-hindi' },
  ],
};

export const editions: readonly BookEdition[] =
  editionCatalog[projectId] ?? [{ ...defaultBookData, id: `${projectId}-default` }];

export const bookData: BookData = editions[0] ?? defaultBookData;
