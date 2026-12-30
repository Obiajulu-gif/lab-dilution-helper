// A stand-in for AI Wallet, for demo.html only. It answers the chat's three suggestions with fixed replies and calls
// the page's real tools, so the tool call, its result and the bench are the same as with a real model.

(() => {
  const SCRIPT = [
    {
      asks: /HCl/,
      call: { name: 'dilute_stock', arguments: { reagent: 'HCl', target_molarity: 0.1, volume_ml: 500 } },
      reply: ({ stock_volume_ml: amount }) => `Measure ${amount} mL of the 37% acid. Work in a fume hood with gloves and `
        + 'goggles, and add the acid to the water. The steps are on the bench.',
    },
    {
      asks: /CuSO4/,
      call: { name: 'weigh_solid', arguments: { formula: 'CuSO4·5H2O', target_molarity: 0.2, volume_ml: 250 } },
      reply: ({ mass_g: mass }) => `Weigh ${mass} g of the pentahydrate. It harms aquatic life, so collect the waste. The `
        + 'steps are on the bench.',
    },
    {
      asks: /acid go into water/,
      reply: () => 'Diluting a strong acid gives off heat. Water poured onto acid can boil at once and spit acid out. '
        + 'Acid poured slowly into plenty of water spreads that heat through the whole volume.',
    },
  ];
  const OTHER = 'This demo only answers the three suggestions. Open the main page to ask anything with your own AI account.';
  const usage = { inputTokens: 0, outputTokens: 0, cachedInputTokens: 0 };

  // A message's content is text, or parts when the visitor attached something.
  const textOf = ({ content }) => (typeof content === 'string' ? content : content.map((each) => each.text ?? '').join(''));

  function respond(messages) {
    const question = messages.findLast((message) => message.role === 'user');
    const scene = SCRIPT.find((each) => each.asks.test(textOf(question)));
    const last = messages.at(-1);
    if (scene?.call && last.role !== 'tool') {
      return { content: '', toolCalls: [{ id: crypto.randomUUID(), ...scene.call }] };
    }
    const result = last.role === 'tool' ? JSON.parse(/\{.*\}/s.exec(textOf(last))[0]) : {};
    return { content: scene ? scene.reply(result) : OTHER };
  }

  window.aiwallet = {
    isAIWallet: true,
    host: 'extension',
    onLink: () => () => {},
    async request(method, params, onEvent) {
      if (method !== 'chat') {
        return { connected: true, providerName: 'a script' };
      }
      await new Promise((resolve) => { setTimeout(resolve, 600); });
      const { content, toolCalls } = respond(params.messages);
      onEvent?.({ kind: 'start', providerName: 'a script' });
      if (content) {
        onEvent?.({ kind: 'text', delta: content });
      }
      return {
        message: { role: 'assistant', content, ...(toolCalls && { toolCalls }) },
        finishReason: toolCalls ? 'toolCalls' : 'stop',
        model: 'script',
        usage,
      };
    },
  };
})();
