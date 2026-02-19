# Tristate LVS — AI Shopping Assistant

Full-stack chatbot for Tristate Low Voltage Supply. Supports **Claude**, **OpenAI**, and **Mock** (no API key) modes.

## Quick Start

```bash
npm install
cp .env.example .env    # edit AI_PROVIDER and API keys
npm start               # http://localhost:3000
```

## Switch AI Provider (.env)

```bash
AI_PROVIDER=mock     # No API key — instant testing
AI_PROVIDER=claude   # Anthropic Claude (set ANTHROPIC_API_KEY)
AI_PROVIDER=openai   # OpenAI GPT (set OPENAI_API_KEY)
```

Auto-falls back to mock if API key is missing.

## File Structure

```
├── .env.example           # Config template
├── package.json
├── public/
│   ├── index.html         # Chat widget frontend
│   └── widget.js          # Embeddable loader script
└── src/
    ├── server.js          # Express server + chat endpoint
    ├── ai-provider.js     # Claude / OpenAI / Mock abstraction
    ├── tools.js           # Tool definitions (both formats)
    └── mock-api.js        # Mock product/cart/auth APIs
```

## Connecting Real APIs

Each function in `mock-api.js` has a comment with the real endpoint:

```js
// Replace with: GET {API}/products?q=&category=&brand=
function searchProducts({ query, category, brand }) { ... }
```

## Embedding on tristatelvs.com

```html
<script src="https://your-server.com/widget.js" data-server="https://your-server.com"></script>
```
