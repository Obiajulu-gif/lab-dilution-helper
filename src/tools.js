// The tools the chat's model may call, as an AI Connect `ToolSource`: `listTools` says what there is and `callTool` runs
// one. They run in the page, with no server. Each successful call hands its numbers to `onResult`, which sets the bench,
// so the visitor sees the working and not just the answer. A thrown error reaches the model as the tool's result, and
// the model then asks the visitor for what is wrong or missing.

import { amount, dilute, labelConcentration, molarMass, weigh } from './chemistry.js';
import { dilutionNotes, dilutionSteps, weighingNotes, weighingSteps } from './procedure.js';
import { REAGENTS } from './reagents.js';

const number = (description) => ({ type: 'number', exclusiveMinimum: 0, description });
const READ_ONLY = { readOnlyHint: true, openWorldHint: false };

const TOOLS = [
  {
    name: 'dilute_stock',
    title: 'Dilute a stock solution',
    description: 'Works out the volume of a stock solution to dilute, shows it on the bench and returns the steps and the '
      + 'hazards. Leave stock_molarity out for a listed reagent to use the usual strength of its bottle.',
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: {
        reagent: {
          type: 'string',
          description: `One of: ${REAGENTS.map((reagent) => reagent.name).join(', ')}. Any other name needs stock_molarity.`,
        },
        stock_molarity: number('Concentration of the stock, in mol/L'),
        target_molarity: number('Concentration to make, in mol/L'),
        volume_ml: number('Final volume, in mL'),
      },
      required: ['reagent', 'target_molarity', 'volume_ml'],
      additionalProperties: false,
    },
  },
  {
    name: 'weigh_solid',
    title: 'Weigh a solid',
    description: 'Works out the mass of a solid for a solution from its formula, shows it on the bench and returns the steps.',
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: {
        formula: { type: 'string', description: 'Formula with any water of crystallisation, such as CuSO4·5H2O' },
        target_molarity: number('Concentration to make, in mol/L'),
        volume_ml: number('Final volume, in mL'),
      },
      required: ['formula', 'target_molarity', 'volume_ml'],
      additionalProperties: false,
    },
  },
  {
    name: 'read_bottle_label',
    title: 'Read a bottle label',
    description: 'Works out the concentration of a bottled liquid, in mol/L, from the numbers on its label.',
    annotations: READ_ONLY,
    inputSchema: {
      type: 'object',
      properties: {
        formula: { type: 'string', description: 'Formula of the solute, such as HCl' },
        mass_percent: number('Assay, in percent by mass'),
        density_g_per_ml: number('Density, in g/mL'),
      },
      required: ['formula', 'mass_percent', 'density_g_per_ml'],
      additionalProperties: false,
    },
  },
];

// The reagent the model named, by name or by formula. One the page does not list has no colour or hazard note.
export function findReagent(name) {
  const wanted = String(name ?? '').trim().toLowerCase();
  if (wanted === '') {
    throw new Error('Name the reagent.');
  }
  const names = (reagent) => [reagent.id, reagent.name, reagent.formula].map((each) => each.toLowerCase());
  return REAGENTS.find((reagent) => names(reagent).includes(wanted)) ?? { id: 'other', name: String(name).trim() };
}

const RUN = {
  dilute_stock({ reagent: name, stock_molarity: given, target_molarity: target, volume_ml: volume }) {
    const reagent = findReagent(name);
    const stock = given ?? reagent.concentration;
    if (stock === undefined) {
      throw new Error(`The page does not list ${reagent.name}. Ask for the concentration of the stock.`);
    }
    const result = dilute({ stock, target, volume });
    return {
      bench: { mode: 'dilute', reagent, stock, target, volume },
      answer: {
        stock_molarity: stock,
        stock_volume_ml: amount(result.stockVolume),
        solvent_volume_ml: amount(result.solventVolume),
        steps: dilutionSteps({ reagent, volume, ...result }),
        notes: reagent.hazard ? dilutionNotes({ reagent, volume })
          : ['No hazard note on this page. Tell the visitor to read the safety data sheet.'],
      },
    };
  },
  weigh_solid({ formula, target_molarity: target, volume_ml: volume }) {
    const result = weigh({ formula, target, volume });
    return {
      bench: { mode: 'weigh', formula, target, volume },
      answer: {
        molar_mass_g_per_mol: amount(result.molarMass),
        mass_g: amount(result.mass),
        steps: weighingSteps({ formula, volume, ...result }),
        notes: weighingNotes({ volume, ...result }),
      },
    };
  },
  read_bottle_label({ formula, mass_percent: percent, density_g_per_ml: density }) {
    return { answer: { molarity: amount(labelConcentration({ percent, density, molarMass: molarMass(formula) })) } };
  },
};

export function createTools(onResult) {
  return {
    async listTools() {
      return TOOLS;
    },
    async callTool(name, args) {
      if (!Object.hasOwn(RUN, name)) {
        throw new Error(`There is no tool named ${name}.`);
      }
      const { bench, answer } = RUN[name](args ?? {});
      if (bench) {
        onResult(bench);
      }
      return JSON.stringify(answer);
    },
  };
}
