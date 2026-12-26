/**
 * Type Compatibility — Containment-based type comparison
 *
 * The spec defines the minimum required type. The DDL/OpenAPI satisfies the
 * requirement if its type can hold all values of the spec type (equal or wider).
 */

// @implements CHECK-1005, CHECK-1012
interface ParsedType {
  base: string;
  length?: number;
  precision?: number;
  scale?: number;
}

// @implements CHECK-1005, CHECK-1012
const ALIASES: Record<string, string> = {
  INTEGER: 'INT',
  BOOL: 'BOOLEAN',
  REAL: 'FLOAT',
  'DOUBLE PRECISION': 'DOUBLE',
  SERIAL: 'INT',
  BIGSERIAL: 'BIGINT',
  SMALLSERIAL: 'SMALLINT',
  TIMESTAMPTZ: 'TIMESTAMP',
  'TIMESTAMP WITH TIME ZONE': 'TIMESTAMP',
  'TIMESTAMP WITHOUT TIME ZONE': 'TIMESTAMP',
  'CHARACTER VARYING': 'VARCHAR',
  CHARACTER: 'CHAR',
  INT2: 'SMALLINT',
  INT4: 'INT',
  INT8: 'BIGINT',
  FLOAT4: 'FLOAT',
  FLOAT8: 'DOUBLE',
  NUMERIC: 'DECIMAL',
};

/** The types whose length is compared across the type names too */
// @implements CHECK-1005, CHECK-1012
const STRING_CHAIN = ['CHAR', 'VARCHAR', 'TEXT'];

// @implements CHECK-1005, CHECK-1012
const CONTAINMENT_CHAINS: string[][] = [
  ['SMALLINT', 'INT', 'BIGINT'],
  ['FLOAT', 'DOUBLE'],
  STRING_CHAIN,
  ['INTEGER', 'NUMBER'],
];

// @implements CHECK-1005, CHECK-1012
function parseType(raw: string): ParsedType {
  const trimmed = raw.trim().toUpperCase();

  const match = trimmed.match(/^([A-Z\s]+?)(?:\(\s*(\d+)(?:\s*,\s*(\d+))?\s*\))?$/);
  if (!match) {
    return { base: trimmed };
  }

  const base = match[1].trim();

  return {
    base,
    length: match[2] !== undefined ? Number(match[2]) : undefined,
    precision: match[2] !== undefined ? Number(match[2]) : undefined,
    scale: match[3] !== undefined ? Number(match[3]) : undefined,
  };
}

// @implements CHECK-1005, CHECK-1012
function normalize(base: string): string {
  return ALIASES[base] ?? base;
}

// @implements CHECK-1005, CHECK-1012
function findAllChainPositions(
  base: string,
  chains: string[][],
): Array<{ chain: string[]; index: number }> {
  const results: Array<{ chain: string[]; index: number }> = [];
  const resolved = normalize(base);
  for (const chain of chains) {
    let idx = chain.indexOf(base);
    if (idx === -1) idx = chain.indexOf(resolved);
    if (idx !== -1) results.push({ chain, index: idx });
  }
  return results;
}

/** Whether the lengths allow it; a type that gives none does not restrict */
// @implements CHECK-1005, CHECK-1012
function fitsLength(spec: ParsedType, ddl: ParsedType): boolean {
  return spec.length === undefined || ddl.length === undefined || ddl.length >= spec.length;
}

/** Whether a DECIMAL has the integer digits and the decimal places of another; an omitted scale is 0 */
// @implements CHECK-1005, CHECK-1012
function fitsDecimal(spec: ParsedType, ddl: ParsedType): boolean {
  if (spec.precision === undefined || ddl.precision === undefined) return true;
  const specScale = spec.scale ?? 0;
  const ddlScale = ddl.scale ?? 0;
  return ddlScale >= specScale && ddl.precision - ddlScale >= spec.precision - specScale;
}

/**
 * Returns true if ddlType can hold all values representable by specType.
 *
 * Containment rules:
 * - Numeric: SMALLINT ⊂ INT ⊂ BIGINT, FLOAT ⊂ DOUBLE
 * - String: CHAR ⊂ VARCHAR ⊂ TEXT
 * - The length of one type name, and of two string types, must be >= spec where both give one
 * - DECIMAL (NUMERIC): integer digits (precision - scale) and scale must be >= spec
 * - OpenAPI: integer ⊂ number
 */
// @implements CHECK-1005, CHECK-1012
export function isTypeContainedBy(specType: string, ddlType: string): boolean {
  const spec = parseType(specType);
  const ddl = parseType(ddlType);

  const specNorm = normalize(spec.base);
  const ddlNorm = normalize(ddl.base);

  if (specNorm === ddlNorm) {
    if (specNorm === 'DECIMAL') return fitsDecimal(spec, ddl);
    return fitsLength(spec, ddl);
  }

  const specPositions = findAllChainPositions(spec.base, CONTAINMENT_CHAINS);
  const ddlPositions = findAllChainPositions(ddl.base, CONTAINMENT_CHAINS);

  for (const sp of specPositions) {
    for (const dp of ddlPositions) {
      if (sp.chain === dp.chain) {
        return dp.index >= sp.index && (sp.chain !== STRING_CHAIN || fitsLength(spec, ddl));
      }
    }
  }

  return false;
}
