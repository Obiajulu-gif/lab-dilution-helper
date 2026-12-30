// The chemistry behind the bench: pure functions with no page access, so Node can test them and both the form and the
// chat's tools use the same arithmetic. Concentrations are in mol/L, volumes in mL, masses in g, densities in g/mL.

// Standard atomic weights, abridged (IUPAC), for the elements found on a teaching lab's shelf.
const ATOMIC_WEIGHTS = {
  H: 1.008, Li: 6.94, B: 10.81, C: 12.011, N: 14.007, O: 15.999, F: 18.998, Na: 22.990, Mg: 24.305, Al: 26.982,
  Si: 28.085, P: 30.974, S: 32.06, Cl: 35.45, K: 39.098, Ca: 40.078, Ti: 47.867, V: 50.942, Cr: 51.996, Mn: 54.938,
  Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38, As: 74.922, Se: 78.971, Br: 79.904, Rb: 85.468,
  Sr: 87.62, Mo: 95.95, Ag: 107.87, Cd: 112.41, Sn: 118.71, Sb: 121.76, I: 126.90, Cs: 132.91, Ba: 137.33,
  La: 138.91, Ce: 140.12, W: 183.84, Pt: 195.08, Au: 196.97, Hg: 200.59, Pb: 207.2, Bi: 208.98,
};

// The smallest volume a glass volumetric pipette measures well.
export const SMALLEST_PIPETTE_ML = 1;

function positive(name, value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a number above zero.`);
  }
  return value;
}

// C1V1 = C2V2, solved for the volume of stock. `intermediate` is a first dilution that brings a volume too small to
// pipette back to 1 mL or more; it is null when the direct dilution can be measured.
export function dilute({ stock, target, volume }) {
  positive('The stock concentration', stock);
  positive('The target concentration', target);
  positive('The final volume', volume);
  if (target > stock) {
    throw new RangeError('The target is stronger than the stock. Dilution only makes a solution weaker.');
  }
  const stockVolume = (target * volume) / stock;
  return {
    stockVolume,
    solventVolume: volume - stockVolume,
    factor: stock / target,
    intermediate: stockVolume < SMALLEST_PIPETTE_ML ? intermediateFor(stockVolume) : null,
  };
}

function intermediateFor(stockVolume) {
  let factor = 10;
  while (stockVolume * factor < SMALLEST_PIPETTE_ML) {
    factor *= 10;
  }
  return { factor, volume: stockVolume * factor };
}

// The concentration of a bottled reagent, from the three numbers on its label.
export function labelConcentration({ percent, density, molarMass: mass }) {
  positive('The mass percent', percent);
  positive('The density', density);
  positive('The molar mass', mass);
  if (percent > 100) {
    throw new RangeError('The mass percent cannot be above 100.');
  }
  return (percent * density * 10) / mass;
}

// The mass of a solid that gives `target` mol/L in `volume` mL.
export function weigh({ formula, target, volume }) {
  positive('The target concentration', target);
  positive('The final volume', volume);
  const mass = molarMass(formula);
  return { molarMass: mass, mass: (target * volume * mass) / 1000 };
}

// The molar mass of a formula such as "CuSO4·5H2O" or "(NH4)2SO4". A hydrate's dot may be typed as "·", "*" or ".".
export function molarMass(formula) {
  const text = String(formula ?? '').replace(/\s+/g, '')
    .replace(/[₀-₉]/g, (digit) => String(digit.charCodeAt(0) - 0x2080));
  if (text === '') {
    throw new SyntaxError('Enter a formula, such as NaCl or CuSO4·5H2O.');
  }
  return text.split(/[·•*.]/).reduce((sum, part) => {
    const [, count, group] = /^(\d*)(.*)$/.exec(part);
    return sum + (count === '' ? 1 : Number(count)) * groupMass(group, text);
  }, 0);
}

function groupMass(group, formula) {
  const unreadable = () => new SyntaxError(`"${formula}" is not a formula this page can read.`);
  const token = /([A-Z][a-z]?)(\d*)|(\()|\)(\d*)/y;
  const sums = [0];
  if (group === '') {
    throw unreadable();
  }
  while (token.lastIndex < group.length) {
    const match = token.exec(group);
    if (!match) {
      throw unreadable();
    }
    const [, element, count, open, groupCount] = match;
    if (element) {
      if (!Object.hasOwn(ATOMIC_WEIGHTS, element)) {
        throw new SyntaxError(`This page has no atomic weight for "${element}".`);
      }
      sums[sums.length - 1] += ATOMIC_WEIGHTS[element] * Number(count || 1);
    } else if (open) {
      sums.push(0);
    } else {
      const inner = sums.pop();
      if (sums.length === 0) {
        throw unreadable();
      }
      sums[sums.length - 1] += inner * Number(groupCount || 1);
    }
  }
  if (sums.length !== 1 || sums[0] === 0) {
    throw unreadable();
  }
  return sums[0];
}

// The depth of liquid, from 0 to 1, that fills `fraction` of a sphere's volume. The flask draws its stock layer at
// this height, so the layer shows volume and not just height.
export function sphereFillHeight(fraction) {
  let low = 0;
  let high = 1;
  for (let step = 0; step < 30; step += 1) {
    const middle = (low + high) / 2;
    if (middle * middle * (3 - 2 * middle) < fraction) {
      low = middle;
    } else {
      high = middle;
    }
  }
  return (low + high) / 2;
}

// Rounds to what a balance or a pipette can show: 4 significant figures, and no exponent for ordinary amounts.
export function amount(value) {
  const rounded = Number(value.toPrecision(4));
  return rounded >= 1e6 || rounded < 1e-4 ? rounded.toExponential() : String(rounded);
}
