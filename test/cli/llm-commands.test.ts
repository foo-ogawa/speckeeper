/**
 * LLM-backed commands
 *
 * The four commands share one shape: they build a context string and, when
 * --show-prompt is set, return it instead of reaching the runtime. They are
 * covered together so the shared behaviour is asserted once.
 *
 * The runtime (@aaac/runtime) is reached through a single dynamic import in
 * src/agents/orchestrator.ts, so mocking that module is what lets these tests
 * assert that no LLM call happens.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Readable } from 'node:stream';
import { join } from 'node:path';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { parse as parseYaml } from 'yaml';

const executeTask = vi.fn();
vi.mock('@aaac/runtime', () => ({ executeTask }));

const repoRoot = join(import.meta.dirname, '..', '..');
/** The example project the commands read the design of: a project of its own, not the design of speckeeper. */
const configPath = join(repoRoot, 'test', 'fixtures', 'project', 'speckeeper.config.ts');

/** Spec ids the example project declares, read from its design data itself. */
async function declaredSpecIds(): Promise<string[]> {
  const { getSpecsFromConfig } = await import('../../src/core/model.js');
  const design = (await import('../fixtures/project/design/index.ts')).default;
  const ids: string[] = [];
  for (const model of design.models) {
    for (const spec of getSpecsFromConfig(design.specs, model.id) as { id: string }[]) {
      ids.push(spec.id);
    }
  }
  return ids;
}

const impactJson = JSON.stringify({ target: 'FR-100', impactedNodes: [{ id: 'UC-001' }] });

/**
 * The commands that answer --show-prompt, each with the invocation that reaches
 * it. The shared assertion lives in one helper; only the titles are spelled out,
 * because the traceability checker matches them literally in this source.
 */
const showPrompt = {
  auditRequirements: async () => {
    const { commandAuditRequirements } = await import('../../src/cli/audit-requirements.js');
    return commandAuditRequirements({ config: configPath, showPrompt: true });
  },
  proposeTraceLinks: async () => {
    const { commandProposeTraceLinks } = await import('../../src/cli/propose-trace-links.js');
    return commandProposeTraceLinks({ config: configPath, showPrompt: true });
  },
  explainImpact: async () => {
    vi.spyOn(process, 'stdin', 'get').mockReturnValue(
      Readable.from([Buffer.from(impactJson)]) as never,
    );
    const { commandExplainImpact } = await import('../../src/cli/explain-impact-result.js');
    return commandExplainImpact({ showPrompt: true });
  },
  proposeAcceptanceCriteria: async () => {
    const { commandProposeAcceptanceCriteria } = await import(
      '../../src/cli/propose-acceptance-criteria.js'
    );
    return commandProposeAcceptanceCriteria(['FR-100'], { config: configPath, showPrompt: true });
  },
};

async function expectPromptWithoutLlm(run: () => Promise<void | string>): Promise<void> {
  const output = await run();

  expect(typeof output).toBe('string');
  expect((output as string).length).toBeGreaterThan(100);
  expect(executeTask).not.toHaveBeenCalled();
}

// @verifies LLM-1100-03, LLM-1101-03, LLM-1102-03, LLM-1103-03
describe('--show-prompt returns the prompt without reaching the runtime', () => {
  beforeEach(() => {
    executeTask.mockReset();
    vi.restoreAllMocks();
  });

  it('LLM-1100-03 audit-requirements --show-prompt prints the prompt and calls no LLM', async () => {
    await expectPromptWithoutLlm(showPrompt.auditRequirements);
  }, 60_000);

  it('LLM-1101-03 propose-trace-links --show-prompt prints the prompt and calls no LLM', async () => {
    await expectPromptWithoutLlm(showPrompt.proposeTraceLinks);
  }, 60_000);

  it('LLM-1102-03 explain-impact --show-prompt prints the prompt and calls no LLM', async () => {
    await expectPromptWithoutLlm(showPrompt.explainImpact);
  }, 60_000);

  it('LLM-1103-03 propose-acceptance-criteria --show-prompt prints the prompt and calls no LLM', async () => {
    await expectPromptWithoutLlm(showPrompt.proposeAcceptanceCriteria);
  }, 60_000);
});

