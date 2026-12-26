/**
 * Config Loader Tests
 * 
 * FR-103: Input format diversity - Config file loading verification
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { join } from 'node:path';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import {
  loadConfig,
  findConfigFile,
} from '../../src/utils/config-loader.js';

// @verifies USABILITY-002-01, CONFIG-2, CONFIG-3-01, FR-058-01
describe('FR-103, USABILITY-002: config-loader', () => {
  const testDir = join(process.cwd(), '.test-config');
  
  beforeEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true });
    }
    mkdirSync(testDir, { recursive: true });
  });
  
  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true });
    }
  });
  
  describe('loadConfig', () => {
    it('should return default config when no config file exists', async () => {
      const config = await loadConfig(undefined, testDir);
      
      expect(config.designDir).toBe('design');
      expect(config.docsDir).toBe('docs');
      expect(config.specsDir).toBe('specs');
    });
    
    it('should load YAML config', async () => {
      const configPath = join(testDir, 'speckeeper.config.yaml');
      writeFileSync(configPath, `
designDir: custom-design
docsDir: custom-docs
specsDir: custom-specs
`);
      
      const config = await loadConfig(configPath);
      
      expect(config.designDir).toBe('custom-design');
      expect(config.docsDir).toBe('custom-docs');
      expect(config.specsDir).toBe('custom-specs');
    });
    
    it('should load JSON config', async () => {
      const configPath = join(testDir, 'speckeeper.config.json');
      writeFileSync(configPath, JSON.stringify({
        designDir: 'json-design',
        docsDir: 'json-docs',
        specsDir: 'json-specs',
      }));
      
      const config = await loadConfig(configPath);
      
      expect(config.designDir).toBe('json-design');
      expect(config.docsDir).toBe('json-docs');
      expect(config.specsDir).toBe('json-specs');
    });
    
    it('should merge with defaults', async () => {
      const configPath = join(testDir, 'speckeeper.config.yaml');
      writeFileSync(configPath, `
docsDir: custom-docs
`);
      
      const config = await loadConfig(configPath);

      expect(config.designDir).toBe('design'); // default
      expect(config.docsDir).toBe('custom-docs'); // custom
      expect(config.specsDir).toBe('specs'); // default
    });
  });

  describe('loadConfig rejects a config that exists but cannot be loaded', () => {
    it('rejects malformed YAML', async () => {
      const configPath = join(testDir, 'speckeeper.config.yaml');
      writeFileSync(configPath, 'designDir: [unterminated\n');

      await expect(loadConfig(configPath)).rejects.toThrow(/Failed to load config/);
    });

    it('rejects malformed JSON', async () => {
      const configPath = join(testDir, 'speckeeper.config.json');
      writeFileSync(configPath, '{ "designDir": ');

      await expect(loadConfig(configPath)).rejects.toThrow(/Failed to load config/);
    });

    it('rejects a TypeScript config that throws while loading', async () => {
      const configPath = join(testDir, 'speckeeper.config.ts');
      writeFileSync(configPath, "throw new Error('config exploded');\n");

      await expect(loadConfig(configPath)).rejects.toThrow(/config exploded/);
    });

    it('rejects a config that does not produce an object', async () => {
      const configPath = join(testDir, 'speckeeper.config.yaml');
      writeFileSync(configPath, '# only a comment\n');

      await expect(loadConfig(configPath)).rejects.toThrow(/must export an object/);
    });

    it('rejects a config that exports nothing, and takes an empty one', async () => {
      const forgotten = join(testDir, 'forgotten.config.ts');
      writeFileSync(forgotten, "const config = { designDir: 'custom-design' };\n");
      await expect(loadConfig(forgotten)).rejects.toThrow(`Failed to load config from ${forgotten}: It exports nothing: write "export default" before the settings`);

      const empty = join(testDir, 'empty.config.ts');
      writeFileSync(empty, 'export default {};\n');
      expect((await loadConfig(empty)).designDir).toBe('design');
    });

    it.each(['speckeeper.config.mjs', 'speckeeper.config.cjs'])('rejects a folder whose only config is %s, which is not read', async (name) => {
      // outside this repository, whose config would be found above the folder
      const folder = mkdtempSync(join(tmpdir(), 'speckeeper-unread-'));
      writeFileSync(join(folder, name), '');
      mkdirSync(join(folder, 'below'));
      for (const cwd of [folder, join(folder, 'below')]) {
        await expect(loadConfig(undefined, cwd)).rejects.toThrow(
          `${join(folder, name)} is not read: name the config speckeeper.config.yaml, speckeeper.config.yml, speckeeper.config.json, speckeeper.config.ts or speckeeper.config.js`,
        );
      }

      writeFileSync(join(folder, 'speckeeper.config.yaml'), 'designDir: custom-design\n');
      expect((await loadConfig(undefined, folder)).designDir).toBe('custom-design');
      rmSync(folder, { recursive: true, force: true });
    });

    it('rejects an unsupported config file extension', async () => {
      const configPath = join(testDir, 'speckeeper.config.toml');
      writeFileSync(configPath, 'designDir = "custom-design"\n');

      await expect(loadConfig(configPath)).rejects.toThrow(/Unsupported config file extension/);
    });
  });

  describe('loadConfig resolves a relative config path against the working directory', () => {
    it.each([
      ['a TypeScript config', 'relative.config.ts', "export default { designDir: 'from-relative' };\n"],
      ['a TypeScript config written with ./', './relative.config.ts', "export default { designDir: 'from-relative' };\n"],
      ['a JavaScript config', 'relative.config.js', "export default { designDir: 'from-relative' };\n"],
      ['a YAML config', 'relative.config.yaml', 'designDir: from-relative\n'],
    ])('loads %s given as %s', async (_kind, given, content) => {
      writeFileSync(join(testDir, given), content);

      const config = await loadConfig(given, testDir);

      expect(config.designDir).toBe('from-relative');
    });
  });

  describe('findConfigFile', () => {
    it('should find YAML config', () => {
      writeFileSync(join(testDir, 'speckeeper.config.yaml'), 'designDir: design');
      
      const found = findConfigFile(testDir);
      
      expect(found).toBe(join(testDir, 'speckeeper.config.yaml'));
    });
    
    it('should find JSON config', () => {
      writeFileSync(join(testDir, 'speckeeper.config.json'), '{}');
      
      const found = findConfigFile(testDir);
      
      expect(found).toBe(join(testDir, 'speckeeper.config.json'));
    });
    
    it('should search in specified directory', () => {
      // Note: findConfigFile may also search parent directories
      // This test verifies it can find config in the specified directory
      writeFileSync(join(testDir, 'speckeeper.config.yaml'), 'designDir: test');
      
      const found = findConfigFile(testDir);
      
      // Should find the config in testDir, not parent
      expect(found).toBe(join(testDir, 'speckeeper.config.yaml'));
    });
  });
});

// @verifies CONFIG-2-01
describe('FR-103: the folder the paths of a config are relative to', () => {
  let root: string;
  let sub: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'speckeeper-rootdir-'));
    sub = join(root, 'a', 'b');
    mkdirSync(sub, { recursive: true });
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('is the folder of the config file found above the working directory', async () => {
    writeFileSync(join(root, 'speckeeper.config.yaml'), 'docsDir: docs\n');

    expect((await loadConfig(undefined, sub)).rootDir).toBe(root);
  });

  it('is the working directory when --config names the file', async () => {
    writeFileSync(join(root, 'speckeeper.config.yaml'), 'docsDir: docs\n');

    expect((await loadConfig('../../speckeeper.config.yaml', sub)).rootDir).toBe(sub);
  });

  it('is the working directory without a config file', async () => {
    expect((await loadConfig(undefined, sub)).rootDir).toBe(sub);
  });
});
