// CT-2: the rules settings file must describe valid formations.
// Run with: node --test tests/rules-settings.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const rules = JSON.parse(readFileSync(new URL('../rules/cartola-rules.json', import.meta.url), 'utf8'));

test('there is at least one formation', () => {
  assert.ok(Array.isArray(rules.formations) && rules.formations.length > 0);
});

for (const f of rules.formations) {
  test(`formation ${f.name}: one goalkeeper, ten outfield players, one coach`, () => {
    assert.equal(f.gol, 1);
    assert.equal(f.lat + f.zag + f.mei + f.ata, 10);
    assert.equal(f.tec, 1);
  });

  test(`formation ${f.name}: its name matches its outfield lines`, () => {
    const lines = f.name.split('-').map(Number);
    assert.equal(lines[0], f.lat + f.zag);
    assert.equal(lines.at(-1), f.ata);
    assert.equal(lines.reduce((a, b) => a + b, 0), 10);
  });
}

test('formations match the saved 2026 data from Cartola', () => {
  const saved = JSON.parse(readFileSync(new URL('../fixtures/2026/esquemas.json', import.meta.url), 'utf8'));
  for (const s of saved) {
    const f = rules.formations.find((x) => x.id === s.esquema_id);
    assert.ok(f, `formation ${s.nome} is missing`);
    assert.equal(f.name, s.nome);
    for (const pos of ['gol', 'lat', 'zag', 'mei', 'ata', 'tec']) assert.equal(f[pos], s.posicoes[pos], `${s.nome} ${pos}`);
  }
});
