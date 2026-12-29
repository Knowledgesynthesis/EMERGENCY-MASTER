import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useProgress } from '@/store/progress';
import { topicMastery } from '@/lib/mastery';
import { PILLARS, PILLAR_ORDER as ORDER, TOPICS } from '@/content/topics';
import { QUESTIONS } from '@/content/questions';
import { CASES } from '@/content/cases';
import { NOTES } from '@/content/notes';
import { Card } from '@/components/ui/Card';
import { Ring } from '@/components/ui/Ring';
import { TopicIcon } from '@/components/ui/TopicIcon';

const CHANGED: string[] = [
  "A stroke in the left brain droops the RIGHT side of the face. The old app drew it on the left, twice.",
  "A new left bundle branch block no longer counts as a heart attack by itself. The modified Sgarbossa rule decides.",
  "DKA has new limits since 2024: glucose from 200 mg/dL or known diabetes, ketones from 3 mmol/L. HHS starts at an effective osmolality over 300.",
  "No hCG level rules out an ectopic pregnancy, and none is a reason to withhold the ultrasound. The old app taught a cutoff of 1,500 to 2,000.",
  "\"Severe sepsis\" has been retired since 2016. Children have their own criteria (Phoenix, 2024), and adults a new SOFA-2 (2025).",
  "Infant CPR: the two-finger technique is gone. Use both thumbs or the heel of one hand (AHA 2025).",
  "Trauma starts with x: stop the bleeding you can see, then the airway (ATLS, 11th edition, 2025).",
  "Children have their own neck rule (PECARN, 2024), so most injured necks need no CT.",
  "One head CT raises a child's risk of a brain tumor: about one extra tumor in 1,266 scans (JAMA, November 2026).",
  "Stroke 2026: clot removal now reaches patients with large damage on CT, up to 24 hours.",
  "Andexanet has left the US market. For factor Xa blockers the answer is 4-factor concentrate.",
  "All four Kocher criteria do not mean 99% septic hip. Newer cohorts found 59 to 67%.",
];

export default function Home() {
  const p = useProgress();
  const ms = TOPICS.map((t) => ({ t, v: topicMastery(t.id, p) }));
  const overall = ms.reduce((a, m) => a + m.v, 0) / ms.length;
  const right = Object.entries(p.answers).filter(([, v]) => v).length;
  const next = ms.find((m) => m.v < 0.7)?.t ?? TOPICS[0];

  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden p-5 sm:p-7">
        <div className="absolute -right-12 -top-12 h-52 w-52 rounded-full bg-primary/10" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-bold tracking-tight">Emergency Master</h1>
            <p className="mt-2 max-w-xl text-muted-foreground">Emergency medicine for children and adults, from the door to the way home: triage a line of walk-ins, run a code, a DKA or a septic shock against the clock, read generated tracings, films, CTs and ultrasound, press the ankle that hurts, follow a baby with a fever day by day, and leave each page with a dose, a cutoff and a place to go. Then run a whole shift. Every fact links to its source.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={`/learn/${next.id}`} className="inline-flex items-center gap-1 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground">{overall > 0 ? 'Continue' : 'Start'}: {next.name} <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/shift" className="inline-flex items-center gap-1 rounded-xl border px-4 py-2 font-medium">Run one shift</Link>
              <Link to="/practice" className="inline-flex items-center gap-1 rounded-xl border px-4 py-2 font-medium">Quiz me</Link>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Ring value={overall} size={96} stroke={9} label={`Mastery ${Math.round(overall * 100)}%`} />
            <div className="text-sm text-muted-foreground"><div className="font-semibold text-foreground">Mastery</div>{right}/{QUESTIONS.length} questions<br />{Object.values(p.cases).filter(Boolean).length}/{CASES.length} cases</div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {ORDER.map((pid) => {
          const pl = PILLARS[pid];
          return (
            <Card key={pid} className="min-w-0 p-4">
              <div className="mb-3 sm:flex sm:items-baseline sm:justify-between sm:gap-4">
                <h2 className="shrink-0 font-semibold" style={{ color: `hsl(${pl.hue} 60% 42%)` }}>{pl.name}</h2>
                <span className="block text-xs text-muted-foreground sm:text-right">{pl.blurb}</span>
              </div>
              <div className="grid grid-cols-1 gap-1">
                {ms.filter((m) => m.t.pillar === pid).map(({ t, v }) => (
                  <Link key={t.id} to={`/learn/${t.id}`} className="flex min-w-0 items-center gap-3 rounded-xl p-1.5 hover:bg-muted">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `hsl(${t.hue} 70% 50% / .15)` }}><TopicIcon name={t.icon} className="h-5 w-5" style={{ color: `hsl(${t.hue} 65% 40%)` }} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{t.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{t.oneLiner}</span>
                    </span>
                    <Ring value={v} size={34} stroke={4} color={`hsl(${t.hue} 65% 45%)`} label={`${t.name} ${Math.round(v * 100)}%`} />
                  </Link>
                ))}
                {NOTES.filter((n) => n.pillar === pid).map((n) => (
                  <Link key={n.id} to={`/learn/${n.id}`} className="flex min-w-0 items-center gap-3 rounded-xl p-1.5 hover:bg-muted">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `hsl(${n.hue} 70% 50% / .15)` }}><TopicIcon name={n.icon} className="h-5 w-5" style={{ color: `hsl(${n.hue} 65% 40%)` }} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{n.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{n.blurb}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-4">
        <h2 className="mb-3 font-semibold">What changed lately</h2>
        <ul className="grid gap-2 text-sm md:grid-cols-2">{CHANGED.map((c) => <li key={c} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{c}</li>)}</ul>
        <Link to="/sources" className="mt-3 inline-flex items-center gap-1 text-sm text-primary">Sources and what was checked <ArrowRight className="h-3 w-3" /></Link>
      </Card>
    </div>
  );
}