// @verifies LLM-1100-01, LLM-1100-05
describe('LLM-1100: audit-requirements prompt construction', () => {
  beforeEach(() => {
    executeTask.mockReset();
    vi.restoreAllMocks();
  });

  it('LLM-1100-01 builds the prompt from every registered spec', async () => {
    const { commandAuditRequirements } = await import('../../src/cli/audit-requirements.js');
    const prompt = (await commandAuditRequirements({
      config: configPath,
      showPrompt: true,
    })) as string;

    const ids = await declaredSpecIds();
    expect(ids.length).toBeGreaterThan(5);

    const missing = ids.filter((id) => !prompt.includes(id));
    expect(missing).toEqual([]);
  }, 60_000);

  it('LLM-1100-05 renders a distinct report for each --report-format value', async () => {
    const { formatResult } = await import('../../src/agents/formatter.js');
    const result = {
      status: 'success' as const,
      data: {
        summary: 'one finding',
        riskLevel: 'low',
        findings: [
          { specId: 'FR-100', severity: 'warning', category: 'clarity', message: 'vague' },
        ],
      },
      follow_ups_used: 0,
      retries_used: 0,
    };

    const json = formatResult(result as never, 'json');
    const yaml = formatResult(result as never, 'yaml');
    const text = formatResult(result as never, 'text');

    // json parses as JSON and carries the finding; the other two do not.
    expect(() => JSON.parse(json)).not.toThrow();
    expect(JSON.parse(json)).toMatchObject({ summary: 'one finding' });
    expect(() => JSON.parse(yaml)).toThrow();
    expect(() => JSON.parse(text)).toThrow();

    // yaml uses key: value lines, text is the human report.
    expect(yaml).toMatch(/^\s*summary:/m);
    expect(new Set([json, yaml, text]).size).toBe(3);
  });
});

// @verifies LLM-1101-01, LLM-1101-02, FR-037-01
describe('LLM-1101: propose-trace-links', () => {
  beforeEach(() => {
    executeTask.mockReset();
    vi.restoreAllMocks();
  });

  it('LLM-1101-01 analyses every declared spec and lists the relations already present', async () => {
    const { commandProposeTraceLinks } = await import('../../src/cli/propose-trace-links.js');
    const prompt = (await commandProposeTraceLinks({
      config: configPath,
      showPrompt: true,
    })) as string;

    const ids = await declaredSpecIds();
    const missing = ids.filter((id) => !prompt.includes(id));
    expect(missing).toEqual([]);
    expect(prompt).toContain('Existing Relations');
  }, 60_000);

  it('LLM-1101-02 requires source, target, relation type and confidence on every proposed link', async () => {
    const { TraceLinkResultSchema } = await import('../../src/generated/dsl/handoffs.js');
    const complete = {
      from: 'FR-100',
      relation: 'implements',
      to: 'api.openApi.operation.getUser',
      confidence: 0.8,
      reason: 'operationId matches the requirement',
    };
    const base = { summary: 's', riskLevel: 'low', findings: [], candidateLinks: [complete] };

    expect(TraceLinkResultSchema.safeParse(base).success).toBe(true);

    for (const field of ['from', 'relation', 'to', 'confidence'] as const) {
      const withoutField: Record<string, unknown> = { ...complete };
      delete withoutField[field];
      const parsed = TraceLinkResultSchema.safeParse({ ...base, candidateLinks: [withoutField] });
      expect(parsed.success, `a link without ${field} must be rejected`).toBe(false);
    }

    // confidence is a probability, not a free number.
    expect(
      TraceLinkResultSchema.safeParse({ ...base, candidateLinks: [{ ...complete, confidence: 2 }] })
        .success,
    ).toBe(false);
  });
});

// @verifies LLM-1103, LLM-1103-01, LLM-1105-01, FR-037-01
describe('LLM-1103: propose-acceptance-criteria', () => {
  beforeEach(() => {
    executeTask.mockReset();
    vi.restoreAllMocks();
  });

  it('LLM-1103-01 narrows the prompt to the specs named on the command line', async () => {
    const { commandProposeAcceptanceCriteria } = await import(
      '../../src/cli/propose-acceptance-criteria.js'
    );
    const ids = await declaredSpecIds();
    const target = 'FR-100';
    expect(ids).toContain(target);

    const prompt = (await commandProposeAcceptanceCriteria([target], {
      config: configPath,
      showPrompt: true,
    })) as string;

    expect(prompt).toContain(target);

    // A spec that was not named must not be carried into the prompt.
    const other = ids.find((id) => id !== target && !target.startsWith(id) && !id.startsWith(target));
    expect(other).toBeDefined();
    expect(prompt).not.toContain(other as string);
  }, 60_000);

  it('LLM-1103 tells the LLM to write each criterion in the Given/When/Then form', async () => {
    executeTask.mockResolvedValue({ outcome: { status: 'error', message: 'stop here' }, follow_ups_used: 0, retries_used: 0 });
    vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const { commandProposeAcceptanceCriteria } = await import('../../src/cli/propose-acceptance-criteria.js');
    try {
      await commandProposeAcceptanceCriteria(['FR-100'], { config: configPath, adapter: 'mock' });
    } finally {
      process.exitCode = undefined;
    }

    // the prompt that the runtime makes of what the command hands it: the request, and the task and its agent of the DSL
    const [taskId, { dsl, request }] = executeTask.mock.calls[0] as [string, { dsl: { agents: Record<string, never>; tasks: Record<string, { target_agent: string }> }; request: string }];
    const { buildTaskPrompt } = await vi.importActual<typeof import('@aaac/runtime')>('@aaac/runtime');
    const task = dsl.tasks[taskId]!;
    const prompt = buildTaskPrompt(dsl.agents[task.target_agent]!, task as never, { user_request: request });

    expect(prompt).toContain(request);
    expect(request).not.toContain('Given/When/Then');
    expect(prompt.split('\n').filter((line) => line.includes('Given/When/Then'))).toEqual([expect.stringMatching(/^- Each proposed criterion is written in the Given\/When\/Then form/)]);
  });

  it('LLM-1103-01 rejects a spec ID no spec has with the input-error exit 2 and names it', async () => {
    const { commandProposeAcceptanceCriteria } = await import(
      '../../src/cli/propose-acceptance-criteria.js'
    );

    await expect(
      commandProposeAcceptanceCriteria(['FR-100', 'NOPE-1'], { config: configPath, showPrompt: true }),
    ).rejects.toMatchObject({ exitCode: 2, message: expect.stringContaining('NOPE-1') });
    expect(executeTask).not.toHaveBeenCalled();
  }, 60_000);
});

