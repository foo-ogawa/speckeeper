// Writes what the product runs from its contracts, and with --check reports a difference as a failure: the checks of `speckeeper lint`
// (contracts/) to src/ssot/generated, and the renderers of the files `speckeeper scaffold` writes (renderers/scaffold/) to
// src/scaffold/generated. `ssot-contracts compile-behaviors` reads the contracts of ssot.config.yaml, which are those of the
// self-inspection of this repository, so the configuration of each output is given here.
import { compileBehaviors, directorySource } from 'ssot-contracts';

// @implements BUILD-303
const outputs = [
  { contracts: ['contracts'], out: 'src/ssot/generated' },
  { contracts: ['renderers/scaffold'], out: 'src/scaffold/generated', embed: ['renderers/scaffold/*.yaml'], embedText: ['renderers/scaffold/*.hbs'] },
];
// @implements BUILD-303
for (const { contracts, ...options } of outputs) {
  const source = directorySource('.', { config: { contracts, instances: [] } });
  const report = await compileBehaviors(source, { ...options, validators: true, check: process.argv.includes('--check') });
  for (const file of report.files.filter((f) => f.status !== 'unchanged')) console.log(`${file.status}: ${file.path}`);
  if (report.files.some((f) => f.status === 'drift')) process.exitCode = 1;
}
