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
      
      expect(config.srcDir).toBe('src');
      expect(config.docsDir).toBe('docs');
      expect(config.specsDir).toBe('specs');
    });
    
    it('should load YAML config', async () => {
      const configPath = join(testDir, 'speckeeper.config.yaml');
      writeFileSync(configPath, `
srcDir: custom-src
docsDir: custom-docs
specsDir: custom-specs
`);
      
      const config = await loadConfig(configPath);
      
      expect(config.srcDir).toBe('custom-src');
      expect(config.docsDir).toBe('custom-docs');
      expect(config.specsDir).toBe('custom-specs');
    });
    
    it('should load JSON config', async () => {
      const configPath = join(testDir, 'speckeeper.config.json');
      writeFileSync(configPath, JSON.stringify({
        srcDir: 'json-src',
        docsDir: 'json-docs',
        specsDir: 'json-specs',
      }));
      
      const config = await loadConfig(configPath);
      
      expect(config.srcDir).toBe('json-src');
      expect(config.docsDir).toBe('json-docs');
      expect(config.specsDir).toBe('json-specs');
    });
    
    it('should merge with defaults', async () => {
      const configPath = join(testDir, 'speckeeper.config.yaml');
      writeFileSync(configPath, `
docsDir: custom-docs
`);
      
      const config = await loadConfig(configPath);

      expect(config.srcDir).toBe('src'); // default
      expect(config.docsDir).toBe('custom-docs'); // custom
      expect(config.specsDir).toBe('specs'); // default
    });
  });

  describe('loadConfig rejects a config that exists but cannot be loaded', () => {
    it('rejects malformed YAML', async () => {
      const configPath = join(testDir, 'speckeeper.config.yaml');
      writeFileSync(configPath, 'srcDir: [unterminated\n');

      await expect(loadConfig(configPath)).rejects.toThrow(/Failed to load config/);
    });

    it('rejects malformed JSON', async () => {
      const configPath = join(testDir, 'speckeeper.config.json');
      writeFileSync(configPath, '{ "srcDir": ');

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

    it('rejects an unsupported config file extension', async () => {
      const configPath = join(testDir, 'speckeeper.config.toml');
      writeFileSync(configPath, 'srcDir = "custom-src"\n');

      await expect(loadConfig(configPath)).rejects.toThrow(/Unsupported config file extension/);
    });
  });

  describe('loadConfig resolves a relative config path against the working directory', () => {
    it.each([
      ['a TypeScript config', 'relative.config.ts', "export default { srcDir: 'from-relative' };\n"],
      ['a TypeScript config written with ./', './relative.config.ts', "export default { srcDir: 'from-relative' };\n"],
      ['a JavaScript config', 'relative.config.js', "export default { srcDir: 'from-relative' };\n"],
      ['a YAML config', 'relative.config.yaml', 'srcDir: from-relative\n'],
    ])('loads %s given as %s', async (_kind, given, content) => {
      writeFileSync(join(testDir, given), content);

      const config = await loadConfig(given, testDir);

      expect(config.srcDir).toBe('from-relative');
    });
  });

  describe('findConfigFile', () => {
    it('should find YAML config', () => {
      writeFileSync(join(testDir, 'speckeeper.config.yaml'), 'srcDir: src');
      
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
      writeFileSync(join(testDir, 'speckeeper.config.yaml'), 'srcDir: test');
      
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
