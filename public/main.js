'use strict';
document.documentElement.classList.add('js');
const $ = (id) => document.getElementById(id);

// Mobile menu
const menuBtn = $('menuBtn');
const nav = $('nav');
menuBtn.hidden = false;
function setMenu(open) {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
}
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

// Contact form
const form = $('contactForm');
if (form) {
  const status = $('contactStatus');
  const button = $('contactBtn');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    status.textContent = '';
    status.classList.remove('error');
    button.disabled = true;
    button.textContent = 'Sending…';
    try {
      const res = await fetch('/.netlify/functions/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.message);
      form.reset();
      status.textContent = 'Message sent. We will reply to your email address.';
    } catch (err) {
      // Keep what they typed and offer to send it from their own email app.
      const body = `Name: ${data.name}\nEmail: ${data.email}\nBusiness: ${data.businessType || 'Not given'}\n\n${data.message}`;
      const link = document.createElement('a');
      link.href = `mailto:modernizeflow@gmail.com?subject=${encodeURIComponent('Website enquiry')}&body=${encodeURIComponent(body)}`;
      link.textContent = 'send it from your email app';
      status.classList.add('error');
      status.replaceChildren('Your message was not sent. Try again, or ', link, '.');
    } finally {
      button.disabled = false;
      button.textContent = 'Send message';
    }
  });
}

// Assistant: only shown when the server has an API key configured
const chat = $('chat');
if (chat) {
  const openBtn = $('chatOpen');
  const log = $('chatLog');
  const input = $('chatInput');
  const send = $('chatForm').querySelector('button');
  let history = [];

  fetch('/.netlify/functions/chat')
    .then((r) => r.json())
    .then((d) => { openBtn.hidden = !d.enabled; })
    .catch(() => {});

  function setChat(open) {
    chat.hidden = !open;
    openBtn.hidden = open;
    openBtn.setAttribute('aria-expanded', String(open));
    (open ? input : openBtn).focus();
  }
  openBtn.addEventListener('click', () => setChat(true));
  $('chatClose').addEventListener('click', () => setChat(false));
  chat.addEventListener('keydown', (e) => { if (e.key === 'Escape') setChat(false); });

  function add(text, who) {
    const p = document.createElement('p');
    p.className = `msg ${who}`;
    p.textContent = text;
    log.append(p);
    log.scrollTop = log.scrollHeight;
    return p;
  }

  $('chatForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || send.disabled) return;
    input.value = '';
    add(text, 'user');
    send.disabled = true;
    const pending = add('Writing a reply…', 'bot');
    const messages = [...history, { role: 'user', content: text }].slice(-9);
    try {
      const res = await fetch('/.netlify/functions/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
      });
      const data = await res.json();
      if (!res.ok || !data.reply) throw new Error(data.message);
      pending.textContent = data.reply;
      history = [...messages, { role: 'assistant', content: data.reply.slice(0, 2000) }];
    } catch (err) {
      pending.textContent = err.message || 'No reply came through. Email modernizeflow@gmail.com instead.';
    } finally {
      send.disabled = false;
      log.scrollTop = log.scrollHeight;
    }
  });
}
