/**
 * CONVERSION-1104: TypeScript to YAML conversion — speckeeper convert
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parse as parseYaml } from 'yaml';
import { runConvert } from '../../src/cli/convert.js';
import { defineSpecs } from '../../src/core/model.js';

const termSpecs = [
  { id: 'TERM-001', term: 'SSoT', definition: 'Single Source of Truth', category: 'acronym' },
  { id: 'TERM-002', term: 'DSL', definition: 'Domain Specific Language', category: 'technical' },
];

/**
 * Writes a spec module whose default export has the shape defineSpecs() builds.
 * runConvert() imports the file, so it has to stand alone as ESM.
 */
function writeSpecModule(dir: string, filename: string): string {
  const path = join(dir, filename);
  writeFileSync(
    path,
    `export default { entries: [{ model: { id: 'term' }, data: ${JSON.stringify(termSpecs)} }] };\n`,
  );
  return path;
}

// @verifies CONVERSION-1104-01, CONVERSION-1104-02, CONVERSION-1104-03, CONVERSION-1104-04, FR-035-03
describe('CONVERSION-1104: runConvert', () => {
  let tempDir: string;
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'speckeeper-convert-'));
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(tempDir, { recursive: true, force: true });
  });

  describe('CONVERSION-1104-01: a SpecModule file is converted to equivalent YAML', () => {
    it('CONVERSION-1104-01 writes YAML carrying the model id and every spec of the module', async () => {
      // The fixture mirrors what defineSpecs() produces, which is what the
      // command is specified to read.
      expect(defineSpecs([{ id: 'term' } as never, termSpecs])).toEqual({
        entries: [{ model: { id: 'term' }, data: termSpecs }],
      });

      const source = writeSpecModule(tempDir, 'glossary-01.mjs');

      await runConvert(source);

      const yamlPath = join(tempDir, 'glossary-01.yaml');
      const parsed = parseYaml(readFileSync(yamlPath, 'utf-8'));
      expect(parsed).toEqual({ model: 'term', specs: termSpecs });
    });
  });

  describe('CONVERSION-1104-02: output defaults to the source filename with a .yaml extension', () => {
    it('CONVERSION-1104-02 writes next to the source file with the extension replaced', async () => {
      const source = writeSpecModule(tempDir, 'glossary-02.mjs');

      await runConvert(source);

      expect(existsSync(join(tempDir, 'glossary-02.yaml'))).toBe(true);
      expect(existsSync(source)).toBe(true);
    });
  });

  describe('CONVERSION-1104-03: --output selects a custom output path', () => {
    it('CONVERSION-1104-03 writes to the path given by output and not to the default path', async () => {
      const source = writeSpecModule(tempDir, 'glossary-03.mjs');
      const customPath = join(tempDir, 'nested-output.yaml');

      await runConvert(source, { output: customPath });

      expect(existsSync(customPath)).toBe(true);
      expect(existsSync(join(tempDir, 'glossary-03.yaml'))).toBe(false);
      const parsed = parseYaml(readFileSync(customPath, 'utf-8'));
      expect(parsed).toMatchObject({ model: 'term' });
    });
  });

  describe('CONVERSION-1104-04: --dry-run previews the conversion without writing', () => {
    it('CONVERSION-1104-04 prints the YAML and leaves no output file behind', async () => {
      const source = writeSpecModule(tempDir, 'glossary-04.mjs');

      await runConvert(source, { dryRun: true });

      expect(existsSync(join(tempDir, 'glossary-04.yaml'))).toBe(false);
      const output = logSpy.mock.calls.map(c => String(c[0])).join('\n');
      expect(output).toContain('model: term');
      expect(output).toContain('TERM-001');
    });
  });
});

// @verifies CONVERSION-1104-02, CONVERSION-1104-04
describe('CONVERSION-1104: convert does not overwrite a file', () => {
  let tempDir: string;
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'speckeeper-convert-'));
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    process.exitCode = undefined;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(tempDir, { recursive: true, force: true });
  });

  it.each([
    ['the default output', 'glossary-05.yaml', false],
    ['the file --output names', 'mine.yaml', true],
  ])('CONVERSION-1104-02 exits 1 and keeps %s that already exists', async (_name, file, named) => {
    const source = writeSpecModule(tempDir, 'glossary-05.mjs');
    const existing = join(tempDir, file);
    writeFileSync(existing, '# user file\n');

    await runConvert(source, named ? { output: existing } : {});

    expect(process.exitCode).toBe(1);
    expect(readFileSync(existing, 'utf-8')).toBe('# user file\n');
  });

  it('CONVERSION-1104-04 --dry-run previews although the output exists', async () => {
    const source = writeSpecModule(tempDir, 'glossary-06.mjs');
    writeFileSync(join(tempDir, 'glossary-06.yaml'), '# user file\n');

    await runConvert(source, { dryRun: true });

    expect(process.exitCode).toBeUndefined();
    expect(logSpy.mock.calls.map(c => String(c[0])).join('\n')).toContain('TERM-001');
    expect(readFileSync(join(tempDir, 'glossary-06.yaml'), 'utf-8')).toBe('# user file\n');
  });
});
