/**
 * Core DSL — Base spec schema
 *
 * Common schema fields shared by all models: id, name, description, relations.
 * Models extend this with domain-specific fields via `.extend()`.
 */
import { z } from 'zod';
import { RelationSchema } from '../relation.js';

/** The fields that every spec has (`id`, `name`, `description`, `relations`), for a model to extend with its own fields. */
// @implements COMMON-107
export const baseSpecSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  relations: z.array(RelationSchema).optional(),
});

// @implements COMMON-107
export type BaseSpec = z.infer<typeof baseSpecSchema>;
