import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ARTICLES, CATEGORY_COLOR } from '../data/articles.ts';

test('news.json ist gültig und hat keine doppelten ids', () => {
  const data = JSON.parse(fs.readFileSync(new URL('../../public/news.json', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(data.articles));
  const ids = new Set(ARTICLES.map((a) => a.id));
  for (const a of data.articles) {
    assert.ok(a.id && a.title && a.summary && a.practice && /^\d{4}-\d{2}-\d{2}$/.test(a.date), a.id);
    assert.ok(a.category in CATEGORY_COLOR, `${a.id}: Kategorie ${a.category}`);
    assert.ok(Array.isArray(a.findings) && a.findings.length > 0, a.id);
    assert.ok(typeof a.source.year === 'number' && a.source.title && a.source.authors, a.id);
    assert.ok(!ids.has(a.id), `${a.id} doppelt`);
    ids.add(a.id);
  }
});
