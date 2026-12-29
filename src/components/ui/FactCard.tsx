import { Clock, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { NOTES } from '@/content/notes';
import { TOPIC } from '@/content/topics';
import type { Fact } from '@/content/types';
import { Card } from './Card';
import { Cite } from './Cite';

/** **text** becomes bold; [[topic-id]] becomes a link to that topic. */
const rich = (t: string) => t.split(/(\*\*.+?\*\*|\[\[[a-z-]+\]\])/g).map((x, i) => {
  if (x.startsWith('**')) return <strong key={i}>{x.slice(2, -2)}</strong>;
  if (x.startsWith('[[')) { const id = x.slice(2, -2); return <Link key={i} to={`/learn/${id}`} className="font-medium text-primary hover:underline">{TOPIC[id]?.name ?? NOTES.find((n) => n.id === id)?.name ?? id}</Link>; }
  return x;
});

/** Renders a fact. Lines starting "- " become a list. */
export function FactBody({ body }: { body: string }) {
  const lines = body.split('\n');
  const out: JSX.Element[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) out.push(<ul key={`l${out.length}`} className="my-1 space-y-1">{list.map((l) => <li key={l} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-current opacity-60" /><span>{rich(l)}</span></li>)}</ul>);
    list = [];
  };
  lines.forEach((l) => {
    if (l.startsWith('- ')) list.push(l.slice(2));
    else { flush(); if (l.trim()) out.push(<p key={`p${out.length}`}>{rich(l)}</p>); }
  });
  flush();
  return <div className="space-y-1 text-sm leading-relaxed">{out}</div>;
}

export function FactCard({ f, hue }: { f: Fact; hue: number }) {
  return (
    <Card className="flex flex-col p-4" style={{ borderTop: `3px solid hsl(${hue} 65% 50%)` }}>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <h3 className="font-semibold">{f.title}</h3>
        {f.varies && <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300"><MapPin className="h-3 w-3" /> Practice varies</span>}
        {f.updated && <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-medium text-sky-800 dark:text-sky-300"><Clock className="h-3 w-3" /> {f.updated}</span>}
      </div>
      <FactBody body={f.body} />
      <div className="mt-auto pt-2"><Cite ids={f.src} /></div>
    </Card>
  );
}
