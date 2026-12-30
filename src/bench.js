// The bench: reads the sentence the visitor fills in, works the solution out and draws the flask, the amount and the
// steps. `showOnBench` lets the chat's tools fill in the same sentence.

import { amount, dilute, sphereFillHeight, weigh } from './chemistry.js';
import { dilutionNotes, dilutionSteps, weighingNotes, weighingSteps } from './procedure.js';
import { REAGENTS } from './reagents.js';

// The flask's drawing, in the units of its viewBox: the bulb's lowest point, its height and the line on the neck.
const BULB_BOTTOM = 390;
const BULB_HEIGHT = 200;
const MARK = 110;
const BULB_CENTRE = { x: 130, y: 290 };
const NECK_EDGE = 147;
const NEUTRAL = '#a9c9cf';
// How strongly the undiluted stock absorbs light, for the depth of the mixed colour (Beer and Lambert's law).
const STOCK_ABSORBANCE = 1.1;

const form = document.getElementById('bench-form');
const { volume, target, reagent: reagentSelect, stock, formula } = form.elements;
const flask = document.getElementById('flask');
const part = (name) => flask.querySelector(`[data-part="${name}"]`);
const headline = document.getElementById('amount');
const detail = document.getElementById('detail');
const steps = document.getElementById('steps');
const notes = document.getElementById('notes');
const result = document.getElementById('result');
const source = document.getElementById('source');
const mixButton = document.getElementById('mix');

let otherReagent = { id: 'other', name: 'another stock' };

const mode = () => form.elements.mode.value;
const selectedReagent = () => REAGENTS.find((each) => each.id === reagentSelect.value) ?? otherReagent;

// Keeps a number and its unit on one line.
const unbroken = (text) => text.replace(/(\d) (mL|g|mol)\b/g, '$1\u00a0$2');

// Where the glass stands at a height of the drawing, for a label's line to start from.
function glassEdge(y) {
  const radius = BULB_HEIGHT / 2;
  const half = Math.sqrt(Math.max(radius ** 2 - (y - BULB_CENTRE.y) ** 2, 0));
  return Math.max(BULB_CENTRE.x + half, y < BULB_CENTRE.y ? NECK_EDGE : 0);
}

function fill(list, lines) {
  list.replaceChildren(...lines.map((line) => {
    const item = document.createElement('li');
    item.textContent = unbroken(line);
    return item;
  }));
}

function placeLabel(name, y, text) {
  const label = part(name);
  label.toggleAttribute('hidden', !text);
  label.setAttribute('transform', `translate(0 ${y})`);
  label.querySelector('path').setAttribute('d', `M${glassEdge(y) + 4} 0H248`);
  label.querySelector('text').textContent = text;
}

// `fraction` is the share of the final volume that the bottom layer takes, and `strength` the mixed solution's
// concentration as a share of the stock's.
function drawFlask({ colour, fraction, strength, bottom, top, finalVolume }) {
  const height = sphereFillHeight(fraction) * BULB_HEIGHT;
  // A layer thinner than 3 units would not show at all.
  const layerTop = fraction >= 1 ? MARK : BULB_BOTTOM - Math.max(height, 3);
  part('stock').setAttribute('y', layerTop);
  part('stock').setAttribute('height', BULB_BOTTOM - layerTop);
  part('mixed').style.setProperty('--strength', Math.max(1 - 10 ** (-STOCK_ABSORBANCE * strength), 0.07));
  flask.style.setProperty('--liquid', colour);
  const stockLabel = Math.min((layerTop + BULB_BOTTOM) / 2, BULB_BOTTOM - 8);
  placeLabel('stock-label', stockLabel, bottom);
  placeLabel('water-label', Math.min((MARK + layerTop) / 2 + 20, stockLabel - 34), top);
  placeLabel('mark-label', MARK, `${amount(finalVolume)} mL line`);
}

