'use client';
import { useState } from 'react';
import { IS_DEMO } from '@/data';

/** Persistent, honest disclosure that the prototype runs on fictional data. */
export function DemoRibbon() {
  const [open, setOpen] = useState(false);
  if (!IS_DEMO) return <div className="fixed bottom-4 left-4 z-40 bg-carbon/90 border border-amber/40 px-3 py-2 text-xs text-amber">Experimental forecast · Provisional lineup & calendar</div>;
  return (
    <div className="fixed bottom-4 left-4 z-40 max-w-[calc(100vw-2rem)]">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-2 border border-amber/40 bg-carbon/90 px-3 py-2 font-mono text-[0.62rem] uppercase tracking-[0.16em] text-amber backdrop-blur hover:border-amber"
      >
        <span className="h-1.5 w-1.5 animate-[blink_1.6s_steps(2)_infinite] bg-amber" />
        Prototype · demo data
      </button>
      {open && (
        <div className="mt-2 w-80 max-w-full border border-line bg-graphite p-4 text-xs leading-relaxed text-steel">
          <p className="mb-2 text-ivory">This is a design prototype.</p>
          Teams, drivers and every number shown are <b className="text-amber">fictional</b> and generated for layout
          review. Circuit outlines are real (open-source, MIT). Swap in the APEX model outputs via{' '}
          <code className="text-ivory">src/data/index.ts</code>.
        </div>
      )}
    </div>
  );
}
