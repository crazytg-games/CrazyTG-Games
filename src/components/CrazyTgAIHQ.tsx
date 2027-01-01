import { useState } from 'react';
import { X } from 'lucide-react';
import { idToken } from '../lib/players';

const AGENTS = [['pm', 'Project Manager'], ['game', 'Game Developer'], ['web', 'Website Engineer'], ['qa', 'QA Tester'], ['feedback', 'Feedback Manager'], ['security', 'Security Agent']] as const;
type Id = (typeof AGENTS)[number][0];
type Msg = { role: 'user' | 'assistant'; content: string; tools?: string[] };

function HQ({ onClose }: { onClose: () => void }) {
  const [agent, setAgent] = useState<Id>('pm');
  const [chats, setChats] = useState<Partial<Record<Id, Msg[]>>>({});
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [usage, setUsage] = useState('');
  const chat = chats[agent] ?? [];

  const send = async () => {
    const content = text.trim();
    if (!content || busy) return;
    const id = agent;
    const next: Msg[] = [...chat, { role: 'user', content }];
    setChats((c) => ({ ...c, [id]: next }));
    setText(''); setError(''); setBusy(true);
    try {
      const payload = JSON.stringify({ agent: id, messages: next.map((m) => ({ role: m.role, content: m.content.slice(0, 6000) })) });
      const request = async (forceRefresh: boolean) => fetch('/api/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await idToken(forceRefresh)}` },
        body: payload,
        cache: 'no-store',
      });
      let res = await request(false);
      if (res.status === 401) res = await request(true);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      setChats((c) => ({ ...c, [id]: [...next, { role: 'assistant', content: data.reply, tools: data.tools }] }));
      setUsage(`${data.usage.tokensToday.toLocaleString()} of ${data.usage.limit.toLocaleString()} tokens used today`);
    } catch (e) {
      // Put the question back so it can be sent again.
      setChats((c) => ({ ...c, [id]: next.slice(0, -1) }));
      setText(content);
      setError(e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#090e1d] flex flex-col h-dvh sm:p-6" role="dialog" aria-modal="true" aria-label="CrazyTG AI HQ">
      <div className="w-full max-w-3xl mx-auto flex-1 min-h-0 flex flex-col gap-3 p-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-white">CrazyTG AI HQ</h1>
          <button type="button" onClick={onClose} aria-label="Close AI HQ" className="p-3 rounded-xl bg-white/5 text-slate-300"><X className="w-5 h-5" /></button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {AGENTS.map(([id, name]) => (
            <button key={id} type="button" aria-pressed={agent === id} onClick={() => { setAgent(id); setError(''); }}
              className={`min-h-11 rounded-xl text-sm font-bold border ${agent === id ? 'bg-violet-600 text-white border-violet-400' : 'bg-white/5 text-slate-300 border-white/10'}`}>{name}</button>
          ))}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto space-y-3" aria-live="polite">
          {!chat.length && <p className="text-sm text-slate-400">Ask a question. Agents can read the main branch and make suggestions. They cannot change or deploy anything.</p>}
          {chat.map((m, i) => (
            <div key={i} className={`rounded-xl p-3 text-sm whitespace-pre-wrap break-words ${m.role === 'user' ? 'bg-violet-500/20 ml-8' : 'bg-white/5 mr-4'} text-slate-100`}>
              {m.content}
              {!!m.tools?.length && <div className="mt-2 text-xs text-slate-400">Used: {[...new Set(m.tools)].join(', ')}</div>}
            </div>
          ))}
          {busy && <p className="text-sm text-violet-300">Working…</p>}
        </div>
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        {usage && <p className="text-xs text-slate-500">{usage}</p>}
        <div className="flex gap-2">
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={6000} rows={2} aria-label="Message" className="flex-1 min-w-0 rounded-xl bg-[#111933] border border-white/15 p-2 text-base text-white" />
          <button type="button" onClick={() => void send()} disabled={busy || !text.trim()} className="px-4 rounded-xl bg-violet-600 text-white font-bold disabled:opacity-50">Send</button>
        </div>
      </div>
    </div>
  );
}

// Unmounting on close clears the conversations, including on sign-out.
export default function CrazyTgAIHQ({ open, onClose }: { open: boolean; onClose: () => void }) {
  return open ? <HQ onClose={onClose} /> : null;
}
