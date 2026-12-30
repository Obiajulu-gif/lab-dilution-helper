import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTools } from '../src/tools.js';

function bench() {
  const shown = [];
  const tools = createTools((result) => shown.push(result));
  return { shown, call: async (name, args) => JSON.parse(await tools.callTool(name, args)), tools };
}

test('every tool states its inputs and lists only inputs it defines as required', async () => {
  for (const tool of await bench().tools.listTools()) {
    assert.ok(tool.description.length > 0);
    assert.equal(tool.inputSchema.additionalProperties, false);
    for (const name of tool.inputSchema.required) {
      assert.ok(Object.hasOwn(tool.inputSchema.properties, name), `${tool.name}.${name}`);
    }
  }
});

test('dilutes a listed reagent at the strength of its bottle and shows it on the bench', async () => {
  const { call, shown } = bench();
  const answer = await call('dilute_stock', { reagent: 'HCl', target_molarity: 1, volume_ml: 250 });
  assert.equal(answer.stock_volume_ml, '20.83');
  assert.ok(answer.steps.some((step) => step.includes('The acid goes into the water')));
  assert.equal(shown.length, 1);
  assert.equal(shown[0].stock, 12);
});

test('puts the first dilution before the main one when the stock volume is tiny', async () => {
  const answer = await bench().call('dilute_stock', {
    reagent: 'nitric acid', target_molarity: 0.001, volume_ml: 100,
  });
  assert.match(answer.steps[0], /1 in 1000/);
  assert.match(answer.steps[2], /of the 1 in 1000 dilution/);
});

test('asks for the stock concentration of a reagent the page does not list', async () => {
  const { call, shown } = bench();
  await assert.rejects(call('dilute_stock', { reagent: 'sodium hydroxide', target_molarity: 1, volume_ml: 100 }),
    /Ask for the concentration/);
  const answer = await call('dilute_stock', {
    reagent: 'sodium hydroxide', stock_molarity: 10, target_molarity: 1, volume_ml: 100,
  });
  assert.equal(answer.stock_volume_ml, '10');
  assert.match(answer.notes[0], /safety data sheet/);
  assert.equal(shown.length, 1);
});

test('weighs a hydrate and reads a bottle label', async () => {
  const { call } = bench();
  const solid = await call('weigh_solid', { formula: 'CuSO4·5H2O', target_molarity: 0.2, volume_ml: 250 });
  assert.equal(solid.mass_g, '12.48');
  const label = await call('read_bottle_label', { formula: 'HCl', mass_percent: 37, density_g_per_ml: 1.18 });
  assert.equal(label.molarity, '11.98');
});

test('leaves the bench alone when a call fails', async () => {
  const { call, shown } = bench();
  await assert.rejects(call('dilute_stock', { reagent: 'HCl', target_molarity: 20, volume_ml: 100 }), /weaker/);
  await assert.rejects(call('weigh_solid', { formula: 'salt', target_molarity: 1, volume_ml: 100 }), SyntaxError);
  await assert.rejects(call('toString', {}), /no tool/);
  assert.equal(shown.length, 0);
});
