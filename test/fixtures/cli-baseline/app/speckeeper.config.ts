// Input of test/cli-baseline.test.ts: a project whose design has lint findings, external sources and a review check.
import { defineConfig } from 'speckeeper';
import design from './design/index.ts';

export default defineConfig({
  projectName: 'baseline',
  models: design.models,
  specs: design.specs,
  sources: [
    { type: 'openapi', paths: ['api/*.yaml'], relation: 'implements' },
    { type: 'ddl', paths: ['db/*.sql'], relation: 'implements' },
    { type: 'annotation', paths: ['src/**/*.ts'], relation: 'implements' },
    { type: 'annotation', paths: ['tests/**/*.ts'], relation: 'verifiedBy' },
  ],
  coverage: { transitiveRelations: ['satisfies'], threshold: 60 },
  review: {
    gate: { stale: 'warning' },
    checks: [
      {
        id: 'req-clear',
        description: 'Each requirement is clear',
        select: () => [
          { id: 'REQ-001', specIds: ['REQ-001'] },
          { id: 'REQ-002', specIds: ['REQ-002'] },
        ],
        prompt: 'Report statements of the requirement that cannot be verified.',
      },
    ],
  },
});
