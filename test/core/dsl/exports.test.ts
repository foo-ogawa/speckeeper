import { describe, it, expect } from 'vitest';
import * as dsl from '../../../src/core/dsl/index.js';

// @verifies TESTABILITY-015-02
describe('speckeeper/dsl public names', () => {
  it('publishes exactly these values', () => {
    expect(Object.keys(dsl).sort()).toEqual([
      'ImplementsRelationSchema',
      'VerifiedByRelationSchema',
      'annotationScanner',
      'apiRefSchema',
      'arrayMinLength',
      'baseSpecSchema',
      'batchRefSchema',
      'childIdFormat',
      'createAnnotationScanner',
      'ddlScanner',
      'externalRefSchema',
      'externalRefSourceSchema',
      'findTestFiles',
      'iacRefSchema',
      'idFormat',
      'isTypeContainedBy',
      'markdownExporter',
      'openapiScanner',
      'parseTestResults',
      'relationCoverage',
      'requireField',
      'runDeepValidation',
      'runGlobalScan',
      'tableRefSchema',
      'verifyTests',
    ]);
  });
});
