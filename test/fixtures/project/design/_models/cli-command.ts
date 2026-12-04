/**
 * CLI Command Model Definition
 *
 * Declares the commands of the example program and checks them against the program source as external SSOT verification.
 */
import { z } from 'zod';
import { Model, RelationSchema } from '../../../../../src/core/model.ts';
import type { ExternalChecker, CheckResult, ModelLevel } from '../../../../../src/core/model.ts';

export const CLICommandSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  relations: z.array(RelationSchema).optional(),
});

export type CLICommand = z.infer<typeof CLICommandSchema>;

/** The generated program every command specification is checked against */
const PROGRAM_PATH = 'src/generated/program.ts';

class CLICommandModel extends Model<typeof CLICommandSchema> {
  readonly id = 'cli-command';
  readonly name = 'CLICommand';
  readonly idPrefix = 'CMD';
  readonly schema = CLICommandSchema;
  readonly description = 'Defines CLI command specifications';
  protected modelLevel: ModelLevel = 'L3';

  protected externalChecker: ExternalChecker<CLICommand> = {
    targetType: 'typescript',
    sourcePath: () => PROGRAM_PATH,
    check: (spec, externalData): CheckResult => {
      const declared = String(externalData).includes(`.command('${spec.name}')`);
      return {
        success: declared,
        errors: declared
          ? []
          : [{ message: `Command '${spec.name}' is not defined in ${PROGRAM_PATH}`, specId: spec.id, field: 'name' }],
        warnings: [],
      };
    },
  };
}

export { CLICommandModel };
