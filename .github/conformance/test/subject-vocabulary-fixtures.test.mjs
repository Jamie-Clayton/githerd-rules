// The resolver and suggester fixtures are inputs and outputs of the standard
// itself, so every register, scheme and expected suggestions document in them
// must be valid against the published schemas of its own version, for every
// version folder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { latestVersion, renderSchemePage } from '../scheme-page.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const standard = join(here, '..', '..', '..', 'subject-vocabulary');
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const versions = readdirSync(standard, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && /^[0-9]+\.[0-9]+$/.test(entry.name))
  .map((entry) => entry.name);

for (const name of versions) {
  const version = join(standard, name);
  const site = `https://jamie-clayton.github.io/githerd-rules/subject-vocabulary/${name}`;
  // One Ajv instance per version, so its schemas can reference each other.
  const ajv = new Ajv2020({ strict: true, allErrors: true, validateFormats: false });
  for (const file of ['scheme.schema.json', 'subject-vocabulary.schema.json', 'suggestions.schema.json']) ajv.addSchema(readJson(join(version, file)));
  const check = (stem, doc, label) => {
    const validate = ajv.getSchema(`${site}/${stem}.schema.json`);
    assert.ok(validate(doc), `${label}: ${ajv.errorsText(validate.errors)}`);
  };

  const fixtures = [
    ...readdirSync(join(version, 'resolve', 'fixtures')).map((f) => ({ kind: 'resolve', label: `${name}/resolve/${f}`, fixture: readJson(join(version, 'resolve', 'fixtures', f)) })),
    ...readdirSync(join(version, 'suggest', 'fixtures')).map((d) => ({ kind: 'suggest', label: `${name}/suggest/${d}`, fixture: readJson(join(version, 'suggest', 'fixtures', d, 'fixture.json')) }))
  ];

  for (const { label, fixture } of fixtures) {
    test(`${label}: register and scheme are valid`, () => {
      if (fixture.register) check('subject-vocabulary', fixture.register, `${label} register`);
      if (fixture.scheme && typeof fixture.scheme === 'object' && fixture.scheme.$schema) check('scheme', fixture.scheme, `${label} scheme`);
    });
  }

  for (const { label, fixture } of fixtures.filter((f) => f.kind === 'suggest')) {
    test(`${label}: expected output is a valid suggestions document`, () => {
      check('suggestions', fixture.expected, `${label} expected`);
    });
  }
}

test('the newest version is chosen by number, not by string', () => {
  const root = mkdtempSync(join(tmpdir(), 'sv-versions-'));
  for (const v of ['0.9', '0.10', '0.2', 'assets']) mkdirSync(join(root, v));
  assert.equal(latestVersion(root), '0.10');
});

test('scheme.md is generated from the newest version\'s scheme.json and up to date', () => {
  const latest = latestVersion(standard);
  const page = readFileSync(join(standard, 'scheme.md'), 'utf8').replaceAll('\r\n', '\n');
  assert.equal(page, renderSchemePage(readJson(join(standard, latest, 'scheme.json')), latest), 'Regenerate with: node .github/conformance/scheme-page.mjs --root .');
});
