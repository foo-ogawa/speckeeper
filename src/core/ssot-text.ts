/**
 * The text that a `ssot_text` marker block of a document holds: the one place that says it, for the embed that writes it (`speckeeper/embedoc`) and for
 * the check that the text of a document is still the one of the SSOT (`ssot-rules.ts`).
 */

/**
 * The text field `field` of an Instance; without `field`, the text of an explanation (`speckeeper.explanation`) and the statement of any other Instance.
 * `problem` says why there is none: the field is missing or is no text.
 */
// @implements DOCS-1, DOCS-14
export function ssotTextOf(contract: string, value: Readonly<Record<string, unknown>>, field = contract === 'speckeeper.explanation' ? 'text' : 'statement'): { text: string } | { problem: string } {
  const text = value[field];
  if (typeof text !== 'string') return { problem: `the field ${field} of ${String(value['id'])} is ${text === undefined ? 'missing' : 'not a string'}` };
  // A block scalar ends with a line feed; embedoc writes the line feed after the content.
  return { text: text.replace(/\n$/, '') };
}
