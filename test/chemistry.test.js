import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  amount, dilute, labelConcentration, molarMass, sphereFillHeight, weigh,
} from '../src/chemistry.js';
import { REAGENTS } from '../src/reagents.js';

const near = (actual, expected, tolerance = 0.01) => (
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`)
);

test('dilutes 12 mol/L to 1 mol/L in 250 mL with 20.83 mL of stock', () => {
  const result = dilute({ stock: 12, target: 1, volume: 250 });
  near(result.stockVolume, 20.83);
  near(result.stockVolume + result.solventVolume, 250);
  near(result.factor, 12);
  assert.equal(result.intermediate, null);
});

test('suggests a first dilution when the stock volume is too small to pipette', () => {
  const { stockVolume, intermediate } = dilute({ stock: 10, target: 0.001, volume: 100 });
  near(stockVolume, 0.01, 1e-9);
  assert.equal(intermediate.factor, 100);
  near(intermediate.volume, 1, 1e-9);
});

test('refuses a target stronger than the stock, and values that are not positive numbers', () => {
  assert.throws(() => dilute({ stock: 1, target: 2, volume: 100 }), /weaker/);
  for (const bad of [0, -1, Number.NaN, Infinity, '5', undefined]) {
    assert.throws(() => dilute({ stock: bad, target: 0.1, volume: 100 }), RangeError);
  }
});

test('reads molar masses, with groups, hydrates and subscripts', () => {
  near(molarMass('NaCl'), 58.44);
  near(molarMass('H2SO4'), 98.07);
  near(molarMass('(NH4)2SO4'), 132.13);
  near(molarMass('CuSO4·5H2O'), 249.68);
  near(molarMass('CuSO4.5H2O'), 249.68);
  near(molarMass('CuSO₄·5H₂O'), 249.68);
  near(molarMass('K4(Fe(CN)6)*3H2O'), 422.39, 0.02);
});

test('refuses a formula it cannot read', () => {
  for (const bad of ['', 'salt', 'Xx2', 'Na(Cl', 'NaCl)', '()', 'NaCl·', '5', 'NaCl0junk']) {
    assert.throws(() => molarMass(bad), SyntaxError, bad);
  }
});

test('weighs a solid for a volume of solution', () => {
  near(weigh({ formula: 'NaCl', target: 0.5, volume: 250 }).mass, 7.305);
});

test('finds the usual concentrations of bottled acids and ammonia from their labels', () => {
  near(labelConcentration({ percent: 37, density: 1.18, molarMass: 36.46 }), 12, 0.1);
  near(labelConcentration({ percent: 98, density: 1.84, molarMass: 98.07 }), 18.4, 0.1);
  assert.throws(() => labelConcentration({ percent: 120, density: 1, molarMass: 10 }), RangeError);
});

test('every reagent has a concentration, a colour and a hazard note', () => {
  for (const reagent of REAGENTS) {
    assert.ok(reagent.concentration > 0, reagent.name);
    assert.match(reagent.colour, /^#[0-9a-f]{6}$/i, reagent.name);
    assert.ok(reagent.hazard.length > 0, reagent.name);
  }
});

test('fills a sphere by volume', () => {
  near(sphereFillHeight(0), 0, 1e-6);
  near(sphereFillHeight(0.5), 0.5, 1e-6);
  near(sphereFillHeight(1), 1, 1e-6);
  assert.ok(sphereFillHeight(0.1) > 0.1);
});

test('rounds to four significant figures without exponents for ordinary amounts', () => {
  assert.equal(amount(20.8333), '20.83');
  assert.equal(amount(250), '250');
  assert.equal(amount(0.00052), '0.00052');
  assert.equal(amount(0.00001234), '1.234e-5');
});
