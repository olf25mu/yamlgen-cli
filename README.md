# yamlgen-cli

Small YAML template renderer for deploy files. It reads a file, replaces
`${VAR}` and `${VAR:-fallback}` tokens from the environment, and writes the
result to stdout. No YAML parser, no dependencies: the file is treated as
text so comments, anchors, and block scalars stay untouched.

## Behavior

- `${NAME}` uses `NAME` when set; an empty value counts as set.
- `${NAME:-fallback}` uses `fallback` only when `NAME` is unset.
- `--strict` exits with code 3 on the first missing variable.
- Non-strict mode replaces missing variables with an empty string.
- `--out` writes to a file; stdout is used otherwise.
- Unknown flags and missing input files fail with code 2 and 1.

## Usage

```sh
yamlgen deploy.yml --strict
```

```yaml
image: ${IMAGE:-ghcr.io/app:latest}
replicas: ${REPLICAS:-2}
```

```sh
IMAGE=ghcr.io/app:v1 yamlgen deploy.yml --out rendered.yml
```

## Caveats

- Only `${...}` tokens are rendered; YAML parsing is out of scope.
- Escaping is not supported. Keep literal dollar braces out of templates.
- Values are inserted verbatim; quote strings in YAML when needed.

## Tests

```sh
npm test
```
