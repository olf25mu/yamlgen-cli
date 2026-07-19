import test from 'node:test';
import assert from 'node:assert/strict';
import { MissingEnvError, findPlaceholders, hasPlaceholders, renderTemplate } from '../src/render.ts';

test('replaces a set variable', () => {
  const out = renderTemplate('image: ${IMAGE}\n', { IMAGE: 'app:v1' });
  assert.equal(out, 'image: app:v1\n');
});

test('treats empty values as set', () => {
  const out = renderTemplate('name: ${NAME}\n', { NAME: '' });
  assert.equal(out, 'name: \n');
});

test('uses fallback only when unset', () => {
  const env = { REPLICAS: '', PORT: '8080' };
  const out = renderTemplate(
    'replicas: ${REPLICAS:-2}\nport: ${PORT:-3000}\nhost: ${HOST:-localhost}\n',
    env,
  );
  assert.equal(out, 'replicas: \nport: 8080\nhost: localhost\n');
});

test('replaces repeated tokens', () => {
  const out = renderTemplate('${A}-${A}-${B}', { A: 'x', B: 'y' });
  assert.equal(out, 'x-x-y');
});

test('leaves text without tokens unchanged', () => {
  const source = 'kind: Deployment\nmetadata:\n  name: api\n';
  assert.equal(renderTemplate(source, {}), source);
});

test('throws a typed error in strict mode', () => {
  assert.throws(
    () => renderTemplate('image: ${IMAGE}\n', {}, true),
    (error: unknown) => {
      assert.ok(error instanceof MissingEnvError);
      assert.equal(error.key, 'IMAGE');
      return true;
    },
  );
});

test('replaces missing tokens with empty strings when relaxed', () => {
  assert.equal(renderTemplate('value: ${MISSING}\n', {}), 'value: \n');
});

test('lists placeholders once and in order', () => {
  const source = '${B} ${A} ${B:-x} ${C}';
  assert.deepEqual(findPlaceholders(source), ['A', 'B', 'C']);
  assert.equal(hasPlaceholders(source), true);
  assert.equal(hasPlaceholders('plain text'), false);
});
