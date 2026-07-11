import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { MissingEnvError, renderTemplate } from './render.ts';

export type CliOptions = {
  file: string;
  strict: boolean;
  out: string | null;
  help: boolean;
};

export type CliIo = {
  env?: Record<string, string | undefined>;
  cwd?: string;
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
};

const USAGE = [
  'Usage: yamlgen <template.yml> [--strict] [--out <file>]',
  '',
  'Render ${VAR} and ${VAR:-fallback} tokens from the environment.',
  '  --strict       fail when a token has no value and no fallback',
  '  -o, --out      write rendered output to a file',
  '  -h, --help     show this help',
].join('\n');

export function parseArgs(argv: string[]): CliOptions {
  let file = '';
  let strict = false;
  let out: string | null = null;
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--strict') {
      strict = true;
    } else if (arg === '--out' || arg === '-o') {
      const value = argv[i + 1];
      if (!value || value.startsWith('-')) {
        throw new Error(`${arg} requires a path`);
      }
      out = value;
      i += 1;
    } else if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (arg.startsWith('-')) {
      throw new Error(`unknown option: ${arg}`);
    } else if (file) {
      throw new Error('expected one template file');
    } else {
      file = arg;
    }
  }

  if (!help && !file) {
    throw new Error('missing template file');
  }
  return { file, strict, out, help };
}

export function run(argv: string[], io: CliIo = {}): number {
  const stdout = io.stdout ?? ((text: string) => process.stdout.write(text));
  const stderr = io.stderr ?? ((text: string) => process.stderr.write(text));
  const cwd = io.cwd ?? process.cwd();
  const env = io.env ?? process.env;

  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    stderr(`yamlgen: ${message}\n`);
    return 2;
  }

  if (options.help) {
    stdout(`${USAGE}\n`);
    return 0;
  }

  let template: string;
  try {
    template = readFileSync(resolve(cwd, options.file), 'utf8');
  } catch {
    stderr(`yamlgen: cannot read ${options.file}\n`);
    return 1;
  }

  let rendered: string;
  try {
    rendered = renderTemplate(template, env, options.strict);
  } catch (error) {
    if (error instanceof MissingEnvError) {
      stderr(`yamlgen: missing environment variable ${error.key}\n`);
      return 3;
    }
    const message = error instanceof Error ? error.message : String(error);
    stderr(`yamlgen: ${message}\n`);
    return 1;
  }

  if (options.out) {
    try {
      writeFileSync(resolve(cwd, options.out), rendered);
    } catch {
      stderr(`yamlgen: cannot write ${options.out}\n`);
      return 1;
    }
    return 0;
  }

  stdout(rendered);
  return 0;
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = run(process.argv.slice(2));
}
