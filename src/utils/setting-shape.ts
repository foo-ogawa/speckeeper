/**
 * The form of the fields of the speckeeper config, as each kind of config file (YAML, JSON, TypeScript or JavaScript) is read into the same
 * value, and the errors of a value for its form: a field that is not known, and a value of another form than the field takes.
 */

/**
 * A string, a boolean, a list, one of some strings, one of some forms, an object of known fields (`fields`, with those it has to have) or of
 * known keys (`keys`, each with the form `value`), or `any`: a known field whose value the reader of the field checks. A field whose value is
 * `undefined` is not there.
 */
export type SettingShape =
  | 'string'
  | 'boolean'
  | 'any'
  | { list: SettingShape }
  | { in: readonly string[] }
  | { oneOf: readonly SettingShape[] }
  | { fields: Readonly<Record<string, SettingShape>>; required?: readonly string[] }
  | { keys: readonly string[]; value: SettingShape };

/** The errors of `value` for the form `shape`, each with the path of its field from `at` */
export function settingErrors(value: unknown, shape: SettingShape, at: string): string[] {
  if (shape === 'any') return [];
  const wrong = [`${at} is ${JSON.stringify(value) ?? String(value)}: write ${shapeLabel(shape)}`];
  if (shape === 'string' || shape === 'boolean') return typeof value === shape ? [] : wrong;
  if ('in' in shape) return typeof value === 'string' && shape.in.includes(value) ? [] : wrong;
  if ('oneOf' in shape) return shape.oneOf.some((form) => settingErrors(value, form, at).length === 0) ? [] : wrong;
  if ('list' in shape) return Array.isArray(value) ? value.flatMap((item, index) => settingErrors(item, shape.list, `${at}[${index}]`)) : wrong;
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return wrong;
  const fields = 'fields' in shape ? shape.fields : Object.fromEntries(shape.keys.map((key) => [key, shape.value]));
  const given = value as Record<string, unknown>;
  return [
    ...Object.entries(given).flatMap(([name, field]) => {
      if (!Object.hasOwn(fields, name)) return [`${at} has the field "${name}", which is not known (the fields: ${Object.keys(fields).join(', ')})`];
      return field === undefined ? [] : settingErrors(field, fields[name]!, `${at}.${name}`);
    }),
    ...('fields' in shape ? (shape.required ?? []) : []).filter((name) => given[name] === undefined).map((name) => `${at} has no field "${name}"`),
  ];
}

function shapeLabel(shape: Exclude<SettingShape, 'any'>): string {
  if (shape === 'string') return 'a string';
  if (shape === 'boolean') return 'true or false';
  if ('list' in shape) return 'a list';
  if ('in' in shape) return `one of ${shape.in.join(', ')}`;
  if ('oneOf' in shape) return shape.oneOf.map((form) => (form === 'any' ? 'any value' : shapeLabel(form))).join(' or ');
  return 'an object';
}
