/**
 * A model with both kinds of exporters, for the tests of `build` and `drift`: a markdown document under docsDir and one JSON file per
 * specification under specsDir. What the exporters write is not the subject of the tests; where `build` puts it, and that `drift` compares it, is.
 */
import { z } from 'zod';
import { Model, RelationSchema } from '../../src/core/model.js';
import type { Exporter } from '../../src/core/model.js';

const AttributeSchema = z.object({
  name: z.string(),
  type: z.string(),
  required: z.boolean().optional(),
  enumValues: z.array(z.string()).optional(),
});

export const EntitySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  attributes: z.array(AttributeSchema),
  relations: z.array(RelationSchema).optional(),
});

export type Entity = z.input<typeof EntitySchema>;

class EntityModel extends Model<typeof EntitySchema> {
  readonly id = 'entity';
  readonly name = 'Entity';
  readonly idPrefix = 'E';
  readonly schema = EntitySchema;
  readonly description = 'Defines entities';

  protected exporters: Exporter<Entity>[] = [
    {
      format: 'markdown',
      index: (specs) => ['# Entities', '', ...specs.map((spec) => `- ${spec.id}: ${spec.name}`)].join('\n'),
      outputFile: 'design/entities.md',
    },
    {
      format: 'json',
      target: 'specs',
      outputDir: 'schemas/entities',
      filename: (spec) => spec.id,
      single: (spec) => {
        for (const attr of spec.attributes) {
          if (attr.type === 'enum' && !attr.enumValues?.length) {
            throw new Error(`${spec.id}.${attr.name}: attribute of type "enum" requires enumValues`);
          }
        }
        return JSON.stringify({ $id: `${spec.id}.json`, title: spec.name, properties: spec.attributes.map((attr) => attr.name) }, null, 2) + '\n';
      },
    },
  ];
}

export { EntityModel };