function dilutionDetail({ factor, intermediate }, finalVolume) {
  if (factor === 1) {
    return 'The stock already has the concentration you want.';
  }
  const line = `A ${amount(factor)}-fold dilution, made up with water to ${amount(finalVolume)} mL.`;
  return intermediate ? `${line} That is too little stock to pipette, so dilute it in two stages.` : line;
}

function dilution() {
  const reagent = selectedReagent();
  const values = { stock: stock.valueAsNumber, target: target.valueAsNumber, volume: volume.valueAsNumber };
  const worked = dilute(values);
  headline.textContent = unbroken(`Measure ${amount(worked.stockVolume)} mL of stock`);
  detail.textContent = unbroken(dilutionDetail(worked, values.volume));
  fill(steps, dilutionSteps({ reagent, volume: values.volume, ...worked }));
  fill(notes, reagent.hazard ? dilutionNotes({ reagent, volume: values.volume })
    : ['This page has no hazard note for this stock. Read its safety data sheet.']);
  drawFlask({
    colour: reagent.colour ?? NEUTRAL,
    fraction: worked.stockVolume / values.volume,
    strength: 1 / worked.factor,
    bottom: `${amount(worked.stockVolume)} mL stock`,
    top: worked.solventVolume > 0 ? `${amount(worked.solventVolume)} mL water` : '',
    finalVolume: values.volume,
  });
}

function weighing() {
  const values = { formula: formula.value.trim(), target: target.valueAsNumber, volume: volume.valueAsNumber };
  const worked = weigh(values);
  headline.textContent = unbroken(`Weigh ${amount(worked.mass)} g of solid`);
  detail.textContent = unbroken(`${values.formula} has a molar mass of ${amount(worked.molarMass)} g/mol.`);
  fill(steps, weighingSteps({ ...values, ...worked }));
  fill(notes, weighingNotes({ ...values, ...worked }));
  drawFlask({
    colour: REAGENTS.find((each) => values.formula.startsWith(each.formula))?.colour ?? NEUTRAL,
    fraction: 0.03,
    strength: 0.5,
    bottom: `${amount(worked.mass)} g solid`,
    top: 'water',
    finalVolume: values.volume,
  });
}

function render() {
  form.dataset.mode = mode();
  try {
    (mode() === 'weigh' ? weighing : dilution)();
    result.dataset.state = 'ready';
  } catch (error) {
    headline.textContent = 'Check the sentence above';
    detail.textContent = error.message;
    result.dataset.state = 'error';
  }
}

export function showOnBench(solution) {
  form.elements.mode.value = solution.mode;
  volume.value = solution.volume;
  target.value = solution.target;
  if (solution.mode === 'weigh') {
    formula.value = solution.formula;
  } else {
    if (solution.reagent.id === 'other') {
      otherReagent = solution.reagent;
      reagentSelect.querySelector('[value="other"]').textContent = otherReagent.name;
    }
    reagentSelect.value = solution.reagent.id;
    stock.value = solution.stock;
  }
  render();
  source.hidden = false;
  source.textContent = 'The assistant filled this in from your question.';
}

function setMixed(mixed) {
  flask.dataset.mixed = mixed;
  mixButton.textContent = mixed ? 'Show the layers' : 'Mix the flask';
}

for (const reagent of [...REAGENTS, otherReagent]) {
  reagentSelect.append(new Option(reagent.name, reagent.id));
}

reagentSelect.addEventListener('change', () => {
  const { concentration } = selectedReagent();
  if (concentration) {
    stock.value = concentration;
  }
});
// `input` fires before `change` on a select, so the page draws on both.
for (const event of ['input', 'change']) {
  form.addEventListener(event, () => {
    source.hidden = true;
    render();
  });
}
form.addEventListener('submit', (event) => event.preventDefault());
mixButton.addEventListener('click', () => setMixed(flask.dataset.mixed !== 'true'));

setMixed(false);
render();
