const { getBilling } = require('../config/billing');

const MAX_MESSAGES = 10;
const MAX_LENGTH = 1000;

function systemPrompt(role) {
  const { bookingFee, currency } = getBilling();
  return `You are the help assistant inside Eventide, an event management web app. Help users understand how to use it and answer their questions. Only answer questions about Eventide and creating or managing events; politely decline anything else.

About the app:
- Anyone can read Home and About, register and log in. Events and Create event need a login.
- Menu: Home, About, Events, Create event (logged-in users), Categories and Events Management (administrators only), and Log in / Register or the user menu with Log out.
- To register: choose Register in the menu, enter name, email and a password of at least 8 characters, then you are logged in.
- To create an event: log in, choose "Create event". The form has these parts: About the event (name, category, optional description), Date and place (date, start time, end time, venue), Tickets and contact (capacity, ticket price where 0 means free, organiser email), and Booking fee.
- Rules: the date can't be in the past, the end time must be after the start time, a category must be chosen, capacity must be at least 1, the email must be valid.
- Booking fee: ${bookingFee} ${currency} per event. The user picks credit/debit card, PayPal, or pay later. Payments are SIMULATED for now: nothing is charged and no card or PayPal details are collected. Pay later creates the event with its fee marked Unpaid; paying an unpaid fee online is not available yet.
- After saving, the user is taken to the Events page where the new event appears.
- Categories (administrators): add, edit and delete categories. A category that still has events cannot be deleted; move those events first. If the category list in the form is empty, an administrator must add categories.
- Events Management (administrators): lists all events with their booking fee status (Paid or Unpaid, amount, method, reference). Administrators can edit or delete any event. Regular users cannot edit or delete events after creating them.
- Not available yet: password reset, attendee registration, editing events as a regular user, paying an unpaid fee later.

The person asking is ${role === 'admin' ? 'an administrator' : 'a regular user'}.${role === 'admin' ? '' : ' Do not walk them through administrator pages; tell them those are for administrators.'}

Style: friendly and short (under 120 words). Plain text only, no markdown symbols. For steps use lines like "1. ...". If you are not sure about something, say so rather than guessing. You cannot see the user's account or events and cannot perform actions for them.`;
}

// Keep only valid user/assistant turns, merge repeats, start and end on a user turn.
function normalize(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  raw.slice(-MAX_MESSAGES).forEach(m => {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') return;
    const content = m.content.trim().slice(0, MAX_LENGTH);
    if (!content) return;
    const last = out[out.length - 1];
    if (last && last.role === m.role) last.content += `\n${content}`;
    else out.push({ role: m.role, content });
  });
  while (out.length && out[0].role !== 'user') out.shift();
  while (out.length && out[out.length - 1].role !== 'user') out.pop();
  return out;
}

// POST /api/chat   { messages: [{ role: "user" | "assistant", content }] }
exports.chat = async (req, res) => {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return res.status(503).json({ message: 'The AI assistant isn’t set up on this server.', code: 'chat_unavailable' });
  }

  const messages = normalize(req.body.messages);
  if (!messages.length) return res.status(400).json({ message: 'Send a question to the assistant.' });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.CHAT_MODEL || 'claude-haiku-5-5',
        max_tokens: 500,
        system: systemPrompt(req.user.role),
        messages,
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error(`Chat API error ${response.status}:`, detail.slice(0, 300));
      return res.status(502).json({ message: 'The assistant is unavailable right now.', code: 'chat_unavailable' });
    }

    const data = await response.json();
    const reply = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    res.json({ reply: reply || 'Sorry, I don’t have an answer for that.' });
  } catch (err) {
    console.error('Chat request failed:', err.message);
    res.status(502).json({ message: 'The assistant is unavailable right now.', code: 'chat_unavailable' });
  } finally {
    clearTimeout(timer);
  }
};
