// Writes the checks of `speckeeper lint` (contracts/) to src/ssot/generated, and with --check reports a difference as a failure.
// `ssot-contracts compile-behaviors` reads the contracts of ssot.config.yaml, which are those of the self-inspection of this
// repository, so the configuration of the product contracts is given here.
import { compileBehaviors, directorySource } from 'ssot-contracts';

const source = directorySource('.', { config: { contracts: ['contracts'], instances: [] } });
const report = await compileBehaviors(source, { out: 'src/ssot/generated', validators: true, check: process.argv.includes('--check') });
for (const file of report.files.filter((f) => f.status !== 'unchanged')) console.log(`${file.status}: ${file.path}`);
if (report.files.some((f) => f.status === 'drift')) process.exitCode = 1;
