import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { askAssistant } from '../services/chatService';
import { findAnswer, getFaqById, suggestionsFor } from './chatFaq';

let nextId = 1;
const msg = (role, text, extra = {}) => ({ id: nextId++, role, text, ...extra });

export default function ChatBot() {
  const { user, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState(() => [
    msg('assistant', 'Hi! I’m the Eventide assistant. I can show you how to create an event and answer questions about using the app.', { topics: true }),
  ]);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, busy, open]);

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
  }, [open]);

  const push = m => setMessages(prev => [...prev, m]);

  // A suggestion chip: answer straight from the built-in guide.
  const askTopic = topic => {
    const hit = getFaqById(topic.id, isAdmin);
    push(msg('user', topic.label));
    push(msg('assistant', hit.text, { link: hit.link }));
  };

  const send = async e => {
    e.preventDefault();
    const q = input.trim();
    if (!q || busy) return;
    setInput('');
    const userMsg = msg('user', q);
    push(userMsg);

    // Logged-in users get the AI assistant first.
    if (user) {
      setBusy(true);
      try {
        const history = [...messages, userMsg]
          .slice(-10)
          .map(m => ({ role: m.role, content: m.text }));
        const reply = await askAssistant(history);
        push(msg('assistant', reply));
        setBusy(false);
        return;
      } catch (err) {
        setBusy(false);
        if (err.status === 429) {
          push(msg('assistant', err.message));
          return;
        }
        // Not set up or unreachable: fall back to the built-in answers below.
      }
    }

    const hit = findAnswer(q, isAdmin);
    if (hit) {
      push(msg('assistant', hit.text, { link: hit.link }));
    } else {
      push(
        msg(
          'assistant',
          user
            ? 'I can’t answer that right now. Here are the topics I can help with:'
            : 'I’m not sure about that one. Pick a topic below, or log in so I can answer other questions.',
          { topics: true }
        )
      );
    }
  };

  const suggestions = suggestionsFor(isAdmin);

  return (
    <>
      {open && (
        <section className="ems-chat" role="dialog" aria-label="Eventide assistant" onKeyDown={e => e.key === 'Escape' && setOpen(false)}>
          <header className="ems-chat-head">
            <strong>Eventide assistant</strong>
            <button type="button" className="ems-chat-close" aria-label="Close chat" onClick={() => setOpen(false)}>×</button>
          </header>

          <div className="ems-chat-body" ref={listRef} role="log" aria-live="polite">
            {messages.map(m => (
              <div key={m.id} className={`ems-chat-msg ${m.role}`}>
                <div className="ems-chat-bubble">
                  {m.text}
                  {m.link && (
                    <div className="mt-2">
                      <Link to={m.link.to} onClick={() => setOpen(false)}>{m.link.label}</Link>
                    </div>
                  )}
                </div>
                {m.topics && (
                  <div className="ems-chat-topics">
                    {suggestions.map(s => (
                      <button key={s.id} type="button" className="ems-chat-chip" onClick={() => askTopic(s)}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="ems-chat-msg assistant">
                <div className="ems-chat-bubble text-muted">Thinking…</div>
              </div>
            )}
          </div>

          <form className="ems-chat-form" onSubmit={send}>
            <input
              ref={inputRef}
              className="form-control"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={user ? 'Ask a question…' : 'Ask about creating an event…'}
              maxLength={500}
              aria-label="Your question"
            />
            <button type="submit" className="btn ems-btn-primary ml-2" disabled={busy || !input.trim()}>Send</button>
          </form>
        </section>
      )}

      <button type="button" className="ems-chat-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Close help' : 'Need help?'}
      </button>
    </>
  );
}
