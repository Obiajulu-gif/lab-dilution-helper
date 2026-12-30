# Lab Dilution Helper

[![CI](https://github.com/Obiajulu-gif/lab-dilution-helper/actions/workflows/ci.yml/badge.svg)](https://github.com/Obiajulu-gif/lab-dilution-helper/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-8a0f6b)](LICENSE)

A bench for preparing chemical solutions, with an AI assistant that works the page's own calculators. Built on
[AI Connect](https://github.com/tensorpass/aiconnect).

**[Open the app](https://obiajulu-gif.github.io/lab-dilution-helper/)** and ask it something. The first few answers are
free and need no sign in. After that, connect your own AI account or play the
[scripted demo](https://obiajulu-gif.github.io/lab-dilution-helper/demo.html), whose replies are fixed.

[![The bench after the assistant worked out a hydrochloric acid dilution](docs/desktop.jpg)](https://obiajulu-gif.github.io/lab-dilution-helper/)

*A live answer. The model read the strength off the bottle label with one tool, then passed it to the dilution tool.*

## Why

Language models slip on arithmetic, and in a lab a slip is the wrong solution. Here the model is told to leave the
numbers to the page. It picks a tool and fills in the values, the page's tested functions do the sum, and the bench shows
the working: the amount, the flask drawn by volume, the steps and the hazards.

## What it does

- **Dilutes a stock.** Solves C₁V₁ = C₂V₂. When the volume is too small to pipette, it adds a first dilution.
- **Weighs a solid.** Reads formulas with groups and water of crystallisation, such as `(NH4)2SO4` or `CuSO4·5H2O`.
- **Reads a bottle label.** Turns mass percent and density into mol/L.
- **Writes the procedure.** Acids go into water, in a beaker, before the volumetric flask.

## How the chat reaches the page

There is no server. AI Connect's `<aiconnect-chat>` takes a `tools` property, an object with `listTools` and `callTool`,
so the calculators run in the browser.

```js
// src/main.js
document.querySelector('aiconnect-chat').tools = createTools(showOnBench);
```

```mermaid
sequenceDiagram
    actor Visitor
    participant Chat as aiconnect-chat
    participant Model as AI model
    participant Page as tools.js and chemistry.js
    Visitor->>Chat: Make 500 mL of 0.1 mol/L HCl
    Chat->>Model: question and tool list
    Model-->>Chat: dilute_stock(HCl, 0.1, 500)
    Chat->>Page: callTool
    Page->>Page: work it out and fill in the bench
    Page-->>Chat: 4.167 mL, steps, hazards
    Chat->>Model: tool result
    Model-->>Visitor: short answer beside the bench
```

A call that cannot work, such as a target stronger than the stock, throws a message that says what is wrong. The model
receives it and can ask the visitor for a better value. The bench does not change.

## Code

| File | What it holds |
| --- | --- |
| [`src/chemistry.js`](src/chemistry.js) | The arithmetic: dilution, molar mass, label strength. Pure functions. |
| [`src/procedure.js`](src/procedure.js) | The steps and notes, shared by the page and the chat. |
| [`src/tools.js`](src/tools.js) | The three tools the model may call, with their input schemas. |
| [`src/reagents.js`](src/reagents.js) | The stocks on offer, with their hazards and colours. |
| [`src/bench.js`](src/bench.js) | The form and the flask. |
| [`src/scripted-wallet.js`](src/scripted-wallet.js) | The stand-in for an AI account that the scripted demo uses. |

Plain HTML, CSS and JavaScript modules, with no build step and no dependencies to install.

## Run it

```bash
git clone https://github.com/Obiajulu-gif/lab-dilution-helper.git
cd lab-dilution-helper
npm start   # serves the page on localhost
npm test    # Node 22 or later
```

The `site-key` in `index.html` is public by design. It belongs to `obiajulu-gif.github.io` and also works on localhost. To
host a copy elsewhere, [make a key for your own domain](https://tensorpass.app/docs/quickstart/site-key).

## Limits

- It is a teaching aid. Bottle strengths are typical values, so use the figures on your own label and read the safety
  data sheet.
- It does not know solubilities or hazards beyond its short list of stocks, and says so.
- The water volume assumes ideal mixing. Making up to the line corrects for the difference.

## Author

[Emmanuel Okoye](https://okoye-emma-obi.vercel.app/), a chemistry graduate who builds software.

AI models used: Claude Opus 5.6 and Claude Sonnet 5.6 helped write the code, the tests and this text.

## Licence

[MIT](LICENSE)
