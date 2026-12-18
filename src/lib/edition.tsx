import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { editions, type BookEdition } from '@/data/book';
import { getContent } from '@/lib/content';
import { STORAGE_NAMESPACE } from '@/lib/brand';
import { setActiveEditionId } from '@/lib/storage';

const EDITION_KEY = `${STORAGE_NAMESPACE}:edition`;

type EditionContextValue = ReturnType<typeof getContent> & {
  editions: readonly BookEdition[];
  edition: BookEdition;
  setEdition: (editionId: string) => void;
};

const EditionContext = createContext<EditionContextValue | null>(null);

export function EditionProvider({ children }: PropsWithChildren) {
  const [selectedId, setSelectedId] = useState(editions[0]?.id ?? '');
  const edition = editions.find((item) => item.id === selectedId) ?? editions[0];

  useEffect(() => {
    setActiveEditionId(edition?.id ?? '');
  }, [edition]);

  useEffect(() => {
    AsyncStorage.getItem(EDITION_KEY).then((value) => {
      if (value && editions.some((item) => item.id === value)) setSelectedId(value);
    });
  }, []);

  const value = useMemo(() => {
    if (!edition) throw new Error('No book edition is configured for this brand');
    const content = getContent(edition);
    const romanEdition = edition.meta.language === 'Hindi'
      ? editions.find((item) => item.meta.language === 'Roman Urdu')
      : undefined;
    const searchContent = romanEdition ? getContent(romanEdition) : content;

    return {
      ...content,
      // Hindi editions use the Roman Urdu catalog as the search index. This
      // keeps the search input/query in Roman Urdu while opening the matching
      // topic in the currently selected Hindi edition.
      searchBook: (query: string, limit = 60) => {
        const results = searchContent.searchBook(query, limit);
        if (!romanEdition) return results;

        return results.map((result) => {
          const target = edition.topics.find((topic) =>
            topic.sourceSectionNos.some((sectionNo) => result.topic.sourceSectionNos.includes(sectionNo))
          );
          return target ? { ...result, topic: target } : result;
        });
      },
      editions,
      edition,
      setEdition: (editionId: string) => {
        if (!editions.some((item) => item.id === editionId)) return;
        setSelectedId(editionId);
        void AsyncStorage.setItem(EDITION_KEY, editionId);
      },
    };
  }, [edition]);

  return <EditionContext.Provider value={value}>{children}</EditionContext.Provider>;
}

export function useEdition() {
  const value = useContext(EditionContext);
  if (!value) throw new Error('useEdition must be used inside EditionProvider');
  return value;
}
