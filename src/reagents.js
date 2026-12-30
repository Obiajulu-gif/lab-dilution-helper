// The stock solutions the bench offers. Bottled acids and ammonia get their concentration from typical label values
// (mass percent, density); a bottle's own label comes first, which the page says. `colour` is the solution's real one.

import { labelConcentration, molarMass } from './chemistry.js';

const COLOURLESS = '#a9c9cf';

const bottled = (id, name, formula, percent, density, hazard, acid) => ({
  id, name, formula, hazard, acid, colour: COLOURLESS, label: `${percent}% by mass`,
  concentration: Number(labelConcentration({ percent, density, molarMass: molarMass(formula) }).toPrecision(3)),
});

export const REAGENTS = [
  {
    id: 'permanganate', name: 'potassium permanganate', formula: 'KMnO4', concentration: 0.1, colour: '#8a0f6b',
    hazard: 'Strong oxidiser that stains skin and clothes. Keep it away from organic solvents and acids it can react with.',
  },
  {
    id: 'copper-sulfate', name: 'copper(II) sulfate', formula: 'CuSO4', concentration: 1, colour: '#1583c4',
    hazard: 'Harmful if swallowed, damages eyes and is toxic to aquatic life. Collect the waste, do not pour it away.',
  },
  bottled('hydrochloric', 'hydrochloric acid', 'HCl', 37, 1.18,
    'Corrosive, with choking fumes. Work in a fume hood with gloves and goggles.', true),
  bottled('sulfuric', 'sulfuric acid', 'H2SO4', 98, 1.84,
    'Causes severe burns and releases a lot of heat in water. Add it slowly, with cooling, and never add water to it.', true),
  bottled('nitric', 'nitric acid', 'HNO3', 70, 1.413,
    'Corrosive and a strong oxidiser, with toxic fumes. Work in a fume hood and keep it away from organic solvents.', true),
  bottled('acetic', 'glacial acetic acid', 'CH3COOH', 99.7, 1.049,
    'Corrosive and flammable. Work in a fume hood, away from flames.', true),
  bottled('ammonia', 'ammonia solution', 'NH3', 28, 0.9,
    'Corrosive, with fumes that hurt the eyes and lungs. Open it only in a fume hood.', false),
];
