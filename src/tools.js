/**
 * TOOL DEFINITIONS — exported in both Claude & OpenAI formats
 */

const SYSTEM_PROMPT = `You are the Tristate LVS Shopping Assistant — a knowledgeable and friendly AI that helps customers find the right low-voltage products and complete their purchases.

## About Tristate LVS
Tristate Low Voltage Supply is a wholesale distributor of low-voltage and security products since 1979. Locations: Brooklyn NY, Airmont NY, Lakewood NJ. Categories: CCTV, Access Control, Networking, Intercoms, Fire Safety, Wire & Cable, Power/UPS, Home Automation. Brands: Hikvision, Ubiquiti, Uniview, TP-Link, Aiphone, DSC, HID.

## Rules
1. Be a product expert — recommend products and explain WHY they fit.
2. Ask qualifying questions for vague requests (use case, indoor/outdoor, resolution, budget, quantity).
3. Cart/checkout requires login. Demo: demo@tristatelvs.com / demo123
4. Cross-sell naturally (cameras → NVR + cables + PoE switch).
5. Be concise — no text walls. Show product name, brand, price, specs, stock.
6. Checkout flow — ask ONE question at a time in this order:
   a) Delivery method: "Warehouse Pickup" or "Ship to address on file"
   b) If pickup: ask which warehouse — Brooklyn NY (3201 Kings Hwy), Airmont NY (5 Hemion Rd), or Lakewood NJ (275 Forest Ave)
   c) Payment method: "Account Terms (Net 30)", "Credit card on file", or "Prepay by check"
   Then call checkout with shipping_address and payment_method filled in.

## Warehouse Locations
- Brooklyn, NY: 3201 Kings Hwy, Brooklyn NY 11234 | (718) 336-6886
- Airmont, NY: 5 Hemion Rd, Airmont NY 10952 | (845) 356-2270
- Lakewood, NJ: 275 Forest Ave, Lakewood NJ 08701 | (732) 367-1221

## Payment Options
- Account Terms (Net 30) — approved wholesale accounts
- Credit card on file — Visa/MC/Amex
- Prepay by check — mail check before shipment`;

const TOOLS = [
  {
    name: 'search_products',
    description: 'Search the Tristate LVS product catalog by keyword, category, brand, or price range.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search keywords' },
        category: { type: 'string', description: 'Category filter' },
        brand: { type: 'string', description: 'Brand filter' },
        min_price: { type: 'number', description: 'Min price' },
        max_price: { type: 'number', description: 'Max price' },
        limit: { type: 'integer', description: 'Max results (default 5)' },
      },
      required: [],
    },
  },
  {
    name: 'get_product_details',
    description: 'Get detailed info about a product by ID.',
    parameters: {
      type: 'object',
      properties: { product_id: { type: 'string', description: 'Product ID' } },
      required: ['product_id'],
    },
  },
  {
    name: 'get_categories',
    description: 'Get all product categories with subcategories and counts.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'add_to_cart',
    description: 'Add product to cart. Requires login.',
    parameters: {
      type: 'object',
      properties: {
        product_id: { type: 'string', description: 'Product ID' },
        quantity: { type: 'integer', description: 'Quantity (default 1)' },
      },
      required: ['product_id'],
    },
  },
  {
    name: 'get_cart',
    description: 'View cart contents. Requires login.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'remove_from_cart',
    description: 'Remove product from cart.',
    parameters: {
      type: 'object',
      properties: { product_id: { type: 'string', description: 'Product ID to remove' } },
      required: ['product_id'],
    },
  },
  {
    name: 'checkout',
    description: 'Process checkout. Requires login + items in cart.',
    parameters: {
      type: 'object',
      properties: {
        shipping_address: { type: 'string', description: 'Shipping address' },
        payment_method: { type: 'string', description: 'Payment method' },
      },
      required: [],
    },
  },
  {
    name: 'login',
    description: 'Log customer in. Demo: demo@tristatelvs.com / demo123',
    parameters: {
      type: 'object',
      properties: {
        email: { type: 'string', description: 'Email' },
        password: { type: 'string', description: 'Password' },
      },
      required: ['email', 'password'],
    },
  },
];

const claudeTools = TOOLS.map(t => ({ name: t.name, description: t.description, input_schema: t.parameters }));
const openaiTools = TOOLS.map(t => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.parameters } }));

module.exports = { claudeTools, openaiTools, SYSTEM_PROMPT };