// @verifies LLM-1211-01, FR-037-01
describe('LLM-1211: the LLM commands run on @aaac/runtime', () => {
  beforeEach(() => {
    executeTask.mockReset();
    vi.restoreAllMocks();
  });

  it('LLM-1211-01 audit-requirements executes its task through @aaac/runtime executeTask', async () => {
    executeTask.mockResolvedValue({
      outcome: {
        status: 'success',
        data: { summary: 'fine', riskLevel: 'low', findings: [] },
        raw: '{}',
      },
      follow_ups_used: 0,
      retries_used: 0,
    });
    const write = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const { commandAuditRequirements } = await import('../../src/cli/audit-requirements.js');

    await commandAuditRequirements({ config: configPath, adapter: 'mock', logFile: 'agent.log', reportFormat: 'json' });

    expect(executeTask).toHaveBeenCalledTimes(1);
    const [taskId, options] = executeTask.mock.calls[0];
    expect(taskId).toBe('audit-requirement-quality');
    expect(options).toMatchObject({
      adapter: 'mock',
      progressLog: { destination: 'file', file: 'agent.log' },
    });
    expect(options.dsl).toBeDefined();
    expect(write.mock.calls.map(c => String(c[0])).join('')).toContain('"summary": "fine"');
  }, 60_000);

  it('LLM-1211-01 --log-file reaches the runtime from the command line', () => {
    const dir = mkdtempSync(join(tmpdir(), 'speckeeper-log-file-'));
    try {
      const logFile = join(dir, 'agent.log');
      spawnSync(
        process.execPath,
        [join(repoRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs'), join(repoRoot, 'src', 'cli', 'index.ts'),
          'audit-requirements', '--config', configPath, '--adapter', 'mock', '--log-file', logFile],
        { cwd: repoRoot, encoding: 'utf-8', timeout: 120_000 },
      );
      expect(existsSync(logFile)).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 150_000);
});

// @verifies LLM-1102-02, FR-037-01
describe('LLM-1102: explain-impact report', () => {
  it('LLM-1102-02 reports an explanation that has no findings, and shows the explanation', async () => {
    const { computeExitCode, formatResult } = await import('../../src/agents/formatter.js');
    const result = {
      taskId: 'explain-impact-result' as const,
      status: 'success' as const,
      data: { summary: 'Small change', riskLevel: 'low' as const, explanation: 'Only the export screen is affected.' },
      raw: '{}',
      prompt: '',
      followUpsUsed: 0,
      retriesUsed: 0,
    };

    expect(computeExitCode(result, {})).toBe(0);
    const text = formatResult(result, 'text');
    expect(text).toContain('Summary: Small change');
    expect(text).toContain('Only the export screen is affected.');
  });
});

// @verifies LLM-1105-01
describe('the LLM commands end a configuration error with the exit 2 the contract declares', () => {
  /** The commands that read the config, each given the path of a config to load */
  const withConfig = {
    'audit-requirements': async (config: string) => {
      const { commandAuditRequirements } = await import('../../src/cli/audit-requirements.js');
      return commandAuditRequirements({ config, showPrompt: true });
    },
    'propose-trace-links': async (config: string) => {
      const { commandProposeTraceLinks } = await import('../../src/cli/propose-trace-links.js');
      return commandProposeTraceLinks({ config, showPrompt: true });
    },
    'propose-acceptance-criteria': async (config: string) => {
      const { commandProposeAcceptanceCriteria } = await import('../../src/cli/propose-acceptance-criteria.js');
      return commandProposeAcceptanceCriteria([], { config, showPrompt: true });
    },
  };

  it.each(Object.entries(withConfig))('%s rejects a config that does not exist with exit code 2', async (_name, run) => {
    await expect(run(join(tmpdir(), 'speckeeper-no-such-config.ts'))).rejects.toMatchObject({ exitCode: 2 });
  });

  it.each(Object.entries(withConfig))('%s rejects a config that does not exist with exit code 2', async (_name, run) => {
    await expect(run(join(tmpdir(), 'speckeeper-no-such-config.ts'))).rejects.toMatchObject({ exitCode: 2 });
  });

  it.each(Object.entries(withConfig))('%s rejects a config that fails to load with exit code 2', async (_name, run) => {
    const dir = mkdtempSync(join(tmpdir(), 'speckeeper-broken-config-'));
    try {
      writeFileSync(join(dir, 'speckeeper.config.yaml'), 'designDir: [unclosed\n');
      await expect(run(join(dir, 'speckeeper.config.yaml'))).rejects.toMatchObject({ exitCode: 2 });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// @verifies LLM-1106-01
describe('LLM-1211: a task whose input is all in its prompt gets no tool', () => {
  beforeEach(() => {
    executeTask.mockReset();
    vi.restoreAllMocks();
  });

  /** The options the command hands the adapter */
  async function adapterOptions(run: () => Promise<unknown>): Promise<{ tools: string[] }> {
    executeTask.mockResolvedValue({ outcome: { status: 'error', message: 'stop here' }, follow_ups_used: 0, retries_used: 0 });
    vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    try {
      await run();
    } finally {
      process.exitCode = undefined;
    }
    expect(executeTask).toHaveBeenCalledTimes(1);
    return executeTask.mock.calls[0][1].adapterOptions as { tools: string[] };
  }

  const config = { config: configPath, adapter: 'mock' };

  it.each([
    ['audit-requirements', async () => (await import('../../src/cli/audit-requirements.js')).commandAuditRequirements(config)],
    ['propose-acceptance-criteria', async () => (await import('../../src/cli/propose-acceptance-criteria.js')).commandProposeAcceptanceCriteria(['FR-100'], config)],
    ['explain-impact', async () => {
      vi.spyOn(process, 'stdin', 'get').mockReturnValue(Readable.from([Buffer.from(impactJson)]) as never);
      return (await import('../../src/cli/explain-impact-result.js')).commandExplainImpact({ adapter: 'mock' });
    }],
  ])('LLM-1211-01 %s runs without a tool', async (_name, run) => {
    expect((await adapterOptions(run)).tools).toEqual([]);
  }, 60_000);

  it('LLM-1211-01 propose-trace-links keeps the tools that read the external artifacts', async () => {
    const run = async () => (await import('../../src/cli/propose-trace-links.js')).commandProposeTraceLinks(config);

    expect((await adapterOptions(run)).tools).toEqual(['Read', 'Glob', 'Grep']);
  }, 60_000);
});

// @verifies LLM-1107
describe('agents prints the resolved definitions of the LLM commands', { timeout: 150_000 }, () => {
  interface Definitions {
    agents: Record<string, unknown>;
    tasks: Record<string, { target_agent: string; result_handoff: string }>;
    handoff_types: Record<string, unknown>;
  }
  const agents = (...args: string[]): string => {
    const result = spawnSync(
      process.execPath,
      [join(repoRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs'), join(repoRoot, 'src', 'cli', 'index.ts'), 'agents', ...args],
      { cwd: repoRoot, encoding: 'utf-8', timeout: 120_000 },
    );
    expect(result.status, result.stderr).toBe(0);
    return result.stdout;
  };

  it('as YAML by default, with the agent and the handoff of every task, and the same as JSON with --format json', async () => {
    const { taskRegistry } = await import('../../src/generated/dsl/index.js');
    const output = agents();

    expect(output.trimStart()).not.toMatch(/^\{/);
    const definitions = parseYaml(output) as Definitions;
    expect(Object.keys(definitions.tasks).sort()).toEqual(Object.keys(taskRegistry).sort());
    for (const { target_agent, result_handoff } of Object.values(definitions.tasks)) {
      expect(definitions.agents).toHaveProperty([target_agent]);
      expect(definitions.handoff_types).toHaveProperty([result_handoff]);
    }
    expect(agents('--format', 'yaml')).toBe(output);
    expect(JSON.parse(agents('--format', 'json'))).toEqual(definitions);
  });
});
