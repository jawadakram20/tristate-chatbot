/**
 * VENDURE API — Real Tristate LVS product data via Vendure GraphQL
 *
 * Products, search, categories → real Vendure shop-api
 * Cart → real Vendure anonymous orders (cookie-based sessions)
 * Login → mock (AWS Cognito auth is too complex for chatbot demo)
 * Checkout → simulated (requires full Cognito auth for real payment)
 */

const { v4: uuidv4 } = require('uuid');

const VENDURE_URL = process.env.VENDURE_SHOP_API_URL || 'http://localhost:3001/shop-api';

// Mock sessions (login only — cart uses real Vendure anonymous orders)
const mockSessions = {};
const MOCK_USERS = {
  'demo@tristatelvs.com': { id: 'usr_001', name: 'Demo User', email: 'demo@tristatelvs.com', password: 'demo123', company: 'ABC Security Solutions' },
  'john@installer.com': { id: 'usr_002', name: 'John Installer', email: 'john@installer.com', password: 'john123', company: 'JR Installations' },
};

// ── GraphQL helper ──────────────────────────────────────────────────────────
async function gql(query, variables = {}, cookie = '') {
  const headers = { 'Content-Type': 'application/json' };
  // cookie may be a full "set-cookie" header value — extract just name=value pairs
  if (cookie) headers['Cookie'] = parseCookieForRequest(cookie);

  const response = await fetch(VENDURE_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
  });

  // Capture the set-cookie header to carry session state across tool calls
  const newCookie = response.headers.get('set-cookie');
  const json = await response.json();

  if (json.errors) {
    console.error('[Vendure]', json.errors.map(e => e.message).join(' | '));
  }

  return { data: json.data || {}, newCookie };
}

// Parse a set-cookie header into a Cookie request header value
// e.g. "session=abc123; Path=/; HttpOnly" → "session=abc123"
function parseCookieForRequest(cookieStr) {
  if (!cookieStr) return '';
  return cookieStr
    .split(',')
    .map(part => part.split(';')[0].trim())
    .filter(Boolean)
    .join('; ');
}

// ── Helpers ─────────────────────────────────────────────────────────────────
function stripHtml(html) {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 400);
}

function cents(val) {
  return Math.round(val) / 100;
}

// Extract "BRAND" from "BRAND | Product Name" naming convention
function parseBrand(productName) {
  const match = productName && productName.match(/^([^|]+)\s*\|/);
  return match ? match[1].trim() : '';
}

function getBrandFromFacets(facetValues) {
  const f = (facetValues || []).find(fv => fv.facet?.code === 'brand');
  return f ? f.name : '';
}

function getCategoryFromFacets(facetValues) {
  // Pick the shortest (most general) category facet value
  const cats = (facetValues || []).filter(fv => fv.facet?.code === 'category');
  if (!cats.length) return 'General';
  cats.sort((a, b) => a.name.length - b.name.length);
  return cats[0].name;
}

function mapSearchItem(item) {
  const price = item.priceWithTax?.value
    ? cents(item.priceWithTax.value)
    : cents(item.priceWithTax?.min || 0);
  const brand = parseBrand(item.productName);
  // Strip "BRAND | " prefix from display name for cleaner presentation
  const displayName = item.productName.includes('|')
    ? item.productName.split('|').slice(1).join('|').trim()
    : item.productName;
  return {
    id: item.productId,
    sku: item.sku || item.slug || item.productId,
    name: item.productName,
    displayName,
    brand,
    category: 'General',
    price,
    stock: 0, // search API doesn't expose stock; use get_product_details for stock
    description: stripHtml(item.description),
    image: item.productAsset?.preview || '',
  };
}

