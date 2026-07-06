export type EnvMap = Record<string, string | undefined>;

export class MissingEnvError extends Error {
  readonly key: string;

  constructor(key: string) {
    super(`missing environment variable: ${key}`);
    this.name = 'MissingEnvError';
    this.key = key;
  }
}

const KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function renderTemplate(
  template: string,
  env: EnvMap,
  strict = false,
): string {
  let out = '';
  let cursor = 0;
  while (true) {
    const start = template.indexOf('${', cursor);
    if (start === -1) {
      out += template.slice(cursor);
      break;
    }
    out += template.slice(cursor, start);
    const end = template.indexOf('}', start + 2);
    if (end === -1) {
      out += template.slice(start);
      break;
    }
    const body = template.slice(start + 2, end);
    const sep = body.indexOf(':-');
    const key = sep === -1 ? body : body.slice(0, sep);
    const fallback = sep === -1 ? undefined : body.slice(sep + 2);
    if (!KEY.test(key)) {
      out += template.slice(start, end + 1);
      cursor = end + 1;
      continue;
    }
    const value = env[key];
    if (value !== undefined) {
      out += value;
    } else if (fallback !== undefined) {
      out += fallback;
    } else if (strict) {
      throw new MissingEnvError(key);
    }
    cursor = end + 1;
  }
  return out;
}

export function findPlaceholders(template: string): string[] {
  const keys = new Set<string>();
  let cursor = 0;
  while (true) {
    const start = template.indexOf('${', cursor);
    if (start === -1) break;
    const end = template.indexOf('}', start + 2);
    if (end === -1) break;
    const body = template.slice(start + 2, end);
    const sep = body.indexOf(':-');
    const key = sep === -1 ? body : body.slice(0, sep);
    if (KEY.test(key)) keys.add(key);
    cursor = end + 1;
  }
  return [...keys].sort();
}

export function hasPlaceholders(template: string): boolean {
  return findPlaceholders(template).length > 0;
}
