/* global console */
// #region validate
import { directorySource, validate } from 'speckeeper/ssot';

const report = await validate(directorySource('.'), {});
if (!report.valid) console.log(report.violations);
// #endregion
console.log(`valid: ${report.valid}`);
