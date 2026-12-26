/**
 * Core DSL — External SSOT reference schemas
 *
 * A reference points at something owned by an external tool: an OpenAPI
 * operation, a table in a DDL, a resource in an IaC template, a batch
 * definition. Each reference carries the file the target lives in and the
 * identifier that locates it there.
 *
 * Associations to components and entities are declared through the inherited
 * `relations` field, so a reference's links are checked by the same reference
 * integrity rule as every other element.
 */
import { z } from 'zod';
import { baseSpecSchema } from './schema.js';

/**
 * Where an external SSOT target lives.
 */
// @implements MODEL-200
export const externalRefSourceSchema = z.object({
  /** Path or glob of the external SSOT file */
  path: z.string().min(1),
  /** Identifier locating the target inside that file */
  identifier: z.string().min(1),
});

// @implements COMPATIBILITY-010, MODEL-200
export type ExternalRefSource = z.infer<typeof externalRefSourceSchema>;

/**
 * Fields every external SSOT reference shares.
 */
// @implements MODEL-200
export const externalRefSchema = baseSpecSchema.extend({
  source: externalRefSourceSchema,
});

// @implements COMPATIBILITY-010, MODEL-200
export type ExternalRef = z.input<typeof externalRefSchema>;

/** Reference to an OpenAPI operation */
// @implements MODEL-200
export const apiRefSchema = externalRefSchema.extend({
  sourceType: z.literal('openapi').default('openapi'),
});

/** Reference to a table in a DDL or Prisma schema; the built-in scanners read the DDL only */
// @implements MODEL-200
export const tableRefSchema = externalRefSchema.extend({
  sourceType: z.literal('ddl').default('ddl'),
});

/** Reference to a resource in a CloudFormation or Terraform template; no built-in scanner reads the template */
// @implements MODEL-200
export const iacRefSchema = externalRefSchema.extend({
  sourceType: z.literal('iac').default('iac'),
});

/** Reference to a batch definition (Step Functions, EventBridge, ...); no built-in scanner reads the definition */
// @implements MODEL-200
export const batchRefSchema = externalRefSchema.extend({
  sourceType: z.literal('batch').default('batch'),
});

// @implements MODEL-200
export type APIRef = z.input<typeof apiRefSchema>;
// @implements MODEL-200
export type TableRef = z.input<typeof tableRefSchema>;
// @implements MODEL-200
export type IaCRef = z.input<typeof iacRefSchema>;
// @implements MODEL-200
export type BatchRef = z.input<typeof batchRefSchema>;
