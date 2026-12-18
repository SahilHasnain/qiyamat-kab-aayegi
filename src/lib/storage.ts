import { STORAGE_NAMESPACE } from '@/lib/brand';

let activeEditionId = 'default';

export function setActiveEditionId(editionId: string): void {
  activeEditionId = editionId || 'default';
}

const storageKey = (name: string) => `${STORAGE_NAMESPACE}:${activeEditionId}:${name}-v2`;

export type SavedProgress = {
  topicId: number;
  updatedAt: string;
};

export type SavedBookmark = {
  id: string;
  topicId: number;
  title: string;
  preview: string;
  createdAt: string;
};

async function readJson<T>(key: string): Promise<T | null> {
  try {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    const value = await AsyncStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage failures so reading still works.
  }
}

export async function getSavedProgress(): Promise<SavedProgress | null> {
  return readJson<SavedProgress>(storageKey('progress'));
}

export async function saveProgress(topicId: number): Promise<void> {
  await writeJson(storageKey('progress'), { topicId, updatedAt: new Date().toISOString() } satisfies SavedProgress);
}

export async function getCompletedTopics(): Promise<number[]> {
  return (await readJson<number[]>(storageKey('completed'))) ?? [];
}

export async function toggleTopicCompletion(topicId: number): Promise<boolean> {
  const completed = new Set(await getCompletedTopics());
  if (completed.has(topicId)) {
    completed.delete(topicId);
  } else {
    completed.add(topicId);
  }
  await writeJson(storageKey('completed'), [...completed].sort((a, b) => a - b));
  return completed.has(topicId);
}

export async function getBookmarks(): Promise<SavedBookmark[]> {
  return (await readJson<SavedBookmark[]>(storageKey('bookmarks'))) ?? [];
}

export async function toggleBookmark(bookmark: Omit<SavedBookmark, 'createdAt'>): Promise<boolean> {
  const bookmarks = await getBookmarks();
  const exists = bookmarks.some((item) => item.id === bookmark.id);
  const next = exists
    ? bookmarks.filter((item) => item.id !== bookmark.id)
    : [{ ...bookmark, createdAt: new Date().toISOString() }, ...bookmarks];
  await writeJson(storageKey('bookmarks'), next);
  return !exists;
}

export async function removeBookmark(id: string): Promise<void> {
  const bookmarks = await getBookmarks();
  await writeJson(storageKey('bookmarks'), bookmarks.filter((item) => item.id !== id));
}
