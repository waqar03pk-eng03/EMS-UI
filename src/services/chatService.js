import { request } from './api';

// messages: [{ role: 'user' | 'assistant', content: string }]
export async function askAssistant(messages) {
  const data = await request('/chat', { method: 'POST', body: JSON.stringify({ messages }) });
  return data.reply;
}
