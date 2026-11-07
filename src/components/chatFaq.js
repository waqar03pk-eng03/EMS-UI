// Built-in answers. They work offline, for visitors who aren't logged in, and as a
// fallback when the AI assistant isn't available. Keep them in step with the app.

export const FAQ = [
  {
    id: 'create',
    label: 'How do I create an event?',
    keywords: ['create event', 'create an event', 'create a new event', 'add event', 'add an event', 'add a new event',
      'new event', 'make an event', 'host an event', 'set up an event', 'creating', 'adding', 'create', 'add'],
    text:
      'Here is how to add an event:\n' +
      '1. Log in (or register first).\n' +
      '2. Choose "Create event" in the menu.\n' +
      '3. About the event: enter the name, pick a category and add a description.\n' +
      '4. Date and place: set the date, start time, end time and venue.\n' +
      '5. Tickets and contact: enter the capacity, the ticket price (0 for free) and your email.\n' +
      '6. Booking fee: choose card, PayPal or pay later.\n' +
      '7. Press the button at the bottom. Your event then appears on the Events page.',
    link: { to: '/create-event', label: 'Open Create event' },
  },
  {
    id: 'fee',
    label: 'How does the booking fee work?',
    keywords: ['booking fee', 'fee', 'pay', 'payment', 'paypal', 'card', 'credit', 'debit', 'cost', 'charge', 'price'],
    text:
      'Creating an event has a booking fee. On the Create event form you can pay it by credit or debit card, or with PayPal.\n' +
      'For now, payments are simulated: nothing is charged and no card or PayPal details are collected.',
    link: { to: '/create-event', label: 'Open Create event' },
  },
  {
    id: 'later',
    label: 'Can I pay later?',
    keywords: ['pay later', 'pay after', 'unpaid', 'later'],
    text:
      'Yes. Choose "Pay later" in the Booking fee section. The event is created and its fee shows as Unpaid to administrators.\n' +
      'Paying an unpaid fee online isn’t available yet.',
  },
  {
    id: 'account',
    label: 'How do I register or log in?',
    keywords: ['register', 'sign up', 'signup', 'account', 'log in', 'login', 'sign in', 'signin', 'password', 'log out', 'logout'],
    text:
      'To register, choose Register in the menu and enter your name, email and a password of at least 8 characters. You are logged in straight away.\n' +
      'Next time, use Log in. Password reset isn’t available yet.',
    link: { to: '/register', label: 'Open Register' },
  },
  {
    id: 'events',
    label: 'Where can I see events?',
    keywords: ['see events', 'view events', 'find events', 'find an event', 'list events', 'browse', 'upcoming', 'events page', 'where are events'],
    text: 'Choose Events in the menu to see every event, with its date, venue, capacity and ticket price. You need to be logged in.',
    link: { to: '/events', label: 'Open Events' },
  },
  {
    id: 'categories',
    label: 'How do I manage categories?',
    adminOnly: true,
    keywords: ['category', 'categories', 'add category', 'add a category', 'create a category', 'new category'],
    text:
      'Administrators open Categories in the menu. Type a name (and an optional description) and press Add category.\n' +
      'Use Edit to rename one, or Delete to remove it. A category that still has events can’t be deleted: move those events first.',
    link: { to: '/categories', label: 'Open Categories' },
  },
  {
    id: 'manage',
    label: 'How do I edit an event?',
    adminOnly: true,
    keywords: ['manage', 'management', 'edit event', 'edit an event', 'change event', 'update event', 'delete event',
      'remove event', 'edit', 'delete', 'paid', 'fee status'],
    text:
      'Administrators open Events Management in the menu. It lists every event and shows whether its booking fee is Paid or Unpaid.\n' +
      'Use Edit to change an event’s details, or Delete to remove it.',
    link: { to: '/manage-events', label: 'Open Events Management' },
  },
  {
    id: 'who',
    label: 'Who can do what?',
    keywords: ['who can', 'permission', 'permissions', 'allowed', 'access', 'admin', 'administrator', 'role'],
    text:
      'Anyone can register. Logged-in users can view events and create new ones.\n' +
      'Administrators can also manage categories and edit or delete any event.',
  },
  {
    id: 'hello',
    keywords: ['hello', 'hi', 'hey', 'thanks', 'thank you', 'good morning', 'good evening'],
    text: 'Happy to help! Ask me about creating an event, the booking fee, or your account.',
  },
];

const ADMIN_NOTE = 'That area is for administrators only. If you need something changed there, please ask an administrator.';

function normalize(s) {
  return ` ${String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
}

export function getFaqById(id, isAdmin) {
  const entry = FAQ.find(f => f.id === id);
  if (!entry) return null;
  if (entry.adminOnly && !isAdmin) return { text: ADMIN_NOTE };
  return { text: entry.text, link: entry.link };
}

// Scores each answer by how many of its keywords appear as whole words or phrases;
// longer phrases count for more. Returns null when nothing matches.
export function findAnswer(question, isAdmin) {
  const q = normalize(question);
  let best = null;
  let bestScore = 0;
  FAQ.forEach(entry => {
    const score = entry.keywords.reduce(
      (sum, kw) => (q.includes(normalize(kw)) ? sum + kw.split(' ').length : sum),
      0
    );
    if (score > bestScore) {
      best = entry;
      bestScore = score;
    }
  });
  return best ? getFaqById(best.id, isAdmin) : null;
}

export function suggestionsFor(isAdmin) {
  return FAQ.filter(f => f.label && (isAdmin || !f.adminOnly));
}
