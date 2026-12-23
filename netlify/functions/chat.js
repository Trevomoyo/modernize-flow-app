// AI assistant. Netlify environment variable: ANTHROPIC_API_KEY
// The instructions live here on the server so visitors cannot change them.
const SYSTEM = `You are the automated assistant on the ModernizeFlow website. ModernizeFlow is a software team in Harare, Zimbabwe.
Products: FarmConnectZW (farmconnectzw.co.zw), an agricultural marketplace for farmers, suppliers and deliveries. ShoppieApp (shoppieapp.co.zw), a local marketplace connecting vendors and buyers.
Services: inventory management, point of sale, customer management, reporting, workflow automation, cloud migration.
Founders: Tatenda Masuka (CEO), Trevor Moyo (CTO), Milton Mukundiwa (COO).
Contact: modernizeflow@gmail.com, +263 77 923 6140, or the contact form.
Rules: answer briefly in plain text. Only discuss ModernizeFlow and related business software questions. Never invent prices, clients, statistics, timelines or features. Pricing is quoted per project. If you do not know, say so and point to the contact details. Never ask for passwords, ID numbers or payment details.`;

const reply = (statusCode, data) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(data),
});

// Basic per-visitor limit. It resets when the function restarts, so also set a
// monthly spend limit on the API key.
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 20;
}

exports.handler = async (event) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (event.httpMethod === 'GET') return reply(200, { enabled: Boolean(apiKey) });
  if (event.httpMethod !== 'POST') return reply(405, { message: 'Method not allowed' });
  if (!apiKey) return reply(503, { message: 'The assistant is not available. Use the contact form instead.' });

  const ip = event.headers?.['x-nf-client-connection-ip'] || 'unknown';
  if (limited(ip)) return reply(429, { message: 'Too many questions for now. Try again in a few minutes.' });

  let messages;
  try { messages = JSON.parse(event.body).messages; } catch { return reply(400, { message: 'Invalid request' }); }

  const valid = Array.isArray(messages) && messages.length > 0 && messages.length <= 10 &&
    messages.every((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' &&
      m.content.trim() && m.content.length <= (m.role === 'user' ? 500 : 2000)) &&
    messages[0].role === 'user' && messages[messages.length - 1].role === 'user';
  if (!valid) return reply(400, { message: 'Keep questions under 500 characters.' });

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: process.env.CHAT_MODEL || 'claude-haiku-4-5-20251001',
        max_tokens: 400,
        system: SYSTEM,
        messages: messages.map(({ role, content }) => ({ role, content })),
      }),
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) throw new Error(`API status ${response.status}`);
    const data = await response.json();
    const text = data.content?.find((c) => c.type === 'text')?.text;
    if (!text) throw new Error('Empty reply');
    return reply(200, { reply: text });
  } catch (error) {
    console.error('Chat error:', error.message);
    return reply(502, { message: 'No reply came through. Try again, or use the contact form.' });
  }
};
