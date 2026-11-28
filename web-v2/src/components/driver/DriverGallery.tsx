'use client';
import { useData, useModel, MODEL_OPTIONS } from '@/data/ModelProvider';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { ApexButton, PageHeader, Tag } from '@/components/ui/primitives';

import { DriverCard } from './DriverCard';

type Sort = 'rank' | 'number' | 'name';

export function DriverGallery() {
  const { data, driverStandings, IS_DEMO } = useData();
  const reduce = useReducedMotion();
  const [team, setTeam] = useState<string | 'all'>('all');
  const [sort, setSort] = useState<Sort>('rank');
  const list = useMemo(() => {
    const l = driverStandings.filter((s) => team === 'all' || s.team.id === team);
    return [...l].sort((a, b) =>
      sort === 'rank' ? a.rank - b.rank : sort === 'number' ? a.driver.number - b.driver.number : a.driver.lastName.localeCompare(b.driver.lastName),
    );
  }, [team, sort, driverStandings]);

  return (
    <>
      <PageHeader eyebrow={`Season ${data.season} / Driver intelligence`} title="The grid.">
        {IS_DEMO && <Tag kind="demo">Fictional drivers</Tag>}
        <ApexButton href="/drivers/compare" variant="ghost">Compare drivers</ApexButton>
      </PageHeader>

      <div className="sticky top-14 z-30 border-b border-line bg-carbon/90 backdrop-blur">
        <div className="no-scrollbar mx-auto flex max-w-[1440px] items-center gap-2 overflow-x-auto px-5 py-3 md:px-10">
          <button onClick={() => setTeam('all')} aria-pressed={team === 'all'} className={`shrink-0 border px-3 py-1.5 font-mono text-[0.68rem] uppercase tracking-[0.14em] ${team === 'all' ? 'border-red text-white' : 'border-line text-steel hover:text-ivory'}`}>
            All teams
          </button>
          {data.constructors.map((c) => (
            <button
              key={c.id}
              onClick={() => setTeam(c.id)}
              aria-pressed={team === c.id}
              className={`flex shrink-0 items-center gap-2 border px-3 py-1.5 font-mono text-[0.68rem] uppercase tracking-[0.14em] ${team === c.id ? 'border-white/50 text-white' : 'border-line text-steel hover:text-ivory'}`}
            >
              <span className="h-2.5 w-2.5" style={{ background: c.color }} />
              {c.shortName}
            </button>
          ))}
          <span className="ml-auto shrink-0 pl-4" />
          <label className="flex shrink-0 items-center gap-2">
            <span className="label">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="border border-line bg-graphite px-2 py-1.5 font-mono text-xs text-white">
              <option value="rank">Projected rank</option>
              <option value="number">Car number</option>
              <option value="name">Surname</option>
            </select>
          </label>
        </div>
      </div>

      <section className="mx-auto max-w-[1440px] px-5 py-12 md:px-10 md:py-16">
        <LayoutGroup>
          <motion.ul layout={!reduce} className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {list.map((s) => (
                <motion.li
                  key={s.driver.id}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                >
                  <DriverCard s={s} href={`/drivers/${s.driver.id}`} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        </LayoutGroup>
        <p className="mt-10 text-xs text-steel">
          Portraits are stylised placeholders pending licensed photography. Hover a card for projected wins and podiums.
        </p>
      </section>
    </>
  );
}
