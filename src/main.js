// Gives the chat its tools. The element takes the `tools` property whether its script has loaded yet or not.

import { showOnBench } from './bench.js';
import { createTools } from './tools.js';

document.querySelector('aiconnect-chat').tools = createTools(showOnBench);
