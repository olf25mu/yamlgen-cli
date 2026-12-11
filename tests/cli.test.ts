import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parseArgs, run } from '../src/cli.ts';

function withTempDir(fn: (dir: string) => void): void {
  const dir = mkdtempSync(join(tmpdir(), 'yamlgen-'));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function capture() {
  let out = '';
  let err = '';
  return {
    stdout: (text: string) => {
      out += text;
    },
    stderr: (text: string) => {
      err += text;
    },
    output: () => out,
    errors: () => err,
  };
}

test('parses strict and out flags', () => {
  const opts = parseArgs(['deploy.yml', '--strict', '--out', 'rendered.yml']);
  assert.equal(opts.file, 'deploy.yml');
  assert.equal(opts.strict, true);
  assert.equal(opts.out, 'rendered.yml');
  assert.equal(opts.help, false);
});

test('parses short out flag', () => {
  const opts = parseArgs(['-o', 'rendered.yml', 'deploy.yml']);
  assert.equal(opts.file, 'deploy.yml');
  assert.equal(opts.out, 'rendered.yml');
});

test('rejects unknown options', () => {
  assert.throws(() => parseArgs(['--wat']), /unknown option/);
});

test('renders a template to stdout', () => {
  withTempDir((dir) => {
    writeFileSync(join(dir, 'deploy.yml'), 'image: ${IMAGE}\n');
    const io = capture();
    const code = run(['deploy.yml'], {
      cwd: dir,
      env: { IMAGE: 'app:v2' },
      stdout: io.stdout,
      stderr: io.stderr,
    });
    assert.equal(code, 0);
    assert.equal(io.output(), 'image: app:v2\n');
    assert.equal(io.errors(), '');
  });
});

test('returns 3 for missing strict variables', () => {
  withTempDir((dir) => {
    writeFileSync(join(dir, 'deploy.yml'), 'image: ${IMAGE}\n');
    const io = capture();
    const code = run(['deploy.yml', '--strict'], {
      cwd: dir,
      env: {},
      stdout: io.stdout,
      stderr: io.stderr,
    });
    assert.equal(code, 3);
    assert.match(io.errors(), /missing environment variable IMAGE/);
  });
});

test('writes rendered output to a file', () => {
  withTempDir((dir) => {
    writeFileSync(join(dir, 'deploy.yml'), 'port: ${PORT:-8080}\n');
    const io = capture();
    const code = run(['deploy.yml', '--out', 'rendered.yml'], {
      cwd: dir,
      env: {},
      stdout: io.stdout,
      stderr: io.stderr,
    });
    assert.equal(code, 0);
    assert.equal(io.output(), '');
    assert.equal(readFileSync(join(dir, 'rendered.yml'), 'utf8'), 'port: 8080\n');
  });
});

test('prints help without a file', () => {
  const io = capture();
  const code = run(['--help'], { stdout: io.stdout, stderr: io.stderr });
  assert.equal(code, 0);
  assert.match(io.output(), /Usage: yamlgen/);
});

test('returns 1 when the template cannot be read', () => {
  withTempDir((dir) => {
    const io = capture();
    const code = run(['missing.yml'], {
      cwd: dir,
      env: {},
      stdout: io.stdout,
      stderr: io.stderr,
    });
    assert.equal(code, 1);
    assert.match(io.errors(), /cannot read missing.yml/);
  });
});
