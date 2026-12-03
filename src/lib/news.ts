// Neue Wissens-Artikel aus dem Internet nachladen, ohne App-Update.
// Quelle: news.json auf der GitHub-Pages-Seite. Die geladenen Artikel werden auf dem Gerät gespeichert,
// damit sie auch offline da sind. Fehlt das Internet, bleiben die eingebauten Artikel.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ARTICLES, CATEGORY_COLOR, type Article } from '../data/articles';

export const NEWS_URL = 'https://nico95bremm-app.github.io/fitlab/news.json';
const CHECK_EVERY_MS = 6 * 3600 * 1000;

interface NewsState {
  remote: Article[];
  checkedAt: string | null;
  set: (remote: Article[]) => void;
}

const useNews = create<NewsState>()(
  persist(
    (set) => ({
      remote: [],
      checkedAt: null,
      set: (remote) => set({ remote, checkedAt: new Date().toISOString() }),
    }),
    { name: 'fitlab-news', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

/** Prüft einen Eintrag aus news.json; unvollständige Artikel werden ignoriert. */
export function validArticle(x: unknown): x is Article {
  const a = x as Article;
  return (
    !!a &&
    typeof a.id === 'string' &&
    typeof a.title === 'string' &&
    typeof a.summary === 'string' &&
    typeof a.practice === 'string' &&
    typeof a.date === 'string' &&
    a.category in CATEGORY_COLOR &&
    Array.isArray(a.findings) &&
    a.findings.every((f) => typeof f === 'string') &&
    !!a.source &&
    typeof a.source.title === 'string' &&
    typeof a.source.authors === 'string' &&
    typeof a.source.year === 'number'
  );
}

/** Eingebaute und nachgeladene Artikel zusammen; bei gleicher id gewinnt die neuere Fassung aus dem Netz. */
export function mergeArticles(builtIn: Article[], remote: Article[]): Article[] {
  const byId = new Map(builtIn.map((a) => [a.id, a]));
  for (const a of remote) byId.set(a.id, a);
  return [...byId.values()];
}

let inFlight = false;
async function refresh(force = false) {
  const { checkedAt, set } = useNews.getState();
  if (inFlight || (!force && checkedAt && Date.now() - +new Date(checkedAt) < CHECK_EVERY_MS)) return;
  inFlight = true;
  try {
    const res = await fetch(`${NEWS_URL}?t=${Math.floor(Date.now() / CHECK_EVERY_MS)}`, { cache: 'no-store' });
    if (!res.ok) return;
    const data = (await res.json()) as { articles?: unknown[] };
    set((data.articles ?? []).filter(validArticle));
  } catch {
    // offline oder Seite nicht erreichbar: eingebaute Artikel reichen
  } finally {
    inFlight = false;
  }
}

/** Alle Artikel; lädt beim ersten Aufruf (höchstens alle 6 Stunden) neue aus dem Netz. */
export function useArticles(): Article[] {
  const remote = useNews((s) => s.remote);
  useEffect(() => {
    refresh();
  }, []);
  return mergeArticles(ARTICLES, remote);
}

export const refreshNews = () => refresh(true);
