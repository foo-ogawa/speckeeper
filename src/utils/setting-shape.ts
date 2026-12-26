/**
 * The form of the settings of the speckeeper config, as each kind of config file (YAML, JSON, TypeScript or JavaScript) is read into the same
 * value, and the errors of a value for its form: a field that is not known, and a value of another form than the field takes.
 */

/**
 * A string, a text (a string that is not empty), a boolean, a number (not NaN or an infinity), a function, a regular expression, `any` (what is not looked into, such as the code of the user), a value (`is`), a list (with `holds`, one that holds that value), one of some strings, one of some forms, or an object of known fields
 * (`fields`, with those it has to have, and `removed`, those that it had once, which are told to be deleted) or of known keys (`keys`, each with the form `value`; without `keys`, of any keys). A field whose value is `undefined` is not there.
 */
// @implements CONFIG-1
export type SettingShape =
  | 'string'
  | 'text'
  | 'boolean'
  | 'number'
  | 'function'
  | 'regexp'
  | 'any'
  | { is: string | boolean }
  | { list: SettingShape; holds?: string }
  | { in: readonly string[] }
  | { oneOf: readonly SettingShape[] }
  | { fields: Readonly<Record<string, SettingShape>>; required?: readonly string[]; removed?: readonly string[]; label?: string }
  | { keys?: readonly string[]; value: SettingShape };

/** The errors of `value` for the form `shape`, each with the path of its field from `at` (empty: the config itself). No value is written, which may be secret: only its kind */
// @implements CONFIG-1
export function settingErrors(value: unknown, shape: SettingShape, at: string): string[] {
  const wrong = (): string[] => [typeof shape === 'object' && 'in' in shape ? `${at} is not ${shapeLabel(shape)}` : `${at} is ${kindOf(value)}: write ${shapeLabel(shape)}`];
  if (shape === 'any') return [];
  if (shape === 'number') return Number.isFinite(value) ? [] : wrong();
  if (shape === 'string' || shape === 'boolean' || shape === 'function') return typeof value === shape ? [] : wrong();
  if (shape === 'regexp') return value instanceof RegExp ? [] : wrong();
  if (shape === 'text') return typeof value === 'string' && value.trim() !== '' ? [] : wrong();
  if ('is' in shape) return value === shape.is ? [] : wrong();
  if ('in' in shape) return typeof value === 'string' && shape.in.includes(value) ? [] : wrong();
  if ('oneOf' in shape) {
    if (shape.oneOf.some((form) => settingErrors(value, form, at).length === 0)) return [];
    // an object is compared with the form of an object, when there is one: its errors name the fields
    const objects = shape.oneOf.filter((form) => typeof form === 'object' && 'fields' in form);
    return objects.length === 1 && value !== null && typeof value === 'object' && !Array.isArray(value) ? settingErrors(value, objects[0]!, at) : wrong();
  }
  if ('list' in shape) {
    if (!Array.isArray(value) || (shape.holds !== undefined && !value.includes(shape.holds))) return wrong();
    return value.flatMap((item, index) => settingErrors(item, shape.list, `${at}[${index}]`));
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return wrong();
  const fields = 'fields' in shape ? shape.fields : Object.fromEntries((shape.keys ?? Object.keys(value)).map((key) => [key, shape.value]));
  const removed = 'fields' in shape ? (shape.removed ?? []) : [];
  const given = value as Record<string, unknown>;
  return [
    ...Object.entries(given).flatMap(([name, field]) => {
      if (removed.includes(name)) return [`${at || 'the config'} has the field "${name}", which has no effect and was removed: delete it`];
      if (!Object.hasOwn(fields, name)) return [`${at || 'the config'} has the field "${name}", which is not known${rightName(name, Object.keys(fields))}`];
      return field === undefined ? [] : settingErrors(field, fields[name]!, at === '' ? name : `${at}.${name}`);
    }),
    ...('fields' in shape ? (shape.required ?? []) : []).filter((name) => given[name] === undefined).map((name) => `${at} has no field "${name}"`),
  ];
}

/** What a value is, without what it holds; `true`, `false`, `null` and a number that is none (NaN, an infinity) hold nothing else */
// @implements CONFIG-1
function kindOf(value: unknown): string {
  if (value === null || value === undefined || typeof value === 'boolean' || (typeof value === 'number' && !Number.isFinite(value))) return String(value);
  if (Array.isArray(value)) return 'a list';
  if (value instanceof RegExp) return 'a regular expression';
  return typeof value === 'object' ? 'an object' : `a ${typeof value}`;
}

/** What to write for a name that is not known: the known name that is nearest to it, or all of them when none is near */
// @implements CONFIG-1
function rightName(name: string, known: string[]): string {
  const [nearest] = known.map((right) => ({ right, letters: differentLetters(name, right) })).sort((a, b) => a.letters - b.letters);
  return nearest !== undefined && nearest.letters <= 2 && nearest.letters < name.length / 2 ? `: write "${nearest.right}"` : ` (the fields: ${known.join(', ')})`;
}

/** How many letters to add, to drop or to replace to make one name of the other */
// @implements CONFIG-1
function differentLetters(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, at) => at);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)));
    row = next;
  }
  return row[b.length]!;
}

// @implements CONFIG-1
function shapeLabel(shape: SettingShape): string {
  if (shape === 'string') return 'a string';
  if (shape === 'text') return 'a text that is not empty';
  if (shape === 'boolean') return 'true or false';
  if (shape === 'regexp') return 'a regular expression';
  if (shape === 'number' || shape === 'function' || shape === 'any') return `a ${shape}`;
  if ('is' in shape) return String(shape.is);
  if ('list' in shape) return shape.holds === undefined ? 'a list' : `a list with ${shape.holds}`;
  if ('in' in shape) return `one of ${shape.in.join(', ')}`;
  if ('oneOf' in shape) return shape.oneOf.map(shapeLabel).join(' or ');
  return 'fields' in shape ? (shape.label ?? 'an object') : 'an object';
}