// ── SEARCH PRODUCTS ──────────────────────────────────────────────────────────
// Replace with: GET {VENDURE}/shop-api  query { search(...) }
async function searchProducts({ query, category, brand, min_price, max_price, limit = 5 }, cookie = '') {
  // Use brand OR query as search term (whichever is most specific); filter others client-side
  // Vendure search works best with a single focused term
  const term = brand || query || category || '';

  const { data } = await gql(`
    query Search($term: String!, $take: Int!) {
      search(input: {
        term: $term
        take: $take
        groupByProduct: true
      }) {
        items {
          productId
          productName
          slug
          description
          sku
          priceWithTax {
            ... on PriceRange { min max }
            ... on SinglePrice { value }
          }
          productAsset { preview }
        }
        totalItems
      }
    }
  `, { term: term || '', take: Math.min(limit * 4, 30) }, cookie);

  let items = (data.search?.items || []).map(mapSearchItem);

  // Apply client-side filters on top of search results
  if (brand) {
    const bl = brand.toLowerCase();
    items = items.filter(p => p.brand.toLowerCase().includes(bl) || p.name.toLowerCase().includes(bl));
  }
  if (query && brand) {
    // When both brand and query are specified, also filter by query keywords in the name
    const ql = query.toLowerCase();
    items = items.filter(p => p.name.toLowerCase().includes(ql) || p.description.toLowerCase().includes(ql));
  }
  // Note: category filtering is handled by the search term relevance above
  if (min_price) items = items.filter(p => p.price >= min_price);
  if (max_price) items = items.filter(p => p.price <= max_price);

  return { results: items.slice(0, limit), total: data.search?.totalItems || items.length };
}

// ── GET PRODUCT DETAILS ──────────────────────────────────────────────────────
// Replace with: GET {VENDURE}/shop-api  query { product(id: "...") }
async function getProductDetails({ product_id }, cookie = '') {
  const { data } = await gql(`
    query GetProduct($id: ID!) {
      product(id: $id) {
        id name slug description
        facetValues { name facet { code name } }
        variants { id sku price stockLevel }
        featuredAsset { preview }
      }
    }
  `, { id: product_id }, cookie);

  const p = data.product;
  if (!p) return { error: 'Product not found' };

  const variant = p.variants[0] || {};
  return {
    id: p.id,
    variantId: variant.id,
    sku: variant.sku || p.slug,
    name: p.name,
    brand: getBrandFromFacets(p.facetValues) || parseBrand(p.name),
    category: getCategoryFromFacets(p.facetValues),
    price: cents(variant.price || 0),
    stock: parseInt(variant.stockLevel) || 0,
    description: stripHtml(p.description),
    image: p.featuredAsset?.preview || '',
  };
}

// ── GET CATEGORIES ───────────────────────────────────────────────────────────
// Replace with: GET {VENDURE}/shop-api  query { collections(...) }
async function getCategories(cookie = '') {
  const { data } = await gql(`
    {
      collections(options: { topLevelOnly: true, take: 40 }) {
        items {
          id name slug
          productVariants { totalItems }
          children { id name slug }
        }
      }
    }
  `, {}, cookie);

  return (data.collections?.items || [])
    .filter(c => (c.productVariants?.totalItems || 0) > 0)
    .map(c => ({
      name: c.name,
      subcategories: (c.children || []).map(ch => ch.name),
      product_count: c.productVariants?.totalItems || 0,
    }))
    .sort((a, b) => b.product_count - a.product_count)
    .slice(0, 15);
}

// ── LOGIN (mock — real auth uses AWS Cognito, requires OAuth flow) ───────────
function login({ email, password }) {
  const u = MOCK_USERS[email];
  if (!u || u.password !== password) return { error: 'Invalid email or password' };
  const sid = uuidv4();
  mockSessions[sid] = { userId: u.id, email: u.email, name: u.name, company: u.company };
  return { session_id: sid, user: { name: u.name, email: u.email, company: u.company } };
}

function checkAuth(sid) {
  return mockSessions[sid] || null;
}

