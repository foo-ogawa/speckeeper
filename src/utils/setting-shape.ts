/**
 * The form of the fields of `ssot` of the speckeeper config, as each kind of config file (YAML, JSON, TypeScript or JavaScript) is read into the same
 * value, and the errors of a value for its form: a field that is not known, and a value of another form than the field takes.
 */

/**
 * A string, a text (a string that is not empty), a boolean, a value (`is`), a list (with `holds`, one that holds that value), one of some strings, one of some forms, or an object of known fields
 * (`fields`, with those it has to have) or of known keys (`keys`, each with the form `value`; without `keys`, of any keys). A field whose value is `undefined` is not there.
 */
// @implements CONFIG-1
export type SettingShape =
  | 'string'
  | 'text'
  | 'boolean'
  | { is: string | boolean }
  | { list: SettingShape; holds?: string }
  | { in: readonly string[] }
  | { oneOf: readonly SettingShape[] }
  | { fields: Readonly<Record<string, SettingShape>>; required?: readonly string[]; label?: string }
  | { keys?: readonly string[]; value: SettingShape };

/** The errors of `value` for the form `shape`, each with the path of its field from `at` */
// @implements CONFIG-1
export function settingErrors(value: unknown, shape: SettingShape, at: string): string[] {
  const wrong = [`${at} is ${JSON.stringify(value) ?? String(value)}: write ${shapeLabel(shape)}`];
  if (shape === 'string' || shape === 'boolean') return typeof value === shape ? [] : wrong;
  if (shape === 'text') return typeof value === 'string' && value.trim() !== '' ? [] : wrong;
  if ('is' in shape) return value === shape.is ? [] : wrong;
  if ('in' in shape) return typeof value === 'string' && shape.in.includes(value) ? [] : wrong;
  if ('oneOf' in shape) {
    if (shape.oneOf.some((form) => settingErrors(value, form, at).length === 0)) return [];
    // an object is compared with the form of an object, when there is one: its errors name the fields
    const objects = shape.oneOf.filter((form) => typeof form === 'object' && 'fields' in form);
    return objects.length === 1 && value !== null && typeof value === 'object' && !Array.isArray(value) ? settingErrors(value, objects[0]!, at) : wrong;
  }
  if ('list' in shape) {
    if (!Array.isArray(value) || (shape.holds !== undefined && !value.includes(shape.holds))) return wrong;
    return value.flatMap((item, index) => settingErrors(item, shape.list, `${at}[${index}]`));
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return wrong;
  const fields = 'fields' in shape ? shape.fields : Object.fromEntries((shape.keys ?? Object.keys(value)).map((key) => [key, shape.value]));
  const given = value as Record<string, unknown>;
  return [
    ...Object.entries(given).flatMap(([name, field]) => {
      if (!Object.hasOwn(fields, name)) return [`${at} has the field "${name}", which is not known (the fields: ${Object.keys(fields).join(', ')})`];
      return field === undefined ? [] : settingErrors(field, fields[name]!, `${at}.${name}`);
    }),
    ...('fields' in shape ? (shape.required ?? []) : []).filter((name) => given[name] === undefined).map((name) => `${at} has no field "${name}"`),
  ];
}

// @implements CONFIG-1
function shapeLabel(shape: SettingShape): string {
  if (shape === 'string') return 'a string';
  if (shape === 'text') return 'a text that is not empty';
  if (shape === 'boolean') return 'true or false';
  if ('is' in shape) return String(shape.is);
  if ('list' in shape) return shape.holds === undefined ? 'a list' : `a list with ${shape.holds}`;
  if ('in' in shape) return `one of ${shape.in.join(', ')}`;
  if ('oneOf' in shape) return shape.oneOf.map(shapeLabel).join(' or ');
  return 'fields' in shape ? (shape.label ?? 'an object') : 'an object';
}
