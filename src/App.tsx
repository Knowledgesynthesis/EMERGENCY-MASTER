import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Shell } from '@/components/layout/Shell';
import Home from '@/pages/Home';
import { NOTES } from '@/content/notes';

const Learn = lazy(() => import('@/pages/Learn'));
const LearnTopic = lazy(() => import('@/pages/LearnTopic'));
const Cases = lazy(() => import('@/pages/Cases'));
const CasePage = lazy(() => import('@/pages/CasePage'));
const Practice = lazy(() => import('@/pages/Practice'));
const Flashcards = lazy(() => import('@/pages/Flashcards'));
const Formulas = lazy(() => import('@/pages/Formulas'));
const Sources = lazy(() => import('@/pages/Sources'));
const Shift = lazy(() => import('@/pages/Shift'));
const NotePage = lazy(() => import('@/pages/NotePage'));
const NotFound = lazy(() => import('@/pages/NotFound'));

const OLD: [string, string][] = [
  ['/acs', '/learn/acute-coronary'], ['/stroke', '/learn/stroke'], ['/sepsis', '/learn/sepsis'], ['/dka-hhs', '/learn/dka-hhs'], ['/pe', '/learn/chest-pain'], ['/pneumonia', '/learn/pneumonia'],
  ['/acute-abdomen', '/learn/belly-pain'], ['/ectopic', '/learn/early-pregnancy'], ['/preeclampsia', '/learn/late-pregnancy'], ['/assessment', '/practice'], ['/glossary', '/flashcards'], ['/settings', '/sources'],
];

export default function App() {
  return (
    <BrowserRouter>
      <Shell>
        <Suspense fallback={<div className="py-20 text-center text-muted-foreground">Loading…</div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/learn" element={<Learn />} />
            {NOTES.map((n) => <Route key={n.id} path={`/learn/${n.id}`} element={<NotePage id={n.id} />} />)}
            <Route path="/learn/:id" element={<LearnTopic />} />
            <Route path="/shift" element={<Shift />} />
            <Route path="/cases" element={<Cases />} />
            <Route path="/cases/:id" element={<CasePage />} />
            <Route path="/practice" element={<Practice />} />
            <Route path="/flashcards" element={<Flashcards />} />
            <Route path="/formulas" element={<Formulas />} />
            <Route path="/sources" element={<Sources />} />
            {/* links from the first version of the app */}
            {OLD.flatMap(([from, to]) => [
              <Route key={from} path={from} element={<Navigate to={to} replace />} />,
              <Route key={from + '/*'} path={from + '/*'} element={<Navigate to={to} replace />} />,
            ])}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Shell>
    </BrowserRouter>
  );
}