// ── ADD TO CART ──────────────────────────────────────────────────────────────
// Uses real Vendure anonymous order (no login needed)
async function addToCart({ session_id, product_id, quantity = 1 }, cookie = '') {
  if (!mockSessions[session_id]) return { error: 'Not authenticated. Please ask them to log in first.' };

  // Get variant ID for this product
  const { data: pData } = await gql(`
    query GetVariant($id: ID!) {
      product(id: $id) {
        id name
        variants { id sku price stockLevel }
      }
    }
  `, { id: product_id }, cookie);

  const product = pData.product;
  if (!product) return { error: 'Product not found' };

  const variant = product.variants[0];
  if (!variant) return { error: 'No variant available for this product' };

  const stock = parseInt(variant.stockLevel) || 0;
  if (stock > 0 && stock < quantity) {
    return { error: `Only ${stock} units available` };
  }

  const { data, newCookie } = await gql(`
    mutation AddItem($variantId: ID!, $qty: Int!) {
      addItemToOrder(productVariantId: $variantId, quantity: $qty) {
        ... on Order {
          id code state
          lines {
            id quantity
            productVariant { id name sku price }
            linePriceWithTax
          }
          subTotalWithTax totalWithTax
        }
        ... on ErrorResult { errorCode message }
        ... on InsufficientStockError { errorCode message quantityAvailable }
      }
    }
  `, { variantId: variant.id, qty: quantity }, cookie);

  const result = data.addItemToOrder;
  if (result?.errorCode) return { error: result.message || result.errorCode };

  if (result?.lines) {
    const cart = buildCartSummary(result, product_id);
    return { message: `Added ${quantity}x ${product.name} to cart`, cart, _cookie: newCookie };
  }

  return { error: 'Failed to add to cart' };
}

// ── GET CART ─────────────────────────────────────────────────────────────────
async function getCart({ session_id }, cookie = '') {
  if (!mockSessions[session_id]) return { error: 'Not authenticated. Please ask them to log in first.' };

  const { data } = await gql(`
    {
      activeOrder {
        id code state
        lines {
          id quantity
          productVariant { id name sku price }
          linePriceWithTax
        }
        subTotalWithTax totalWithTax
      }
    }
  `, {}, cookie);

  const order = data.activeOrder;
  if (!order?.lines?.length) return { items: [], item_count: 0, subtotal: 0 };

  return buildCartSummary(order);
}

function buildCartSummary(order, productId) {
  return {
    items: (order.lines || []).map(l => ({
      lineId: l.id,
      product_id: l.productVariant?.id || productId,
      name: l.productVariant?.name || '',
      sku: l.productVariant?.sku || '',
      price: cents(l.productVariant?.price || 0),
      quantity: l.quantity,
    })),
    item_count: (order.lines || []).reduce((s, l) => s + l.quantity, 0),
    subtotal: cents(order.subTotalWithTax || 0),
  };
}

// ── REMOVE FROM CART ─────────────────────────────────────────────────────────
async function removeFromCart({ session_id, product_id }, cookie = '') {
  if (!mockSessions[session_id]) return { error: 'Not authenticated' };

  const cart = await getCart({ session_id }, cookie);
  if (cart.error) return cart;

  const line = cart.items.find(i => i.product_id === product_id);
  if (!line) return { error: 'Item not in cart' };

  const { data } = await gql(`
    mutation RemoveLine($lineId: ID!) {
      removeOrderLine(orderLineId: $lineId) {
        ... on Order { id lines { id } subTotalWithTax totalWithTax }
        ... on ErrorResult { errorCode message }
      }
    }
  `, { lineId: line.lineId }, cookie);

  const result = data.removeOrderLine;
  if (result?.errorCode) return { error: result.message };

  const updatedCart = await getCart({ session_id }, cookie);
  return { message: 'Item removed', cart: updatedCart };
}

// ── CHECKOUT (simulated — real checkout requires Cognito auth + payment) ─────
async function checkout({ session_id, shipping_address, payment_method }, cookie = '') {
  if (!mockSessions[session_id]) return { error: 'Not authenticated. Please log in first.' };

  const cart = await getCart({ session_id }, cookie);
  if (cart.error) return cart;
  if (!cart.items?.length) return { error: 'Cart is empty' };

  const user = mockSessions[session_id];
  const orderId = 'ORD-' + Date.now().toString(36).toUpperCase();
  const tax = Math.round(cart.subtotal * 0.08875 * 100) / 100;
  const total = Math.round((cart.subtotal + tax) * 100) / 100;

  return {
    order_id: orderId,
    status: 'confirmed',
    items: cart.items,
    subtotal: cart.subtotal,
    tax,
    total,
    shipping_address: shipping_address || 'On file',
    payment_method: payment_method || 'Account credit',
    estimated_delivery: '3-5 business days',
    message: `Order ${orderId} placed successfully! A confirmation will be sent to ${user.email}.`,
  };
}

module.exports = {
  searchProducts,
  getProductDetails,
  getCategories,
  login,
  checkAuth,
  addToCart,
  getCart,
  removeFromCart,
  checkout,
};
