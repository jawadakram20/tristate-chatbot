/**
 * AI PROVIDER ABSTRACTION
 * Switch via AI_PROVIDER env: "claude" | "openai" | "mock"
 * All providers: async chat(messages, executeTool) => { message, toolResults }
 */

const Anthropic = require('@anthropic-ai/sdk');
const OpenAI = require('openai');
const { claudeTools, openaiTools, SYSTEM_PROMPT } = require('./tools');

// ════════════════════════════════════════════
// CLAUDE PROVIDER
// ════════════════════════════════════════════

class ClaudeProvider {
  constructor() {
    this.client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    this.model = process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514';
    console.log('   AI: Claude (' + this.model + ')');
  }

  async chat(messages, executeTool) {
    const toolResults = [];
    let response = await this.client.messages.create({
      model: this.model, max_tokens: 1024, system: SYSTEM_PROMPT,
      tools: claudeTools, messages,
    });

    while (response.stop_reason === 'tool_use') {
      const content = response.content;
      messages.push({ role: 'assistant', content });
      const toolResultContent = [];

      for (const block of content.filter(b => b.type === 'tool_use')) {
        console.log('   [Claude] Tool:', block.name, JSON.stringify(block.input).slice(0, 100));
        const result = await executeTool(block.name, block.input);
        toolResults.push({ tool: block.name, input: block.input, result });
        toolResultContent.push({ type: 'tool_result', tool_use_id: block.id, content: JSON.stringify(result) });
      }

      messages.push({ role: 'user', content: toolResultContent });
      response = await this.client.messages.create({
        model: this.model, max_tokens: 1024, system: SYSTEM_PROMPT,
        tools: claudeTools, messages,
      });
    }

    const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('\n');
    messages.push({ role: 'assistant', content: response.content });
    return { message: text, toolResults };
  }
}

// ════════════════════════════════════════════
// OPENAI PROVIDER
// ════════════════════════════════════════════

class OpenAIProvider {
  constructor() {
    this.client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    this.model = process.env.OPENAI_MODEL || 'gpt-4o';
    console.log('   AI: OpenAI (' + this.model + ')');
  }

  async chat(messages, executeTool) {
    const toolResults = [];

    // Build OpenAI message array with system prompt
    const oaiMessages = [{ role: 'system', content: SYSTEM_PROMPT }];
    for (const m of messages) {
      if (m.role === 'user') {
        if (Array.isArray(m.content) && m.content[0] && m.content[0].type === 'tool_result') continue;
        const text = typeof m.content === 'string' ? m.content : (m.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
        if (text) oaiMessages.push({ role: 'user', content: text });
      } else if (m.role === 'assistant') {
        if (m._oai_tool_calls) {
          oaiMessages.push({ role: 'assistant', content: m._oai_text || null, tool_calls: m._oai_tool_calls });
        } else {
          const text = typeof m.content === 'string' ? m.content : (Array.isArray(m.content) ? m.content.filter(b => b.type === 'text').map(b => b.text).join('\n') : '');
          if (text) oaiMessages.push({ role: 'assistant', content: text });
        }
      } else if (m.role === 'tool') {
        oaiMessages.push(m);
      }
    }

    let response = await this.client.chat.completions.create({
      model: this.model, max_tokens: 1024, messages: oaiMessages,
      tools: openaiTools, tool_choice: 'auto',
    });
    let choice = response.choices[0];

    while (choice.finish_reason === 'tool_calls') {
      const assistantMsg = choice.message;
      oaiMessages.push(assistantMsg);
      messages.push({ role: 'assistant', content: assistantMsg.content || '', _oai_tool_calls: assistantMsg.tool_calls, _oai_text: assistantMsg.content });

      for (const tc of assistantMsg.tool_calls) {
        const name = tc.function.name;
        const args = JSON.parse(tc.function.arguments);
        console.log('   [OpenAI] Tool:', name, JSON.stringify(args).slice(0, 100));
        const result = await executeTool(name, args);
        toolResults.push({ tool: name, input: args, result });
        const toolMsg = { role: 'tool', tool_call_id: tc.id, content: JSON.stringify(result) };
        oaiMessages.push(toolMsg);
        messages.push(toolMsg);
      }

      response = await this.client.chat.completions.create({
        model: this.model, max_tokens: 1024, messages: oaiMessages,
        tools: openaiTools, tool_choice: 'auto',
      });
      choice = response.choices[0];
    }

    const text = choice.message.content || '';
    messages.push({ role: 'assistant', content: text });
    return { message: text, toolResults };
  }
}

// ════════════════════════════════════════════
// MOCK PROVIDER (no API key needed)
// ════════════════════════════════════════════

class MockProvider {
  constructor() {
    console.log('   AI: Mock Engine (no API key required)');
  }

