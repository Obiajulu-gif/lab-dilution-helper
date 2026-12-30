// Turns a calculated solution into the steps a person follows at the bench, and the notes that go with them. The page
// prints these lines and the chat's tools return the same ones, so both give the same advice.

import { amount } from './chemistry.js';

const FLASK_SIZES = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000];

const FINISH = [
  'Add distilled water until the bottom of the meniscus sits on the line.',
  'Stopper the flask and turn it over about ten times to mix.',
];

const vesselFor = (volume) => (
  FLASK_SIZES.includes(volume) ? `a ${volume} mL volumetric flask` : `a vessel marked at ${amount(volume)} mL`
);

// A first portion of water that always leaves room for the stock.
const firstWater = (volume, solventVolume) => amount(Number(Math.min(volume / 2, solventVolume * 0.6).toPrecision(2)));

function flaskNote(volume) {
  if (FLASK_SIZES.includes(volume)) {
    return [];
  }
  const next = FLASK_SIZES.find((size) => size > volume);
  return [`Volumetric flasks do not come in ${amount(volume)} mL.${next ? ` The next size up is ${next} mL.` : ''}`];
}

export function dilutionSteps({ reagent, volume, stockVolume, solventVolume, intermediate }) {
  const vessel = vesselFor(volume);
  const portion = intermediate
    ? `${amount(intermediate.volume)} mL of the 1 in ${intermediate.factor} dilution`
    : `${amount(stockVolume)} mL of the ${reagent.name} stock`;
  const first = intermediate
    ? [`Dilute some of the stock 1 in ${intermediate.factor}, since ${amount(stockVolume)} mL is too little to pipette.`]
    : [];
  if (solventVolume === 0) {
    return ['Use the stock as it is. It already has the concentration you want.'];
  }
  if (reagent.acid) {
    return [
      ...first,
      `Put about ${firstWater(volume, solventVolume)} mL of distilled water in a beaker.`,
      `Add ${portion} slowly, while you stir. The acid goes into the water, never the other way round.`,
      `Let it cool to room temperature, then rinse it all into ${vessel}.`,
      ...FINISH,
    ];
  }
  return [
    ...first,
    `Put about ${firstWater(volume, solventVolume)} mL of distilled water in ${vessel}.`,
    `Pipette in ${portion} and swirl.`,
    ...FINISH,
  ];
}

export function weighingSteps({ formula, volume, mass }) {
  return [
    `Weigh ${amount(mass)} g of ${formula} into a beaker.`,
    `Dissolve it in about ${amount(Number((volume * 0.6).toPrecision(2)))} mL of distilled water.`,
    `Rinse it all into ${vesselFor(volume)}.`,
    ...FINISH,
  ];
}

export const dilutionNotes = ({ reagent, volume }) => [reagent.hazard, ...flaskNote(volume)].filter(Boolean);

export const weighingNotes = ({ volume, mass }) => [
  'Check that this much dissolves: the page does not know the solubility of your solid.',
  ...(mass < 0.01 ? ['This is too little to weigh well. Make a stronger solution first, then dilute it.'] : []),
  ...flaskNote(volume),
];
