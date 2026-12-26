/**
 * The embed `test_example` of `speckeeper/embedoc` (src/embedoc/index.ts).
 *
 * Test design:
 *  - Question: does `test_example` write only the lines of the named region of a test file — without its `#region` and `#endregion`
 *    lines and the common indentation, in a code block of the language of the file — and with `fence="none"` the lines as written?
 *    Source: the marker `<!--@embedoc:test_example file="…" region="…" fence="none"-->`; the region is `// #region <name>` …
 *    `// #endregion`, `# #region <name>` … `# #endregion` in the languages whose comments start with `#`. Method: made-up test files
 *    rendered through the definition with embedoc's own Markdown helper. Criterion: the exact content, which holds none of the lines
 *    outside the region.
 *  - Question: does it fail the build when the region is missing, not closed or declared twice, or `fence` has another value? Source:
 *    as above (the error names the document, the file and the region; a whole file is not written). Method: a file per case.
 *    Criterion: an error that names the document, the file and the region.
 */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createMarkdownHelper } from 'embedoc';
import { testExample } from '../../src/embedoc/index.ts';

const folder = mkdtempSync(join(tmpdir(), 'speckeeper-test-example-'));

function file(name: string, content: string): string {
  const path = join(folder, name);
  writeFileSync(path, content);
  return path;
}

const render = (params: Record<string, string>) =>
  testExample.render({ params, frontmatter: {}, datasources: {}, markdown: createMarkdownHelper(), filePath: '/project/docs/guide.md' });

const ORDERS_TEST = `import { describe, it } from 'vitest';

describe('orders', () => {
  // #region basic-usage
  it('places an order', () => {
    const order = place({ items: 1 });

    // #region inner
    expect(order.id).toBeDefined();
    // #endregion
  });
  // #endregion

  it('is not part of the example', () => {});
});
`;

// @verifies DOCS-7
describe('test_example writes the lines of a region', () => {
  it('writes the region without its markers and the common indentation, in a code block of the language of the file', async () => {
    const path = file('orders.test.ts', ORDERS_TEST);

    expect(await render({ file: path, region: 'basic-usage' })).toEqual({
      content: [
        '```typescript',
        "it('places an order', () => {",
        '  const order = place({ items: 1 });',
        '',
        '  // #region inner',
        '  expect(order.id).toBeDefined();',
        '  // #endregion',
        '});',
        '```',
      ].join('\n'),
    });
    expect(await render({ file: path, region: 'inner' })).toEqual({ content: '```typescript\nexpect(order.id).toBeDefined();\n```' });
  });

  it('reads the regions of a language whose comments start with #', async () => {
    const path = file('test_orders.py', 'import orders\n\n# #region place\ndef test_place():\n    assert orders.place(1)\n# #endregion\n');

    expect(await render({ file: path, region: 'place' })).toEqual({ content: '```python\ndef test_place():\n    assert orders.place(1)\n```' });
  });

  it('writes the lines as they are with fence="none", code blocks and indentation included', async () => {
    const document = ['  # Guide', '', '  ```sh', '  npm test', '  ```', '<!--@embedoc:ssot_text id="TX-1"-->', '<!--@embedoc:end-->'];
    const path = file('docs.test.ts', ['const GUIDE = `', '// #region guide', ...document, '// #endregion', '`;', ''].join('\n'));

    expect(await render({ file: path, region: 'guide', fence: 'none' })).toEqual({ content: document.join('\n') });
  });
});

// @verifies DOCS-7
describe('test_example fails the build of embedoc', () => {
  it.each([
    ['a region that does not exist', 'orders.test.ts', ORDERS_TEST, { region: 'advanced' }, 'the region does not exist'],
    ['a region that is not closed', 'open.test.ts', "// #region basic\nit('x', () => {});\n", { region: 'basic' }, 'the region is not closed by #endregion'],
    [
      'a region declared twice',
      'twice.test.ts',
      '// #region basic\na();\n// #endregion\n// #region basic\nb();\n// #endregion\n',
      { region: 'basic' },
      'the region is declared more than once',
    ],
    ['a fence other than none', 'orders.test.ts', ORDERS_TEST, { region: 'basic-usage', fence: 'markdown' }, 'fence must be "none"'],
    ['a file without a language name', 'orders.test.txt', ORDERS_TEST, { region: 'basic-usage' }, 'the file has no language name'],
  ])('for %s', async (_, name, content, params, problem) => {
    const path = file(name, content);

    await expect(render({ file: path, ...params })).rejects.toThrow(`test_example in /project/docs/guide.md: ${path}, region ${params.region}: ${problem}`);
  });

  it('for a marker without the region, rather than writing the whole file', async () => {
    await expect(render({ file: file('orders.test.ts', ORDERS_TEST) })).rejects.toThrow('the `region` parameter is required');
  });
});
