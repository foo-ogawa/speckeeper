/**
 * The version of this speckeeper package. The builds inline it, so it does not
 * depend on where the built file is put.
 */
import packageJson from '../../package.json' with { type: 'json' };

export const VERSION: string = packageJson.version;
