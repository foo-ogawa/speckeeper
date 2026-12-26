/**
 * The files of the specs in the output of lint and check
 */
import { readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import type { SpecEntry } from '../core/model.js';
import type { SsotSpecs } from '../core/ssot-specs.js';
import { toPosixPath } from '../core/paths.js';
import { specBlockStarts } from '../core/spec-id.js';

/** Where a spec is written: the path from the root of the project, and the line of its `id` when the file states it as `id: <ID>` */
// @implements TRANSPARENCY-007
export interface SpecLocation {
  file: string;
  line?: number;
}

/**
 * The places of a spec that YAML / JSON files hold, by its ID; several for an ID that several files declare. A spec written in
 * TypeScript carries no file, so it has none. A file is read only when one of its specs is asked for.
 */
// @implements TRANSPARENCY-007
export function specLocator(specs: SpecEntry[] | undefined, rootDir: string): (specId: string | undefined) => SpecLocation[] {
  const files = new Map<string, Set<string>>();
  for (const spec of (specs ?? []).flatMap(entry => entry.data) as Array<{ id?: string; _sourceFile?: string } | undefined>) {
    if (spec?.id === undefined || spec._sourceFile === undefined) continue;
    files.set(spec.id, (files.get(spec.id) ?? new Set()).add(resolve(spec._sourceFile)));
  }

  const startsOf = new Map<string, Map<string, number>>();
  const lineOf = (file: string, specId: string): number | undefined => {
    if (!startsOf.has(file)) startsOf.set(file, specBlockStarts(readFileSync(file, 'utf-8').split(/\r?\n/)));
    const start = startsOf.get(file)!.get(specId);
    return start === undefined ? undefined : start + 1;
  };

  return specId => [...(specId === undefined ? [] : files.get(specId) ?? [])].map(file => {
    const line = lineOf(file, specId!);
    return { file: toPosixPath(relative(rootDir, file)), ...(line === undefined ? {} : { line }) };
  });
}

/** The specs with the Instances of the SSOT and their acceptance criteria, each with its file, for `specLocator` */
// @implements CHECK-609
export function withSsotFiles(specs: SpecEntry[] | undefined, ssot: SsotSpecs, rootDir: string): SpecEntry[] {
  const data = [...ssot.items].flatMap(([id, item]) => [id, ...item.criteria.map(criterion => criterion.id)].map(each => ({ id: each, _sourceFile: join(rootDir, item.file) })));
  return [...(specs ?? []), { model: { id: 'ssot', register: () => {} }, data }];
}

/** `<file>:<line>` of every place, on one line */
// @implements TRANSPARENCY-007
export function formatLocations(locations: SpecLocation[]): string {
  return locations.map(({ file, line }) => (line === undefined ? file : `${file}:${line}`)).join(', ');
}
