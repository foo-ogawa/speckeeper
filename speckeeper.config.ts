/**
 * The config of the check of speckeeper on itself: `speckeeper check` in this folder reads the SSOT of speckeeper (`ssot.config.yaml`) and
 * compares it with the sources, the tests and the documents of this repository (FR-026).
 *
 * Every check of `ssot` is on. A line of a role of files names the design items (or the requirements) that its files belong to.
 */
import type { SpeckeeperConfigInput } from './src/core/config-api.js';

export default {
  projectName: 'speckeeper',
  ssot: {
    fragments: [
      {
        sources: [
          'src/**/*.ts',
          '!src/generated/**',
          '!src/ssot/generated/**',
          '!src/scaffold/generated/**',
          'embeds/**/*.ts',
          'scripts/**/*.mjs',
          '.github/scripts/**/*.mjs',
          '*.config.ts',
          '*.config.js',
          '*.mjs',
        ],
        tests: ['test/**/*.test.ts'],
      },
    ],
    files: [
      // The jobs that run the checks and the tests on each supported Node.js and operating system
      { files: ['.github/workflows/ci.yml', 'Dockerfile.test', 'docker-compose.test.yml'], items: ['PORTABILITY-002', 'PORTABILITY-003', 'DRIFT-500', 'DOCS-15'] },
      { files: ['.github/workflows/publish.yml', '.github/workflows/release.yml'], items: ['DEPLOYABILITY-010'] },
      { files: ['.github/workflows/npm-audit-remediate.yml'], items: ['DEPLOYABILITY-013'] },
      { files: ['package.json'], items: ['DEPLOYABILITY-010', 'PORTABILITY-002', 'COMPATIBILITY-009', 'TECHNICAL-001', 'CHECK-1018'] },
      { files: ['tsconfig.json'], items: ['COMPATIBILITY-008'] },
      // The files that `speckeeper init` writes as they are into a new project
      { files: ['templates/init/**'], items: ['COMMON-105'] },
      // The agents and the tasks of the LLM commands, and the form of their results
      { files: ['dsl/**/*.yaml', 'agent-contracts.config.yaml', 'components.yaml'], items: ['LLM-1100', 'LLM-1101', 'LLM-1102', 'LLM-1103'] },
      { files: ['cli-contracts.config.yaml'], items: ['TESTABILITY-014'] },
      // What `npm run ssot:generate` compiles into the product: the common checks of lint and the files of scaffold
      { files: ['contracts/*.yaml'], items: ['LINT-401', 'BUILD-303'] },
      { files: ['renderers/scaffold/*.yaml'], items: ['COMMON-106', 'COMMON-111', 'BUILD-303'] },
      // The templates of the files that scaffold writes: the model definitions (that of a model with the guidance of its checker binding), and
      // the data of the specs with the entry of the design in each format
      { files: ['renderers/scaffold/model.ts.hbs'], items: ['COMMON-106', 'IMPACT-703'] },
      { files: ['renderers/scaffold/models-index.ts.hbs'], items: ['COMMON-106'] },
      { files: ['renderers/scaffold/{specs.ts,specs.yaml,index.ts,index-yaml.ts}.hbs'], items: ['COMMON-111'] },
      // The templates of the documents of the design: the pages of docs/design and the sections of ssot/generated
      {
        files: [
          'ssot/renderers/export-{actors,artifacts,cli-commands,components,design-items,directory-entries,entities,glossary,test-refs,usecases}.md.hbs',
          'ssot/renderers/{actor-list-human,artifact-directory-tree,artifact-table,cli-command-ci-list}.md.hbs',
          'ssot/renderers/{requirement-nfr-chapter,requirement-spec-chapter,term-spec-terms,usecase-phase-workflow}.md.hbs',
        ],
        items: ['DOCS-12'],
      },
      // The table of the models, whose content the Contract of the list of models tells
      { files: ['ssot/renderers/models-full-table.md.hbs'], items: ['SSOT-1301'] },
      // The template of specs/index.json
      { files: ['ssot/renderers/export-spec-index.hbs'], items: ['SSOT-1302'] },
      { files: ['embedoc.config.yaml'], items: ['DOCS-1'] },
      // The Contracts that the package ships, each for what it promises: a Contract is a file of a line only by its path
      { files: ['ssot/standard/requirement.contract.yaml', 'ssot/standard/basis.schema.yaml'], items: ['TYPE-1'] },
      { files: ['ssot/standard/design-item.contract.yaml'], items: ['TYPE-2', 'TYPE-3', 'TYPE-9'] },
      { files: ['ssot/standard/decision.contract.yaml'], items: ['TYPE-3', 'TYPE-9'] },
      { files: ['ssot/standard/trace-item.contract.yaml'], items: ['TYPE-4', 'TYPE-9', 'TYPE-11'] },
      { files: ['ssot/standard/language.schema.yaml'], items: ['TYPE-9'] },
      { files: ['ssot/standard/element.contract.yaml'], items: ['TYPE-5', 'TYPE-7', 'TYPE-11'] },
      { files: ['ssot/standard/explanation.contract.yaml'], items: ['TYPE-8'] },
      { files: ['ssot/standard/external.contract.yaml'], items: ['TYPE-11'] },
      { files: ['ssot/standard/role.contract.yaml'], items: ['ROLE-2'] },
      {
        files: ['ssot/standard/requirement.contract.yaml', 'ssot/standard/acceptance-criterion.schema.yaml', 'ssot/standard/usecase.contract.yaml', 'ssot/standard/term.contract.yaml'],
        items: ['TYPE-12'],
      },
      // The files that are the test suite and the source, which the tests of the repository read
      { files: ['artifact-contracts.yaml'], items: ['TESTABILITY-015'] },
    ],
    // Each line: the place, the command that writes it (the comment) and the items
    generated: [
      // `npm run contract:generate` (cli-contracts generate, and scripts/mark-cli-reference.mjs for the mark of the document)
      { files: ['src/generated/{types,schemas,contract,index,policy,program}.ts', 'docs/cli-reference.md'], items: ['TESTABILITY-014'] },
      // `npm run dsl:generate` (agent-runtime generate)
      { files: ['src/generated/dsl/*.ts'], items: ['LLM-1211'] },
      // `npm run ssot:generate` (scripts/compile-contracts.mjs)
      { files: ['src/ssot/generated/**'], items: ['LINT-401', 'BUILD-303'] },
      { files: ['src/scaffold/generated/**'], items: ['COMMON-106', 'COMMON-111', 'BUILD-303'] },
      // `npm run ssot:generate` (ssot-contracts generate)
      { files: ['ssot/generated/*.md', 'docs/design/*.md', 'docs/directory-entries.md'], items: ['SSOT-1301'] },
      { files: ['specs/index.json', 'specs/schemas/entities/*.json'], items: ['SSOT-1302'] },
      // `npm run ssot:generate` (scripts/compile-contracts.mjs): every Contract of ssot.config.yaml, and by its item the checks that a Contract defines
      { files: ['ssot/behaviors/**'], items: ['SSOT-1301'] },
      { files: ['ssot/behaviors/speckeeper.design@*.js'], items: ['DOCS-12'] },
      { files: ['ssot/behaviors/speckeeper.test-ref@*.js'], items: ['TESTABILITY-011', 'TESTABILITY-012', 'TESTABILITY-013'] },
      { files: ['ssot/behaviors/speckeeper.cli-command@*.js'], items: ['TESTABILITY-014'] },
    ],
    vendored: [
      // The runtime files that cli-contracts copies next to the program that it generates
      { files: ['src/generated/{commands,policy-leaf,program-runtime}.ts', 'src/generated/bc/*.ts'], items: ['TESTABILITY-014'] },
    ],
    testSupport: [
      { files: ['test/support/baseline.ts', 'test/support/global-setup.ts'], items: ['TESTABILITY-015'] },
      { files: ['test/support/ssot-project.ts'], items: ['TRACE-1'] },
      { files: ['test/design/design-data.ts'], items: ['TESTABILITY-013'] },
    ],
    testData: [
      // The projects that the examples of the README are taken from, which test/docs/readme.test.ts runs
      { files: ['test/docs/readme/**', 'test/docs/readme/**/.github/**'], items: ['DOCS-7'] },
      { files: ['test/core/dsl/fixtures/*.{yaml,sql}'], items: ['CHECK-1000'] },
      { files: ['test/fixtures/cli-baseline/**', 'test/fixtures/project/**', 'test/fixtures/entity-model.ts'], items: ['TESTABILITY-015'] },
    ],
    requireRequirementTrace: { enforce: false, reason: '13 design items, such as the settings of ssot and the published names, satisfy none of the confirmed requirements' },
    values: true,
    docs: ['README.md', 'docs/**/*.md', 'ssot/*.md'],
    requireUsecase: true,
    coverage: { mode: 'markers' },
  },
} satisfies SpeckeeperConfigInput;
