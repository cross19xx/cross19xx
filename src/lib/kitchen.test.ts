import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseKitchenRow } from './kitchen.ts';

describe('parseKitchenRow', () => {
  it('round-trips a well-formed row into a typed project', () => {
    const project = parseKitchenRow({
      slug: 'demo-app',
      title: 'Demo App',
      summary: 'A demo project.',
      tags: '["kotlin","compose"]',
      platforms:
        '{"android":{"status":"done","url":"https://example.com"},"ios":{"status":"building"}}',
      updated_at: 1720000000,
    });

    assert.deepEqual(project, {
      slug: 'demo-app',
      title: 'Demo App',
      summary: 'A demo project.',
      tags: ['kotlin', 'compose'],
      platforms: {
        android: { status: 'done', url: 'https://example.com' },
        ios: { status: 'building' },
      },
      updatedAt: 1720000000,
    });
  });

  describe('tags tolerance', () => {
    const cases: { name: string; tags: unknown; expected: string[] }[] = [
      { name: 'invalid JSON falls back to empty', tags: '{not json', expected: [] },
      { name: 'JSON object (non-array) falls back to empty', tags: '{"a":1}', expected: [] },
      { name: 'JSON scalar (non-array) falls back to empty', tags: '42', expected: [] },
      { name: 'missing column falls back to empty', tags: undefined, expected: [] },
      {
        name: 'non-string array values are coerced to strings',
        tags: '[1,true,null,"x"]',
        expected: ['1', 'true', 'null', 'x'],
      },
    ];

    for (const { name, tags, expected } of cases) {
      it(name, () => {
        const project = parseKitchenRow({ slug: 's', title: 't', summary: 'm', tags });
        assert.deepEqual(project.tags, expected);
      });
    }
  });

  describe('platforms tolerance', () => {
    const cases: { name: string; platforms: unknown }[] = [
      { name: 'invalid JSON falls back to empty', platforms: '{oops' },
      { name: 'JSON null falls back to empty', platforms: 'null' },
      { name: 'JSON scalar falls back to empty', platforms: '7' },
      { name: 'missing column falls back to empty', platforms: undefined },
    ];

    for (const { name, platforms } of cases) {
      it(name, () => {
        const project = parseKitchenRow({ slug: 's', title: 't', summary: 'm', platforms });
        assert.deepEqual(project.platforms, {});
      });
    }
  });

  describe('updated_at tolerance', () => {
    it('missing updated_at becomes 0', () => {
      const project = parseKitchenRow({ slug: 's', title: 't', summary: 'm' });
      assert.equal(project.updatedAt, 0);
    });

    it('numeric string updated_at is coerced to a number', () => {
      const project = parseKitchenRow({
        slug: 's',
        title: 't',
        summary: 'm',
        updated_at: '1720000000',
      });
      assert.equal(project.updatedAt, 1720000000);
    });
  });
});
