/**
 * TRISTATE LVS CHATBOT — EXPRESS SERVER
 *
 * AI_PROVIDER=claude  -> Anthropic Claude
 * AI_PROVIDER=openai  -> OpenAI GPT
 * AI_PROVIDER=mock    -> No API key needed
 *
 * Product data pulled from real Vendure GraphQL API (VENDURE_SHOP_API_URL)
 * Cart uses real Vendure anonymous orders; login is mocked (Cognito in prod)
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const vendureApi = require('./vendure-api');
const { createProvider } = require('./ai-provider');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const aiProvider = createProvider();
const sessions = {};

// Tool executor — async, binds Vendure cookie + mock auth session per chat session
function createToolExecutor(session) {
  return async function executeTool(toolName, toolInput) {
    const sid = session.authSessionId;
    const cookie = session.vendureCookie || '';

    // Helper: persist any new Vendure cookie back on the session
    const withCookie = (result) => {
      if (result && result._cookie) {
        session.vendureCookie = result._cookie;
        const { _cookie, ...rest } = result;
        return rest;
      }
      return result;
    };

    switch (toolName) {
      case 'search_products':
        return vendureApi.searchProducts(toolInput, cookie);

      case 'get_product_details':
        return vendureApi.getProductDetails(toolInput, cookie);

      case 'get_categories':
        return vendureApi.getCategories(cookie);

      case 'login': {
        const r = vendureApi.login(toolInput);
        if (r.session_id) { session.authSessionId = r.session_id; session.user = r.user; }
        return r;
      }

      case 'add_to_cart':
        if (!sid) return { error: 'Customer is not logged in. Please ask them to log in first.' };
        return withCookie(await vendureApi.addToCart({ ...toolInput, session_id: sid }, cookie));

      case 'get_cart':
        if (!sid) return { error: 'Customer is not logged in. Please ask them to log in first.' };
        return vendureApi.getCart({ session_id: sid }, cookie);

      case 'remove_from_cart':
        if (!sid) return { error: 'Not logged in.' };
        return vendureApi.removeFromCart({ ...toolInput, session_id: sid }, cookie);

      case 'checkout':
        if (!sid) return { error: 'Customer is not logged in. Please ask them to log in first.' };
        return vendureApi.checkout({ ...toolInput, session_id: sid }, cookie);

      default:
        return { error: 'Unknown tool: ' + toolName };
    }
  };
}

// ── CHAT ENDPOINT ──────────────────────────────────────────────────────────
app.post('/api/chat', async (req, res) => {
  try {
    const { message, conversationId } = req.body;
    if (!message) return res.status(400).json({ error: 'Message is required' });

    if (!sessions[conversationId]) {
      sessions[conversationId] = { messages: [], authSessionId: null, user: null, vendureCookie: null };
    }
    const session = sessions[conversationId];
    session.messages.push({ role: 'user', content: message });
    if (session.messages.length > 30) session.messages = session.messages.slice(-30);

    const executeTool = createToolExecutor(session);
    const { message: reply, toolResults } = await aiProvider.chat(session.messages, executeTool);

    const cartSummary = session.authSessionId
      ? await vendureApi.getCart({ session_id: session.authSessionId }, session.vendureCookie || '')
      : null;

    res.json({
      message: reply,
      toolResults,
      user: session.user,
      provider: process.env.AI_PROVIDER || 'mock',
      cartSummary: cartSummary && !cartSummary.error ? cartSummary : null,
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

app.get('/api/info', (req, res) => {
  const p = process.env.AI_PROVIDER || 'mock';
  res.json({
    provider: p,
    model: p === 'openai' ? (process.env.OPENAI_MODEL || 'gpt-4o')
         : p === 'claude' ? (process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514')
         : 'mock-engine',
    vendureApi: process.env.VENDURE_SHOP_API_URL || 'http://localhost:3001/shop-api',
  });
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.get('*', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

app.listen(PORT, () => {
  const p = (process.env.AI_PROVIDER || 'mock').toUpperCase();
  console.log('\n   Tristate LVS Chatbot');
  console.log('   http://localhost:' + PORT);
  console.log('   AI Provider:  ' + p);
  console.log('   Vendure API:  ' + (process.env.VENDURE_SHOP_API_URL || 'http://localhost:3001/shop-api'));
  console.log('   OpenAI:       ' + (process.env.OPENAI_API_KEY ? 'configured' : 'not set'));
  console.log('   Claude:       ' + (process.env.ANTHROPIC_API_KEY ? 'configured' : 'not set'));
  console.log('');
});