  async chat(messages, executeTool) {
    await new Promise(r => setTimeout(r, 300 + Math.random() * 600));

    // Find last user text message
    const lastUser = [...messages].reverse().find(m => m.role === 'user' && (typeof m.content === 'string' || (Array.isArray(m.content) && m.content.some(b => typeof b === 'string' || b.type === 'text'))));
    const userText = typeof lastUser?.content === 'string' ? lastUser.content : (lastUser?.content?.find(b => b.type === 'text')?.text || '');
    const msg = userText.toLowerCase();
    const toolResults = [];

    // ── LOGIN ──
    if (msg.includes('log in') || msg.includes('login') || msg.includes('sign in')) {
      if (msg.includes('demo@') || msg.includes('demo123')) {
        const r = await executeTool('login', { email:'demo@tristatelvs.com', password:'demo123' });
        toolResults.push({ tool:'login', input:{}, result:r });
        if (r.user) return { message: 'Welcome back, **' + r.user.name + '**! Signed in as ' + r.user.company + '. You can now add items to cart and checkout.', toolResults };
      }
      return { message: 'Please provide your credentials. For demo: say **"Login with demo@tristatelvs.com demo123"**', toolResults };
    }

    // ── CHECKOUT ──
    if (msg.includes('checkout') || msg.includes('check out') || msg.includes('place order')) {
      const r = await executeTool('checkout', {});
      toolResults.push({ tool:'checkout', input:{}, result:r });
      if (r.error) return { message: r.error, toolResults };
      return { message: 'Order placed!\n\n**Order:** ' + r.order_id + '\n**Total:** $' + r.total.toFixed(2) + '\n**Delivery:** ' + r.estimated_delivery + '\n\nThank you!', toolResults };
    }

    // ── VIEW CART ──
    if (msg.includes('cart') && (msg.includes('show') || msg.includes('view') || msg.includes('see') || msg.includes('what'))) {
      const r = await executeTool('get_cart', {});
      toolResults.push({ tool:'get_cart', input:{}, result:r });
      if (r.error) return { message: r.error + ' Please sign in first.', toolResults };
      if (!r.items || r.items.length === 0) return { message: 'Your cart is empty. What are you looking for?', toolResults };
      return { message: 'Your cart: **' + r.item_count + ' items**, subtotal: **$' + r.subtotal.toFixed(2) + '**. Ready to checkout?', toolResults };
    }

    // ── ADD TO CART ──
    if (msg.includes('add') && msg.includes('cart')) {
      const cleanQ = msg.replace(/add|to|my|cart|the|please|some|a|an/gi, '').trim();
      const products = await executeTool('search_products', { query: cleanQ, limit: 1 });
      if (products.results && products.results.length > 0) {
        const p = products.results[0];
        let qty = 1;
        const qm = msg.match(/(\d+)\s*(x|of|units?|pcs?)?/);
        if (qm && parseInt(qm[1]) <= 100) qty = parseInt(qm[1]) || 1;
        const r = await executeTool('add_to_cart', { product_id: p.id, quantity: qty });
        toolResults.push({ tool:'add_to_cart', input:{ product_id:p.id, quantity:qty }, result:r });
        if (r.error) return { message: r.error, toolResults };
        return { message: r.message, toolResults };
      }
      return { message: 'Which product would you like to add? Click **Add to Cart** on a product card, or search first.', toolResults };
    }

    // ── CATEGORIES ──
    if (msg.includes('categories') || msg.includes('what do you sell') || msg.includes('what do you have') || msg.includes('what products')) {
      const r = await executeTool('get_categories', {});
      toolResults.push({ tool:'get_categories', input:{}, result:r });
      let text = "Here's what we carry:\n\n";
      for (const c of r) text += '- **' + c.name + '** (' + c.product_count + ' products)\n';
      text += '\nWhat interests you?';
      return { message: text, toolResults };
    }

    // ── PRODUCT DETAIL ──
    if (msg.includes('tell me more') || msg.includes('details') || msg.includes('more about')) {
      const idMatch = msg.match(/\d{3,}/);
      if (idMatch) {
        const r = await executeTool('get_product_details', { product_id: idMatch[0] });
        toolResults.push({ tool:'get_product_details', input:{ product_id:idMatch[0] }, result:r });
        if (!r.error) return { message: '**' + r.name + '**\n\nBrand: ' + r.brand + ' | SKU: ' + r.sku + '\nPrice: $' + r.price.toFixed(2) + '\n\n' + r.description, toolResults };
      }
    }

    // ── SEARCH BY CATEGORY ──
    const catMap = {
      'cctv|camera|surveillance|dome|bullet|dvr|nvr|recorder': 'camera',
      'access control|card reader|face recognition|badge': 'access control',
      'network|switch|router|access point|wifi|wi-fi|ubiquiti|unifi|poe switch': 'network',
      'intercom|doorbell|door station|aiphone': 'intercom',
      'cable|wire|cat6|cat5|rg59|fiber|plenum|coax': 'cable',
      'fire|smoke|detector|alarm|pir|motion|intrusion|dsc': 'fire alarm',
      'ups|power|surge|battery|backup|cyberpower': 'ups power',
    };
    for (const [pattern, searchTerm] of Object.entries(catMap)) {
      if (new RegExp(pattern, 'i').test(msg)) {
        const r = await executeTool('search_products', { query: searchTerm, limit: 5 });
        toolResults.push({ tool:'search_products', input:{ query:searchTerm }, result:r });
        return { message: 'Here are products matching **' + searchTerm + '**:', toolResults };
      }
    }

    // ── SEARCH BY BRAND ──
    for (const b of ['hikvision','uniview','ubiquiti','tp-link','tp link','aiphone','dsc','hid','hunt','wavenet','cyberpower','altronix','elk']) {
      if (msg.includes(b)) {
        const r = await executeTool('search_products', { query: b, limit: 5 });
        toolResults.push({ tool:'search_products', input:{ query:b }, result:r });
        return { message: 'Here\'s what we have from **' + b.charAt(0).toUpperCase() + b.slice(1) + '**:', toolResults };
      }
    }

    // ── GENERIC KEYWORD SEARCH ──
    const stopWords = new Set(['i','need','want','looking','for','a','an','the','some','me','my','do','you','have','any','show','find','get','can','please','what','about','good','best','recommend','help','with','of']);
    const keywords = msg.split(/\s+/).filter(w => w.length > 2 && !stopWords.has(w));
    if (keywords.length > 0) {
      const r = await executeTool('search_products', { query: keywords.join(' '), limit: 5 });
      toolResults.push({ tool:'search_products', input:{ query: keywords.join(' ') }, result:r });
      if (r.results && r.results.length > 0) return { message: 'Here\'s what I found:', toolResults };
    }

    // ── GREETING ──
    if (/^(hi|hello|hey|good morning|good afternoon|howdy)\b/.test(msg)) {
      return { message: "Hey! Welcome to Tristate LVS. I can help you find cameras, networking gear, access control, cables, and more. What project are you working on?", toolResults };
    }

    // ── FALLBACK ──
    return { message: "I can help you with:\n\n- **Find products** — tell me what you need\n- **Browse categories** — say \"show categories\"\n- **Your cart** — say \"show my cart\"\n- **Checkout** — say \"checkout\"\n\nTry: \"I need cameras for a warehouse\"", toolResults };
  }
}

// ════════════════════════════════════════════
// FACTORY
// ════════════════════════════════════════════

function createProvider() {
  const p = (process.env.AI_PROVIDER || 'mock').toLowerCase();
  if (p === 'claude') {
    if (!process.env.ANTHROPIC_API_KEY) { console.warn('   ANTHROPIC_API_KEY missing -> falling back to mock'); return new MockProvider(); }
    return new ClaudeProvider();
  }
  if (p === 'openai') {
    if (!process.env.OPENAI_API_KEY) { console.warn('   OPENAI_API_KEY missing -> falling back to mock'); return new MockProvider(); }
    return new OpenAIProvider();
  }
  return new MockProvider();
}

module.exports = { createProvider };
