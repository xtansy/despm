import { type ReactNode, useLayoutEffect, useRef } from 'react';

interface ViewStageProps {
  active: string;
  views: { id: string; node: ReactNode }[];
}

export const ViewStage = ({ active, views }: ViewStageProps) => {
  const root = useRef<HTMLElement>(null);
  const prev = useRef<null | string>(null);

  useLayoutEffect(() => {
    const stage = root.current;
    if (!stage || prev.current === active) return;
    const find = (id: null | string) =>
      id ? stage.querySelector<HTMLElement>(`[data-view="${id}"]`) : null;
    const incoming = find(active);
    const outgoing = find(prev.current);
    if (!incoming) return;
    if (prev.current === null) {
      incoming.classList.add('active');
    } else {
      const ids = views.map((view) => view.id);
      const dir = ids.indexOf(active) > ids.indexOf(prev.current) ? 1 : -1;
      outgoing?.style.setProperty('--out', String(-dir));
      outgoing?.classList.remove('active');
      incoming.classList.add('reset');
      incoming.style.setProperty('--out', String(dir));
      void incoming.offsetWidth;
      incoming.classList.remove('reset');
      incoming.classList.add('active');
      incoming.querySelectorAll('.scroll').forEach((el) => {
        el.scrollTop = 0;
      });
    }
    prev.current = active;
  }, [active, views]);

  return (
    <main className="stage" ref={root}>
      {views.map((view) => (
        <section className="view" data-view={view.id} key={view.id}>
          {view.node}
        </section>
      ))}
    </main>
  );
};
