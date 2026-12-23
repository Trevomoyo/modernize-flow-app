// Sends contact form messages to your Gmail inbox.
// Netlify environment variables: GMAIL_USER, GMAIL_APP_PASSWORD, optional CONTACT_TO
const nodemailer = require('nodemailer');

const reply = (statusCode, data) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(data),
});

const clean = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const oneLine = (value) => value.replace(/[\r\n]+/g, ' ');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return reply(405, { message: 'Method not allowed' });

  let body;
  try { body = JSON.parse(event.body) || {}; } catch { return reply(400, { message: 'Invalid request' }); }

  // Hidden field that only bots fill in
  if (body.website) return reply(200, { success: true });

  const name = oneLine(clean(body.name, 100));
  const email = clean(body.email, 200);
  const businessType = oneLine(clean(body.businessType, 60));
  const message = clean(body.message, 4000);

  if (!name || !message || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) {
    return reply(400, { message: 'Enter your name, a valid email address and a message.' });
  }

  const { GMAIL_USER, GMAIL_APP_PASSWORD, CONTACT_TO } = process.env;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
    console.error('GMAIL_USER or GMAIL_APP_PASSWORD is not set');
    return reply(503, { message: 'Email is not configured' });
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD },
    });
    // Plain text, so nothing a visitor types is rendered as HTML
    await transporter.sendMail({
      from: { name: 'ModernizeFlow website', address: GMAIL_USER },
      to: CONTACT_TO || GMAIL_USER,
      replyTo: email,
      subject: `Website enquiry from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\nBusiness: ${businessType || 'Not given'}\n\n${message}`,
    });
    return reply(200, { success: true });
  } catch (error) {
    console.error('Email error:', error.message);
    return reply(502, { message: 'Could not send the message' });
  }
};
