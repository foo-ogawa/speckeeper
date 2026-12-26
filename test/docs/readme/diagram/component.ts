import { z } from 'zod';
import { defineSpecs, Model } from 'speckeeper';
import type { Exporter } from 'speckeeper';
import { baseSpecSchema } from 'speckeeper/dsl';

type Component = z.input<typeof baseSpecSchema>;

class ComponentModel extends Model<typeof baseSpecSchema> {
  readonly id = 'component';
  readonly name = 'Component';
  readonly idPrefix = 'COMP';
  readonly schema = baseSpecSchema;
  // #region exporter
  // design/component.ts, in class ComponentModel extends Model<typeof baseSpecSchema>
  protected exporters: Exporter<Component>[] = [
    {
      format: 'mermaid',
      outputFile: 'architecture.mmd',
      index: (components) =>
        [
          'flowchart LR',
          ...components.map(({ id, name }) => `  ${id}["${name}"]`),
          ...components.flatMap(({ id, relations }) => (relations ?? []).map(({ type, target }) => `  ${id} -->|${type}| ${target}`)),
          '',
        ].join('\n'),
    },
  ];
  // #endregion
}

export default defineSpecs([
  ComponentModel.instance,
  [
    { id: 'COMP-WEB', name: 'Web app', description: 'Shows the orders', relations: [{ type: 'dependsOn', target: 'COMP-API' }] },
    { id: 'COMP-API', name: 'Order API', description: 'Stores the orders' },
  ],
]);
