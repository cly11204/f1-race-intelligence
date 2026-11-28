'use client';
import { useData, useModel, MODEL_OPTIONS } from '@/data/ModelProvider';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Wordmark } from '@/components/ui/primitives';


export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/race-control', label: 'Race Control' },
  { href: '/championship', label: 'Championship' },
  { href: '/drivers', label: 'Drivers' },
  { href: '/constructors', label: 'Constructors' },
  { href: '/methodology', label: 'Methodology' },
];

export function SiteNav() {
  const { data, IS_DEMO } = useData();
  const { model, setModel } = useModel();
  const path = usePathname();
  const isHome = path === '/';
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [path]);

  // The home intro hides the nav until it finishes
  useEffect(() => {
    const h = (e: Event) => setHidden((e as CustomEvent<boolean>).detail);
    window.addEventListener('apex:intro', h);
    return () => window.removeEventListener('apex:intro', h);
  }, []);
  useEffect(() => setOpen(false), [path]);

  const solid = !isHome || scrolled;
  const isActive = (href: string) => (href === '/' ? path === '/' : path.startsWith(href));

  return (
    <motion.header
      initial={false}
      animate={{ y: hidden ? -90 : 0, opacity: hidden ? 0 : 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-x-0 top-0 z-50 transition-[background,border-color,backdrop-filter] duration-500 ${
        solid ? 'border-b border-line bg-carbon/85 backdrop-blur-md' : 'border-b border-transparent bg-transparent'
      }`}
    >
      <nav
        aria-label="Primary"
        className={`mx-auto flex max-w-[1440px] items-center justify-between px-5 transition-[height] duration-500 md:px-10 ${solid ? 'h-14' : 'h-20'}`}
      >
        <Link href="/" aria-label="APEX home" className="text-white">
          <Wordmark />
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={isActive(n.href) ? 'page' : undefined}
                className={`relative block px-3.5 py-2 font-mono text-[0.68rem] uppercase tracking-[0.16em] transition-colors duration-200 ${
                  isActive(n.href) ? 'text-white' : 'text-steel hover:text-ivory'
                }`}
              >
                {n.label}
                {isActive(n.href) && (
                  <motion.span layoutId="nav-active" className="absolute inset-x-3.5 -bottom-[1px] h-[2px] bg-red" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />
                )}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <label className="flex flex-col gap-1"><span className="font-mono text-[0.6rem] tracking-widest text-steel uppercase">Prediction model</span>
            <select aria-label="Active prediction model" value={model} onChange={e=>setModel(e.target.value as typeof model)} className="max-w-40 border border-red/50 bg-graphite px-2 py-1.5 text-[0.67rem] text-white sm:max-w-60">
              {MODEL_OPTIONS.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </label>
          <label className="hidden items-center gap-2 md:flex">
            <span className="label">Season</span>
            <select
              aria-label="Season"
              defaultValue={data.season}
              className="cursor-pointer appearance-none border border-line bg-graphite px-3 py-1.5 font-mono text-xs text-white hover:border-steel"
            >
              <option value={data.season}>
                {data.season}
                {IS_DEMO ? ' · DEMO' : ''}
              </option>
            </select>
          </label>
          <button
            className="flex h-10 w-10 items-center justify-center lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="relative block h-3 w-6">
              <span className={`absolute left-0 top-0 h-[2px] w-6 bg-white transition-transform ${open ? 'translate-y-[5px] rotate-45' : ''}`} />
              <span className={`absolute bottom-0 left-0 h-[2px] bg-white transition-all ${open ? 'w-6 -translate-y-[5px] -rotate-45' : 'w-4'}`} />
            </span>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 top-0 -z-10 h-[100dvh] bg-carbon pt-24 tech-grid lg:hidden"
          >
            <ul className="px-5">
              {NAV.map((n, i) => (
                <motion.li key={n.href} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
                  <Link
                    href={n.href}
                    className={`flex items-baseline gap-4 border-b border-line py-4 display text-5xl ${isActive(n.href) ? 'text-red' : 'text-white'}`}
                  >
                    <span className="label w-6 not-italic">0{i + 1}</span>
                    {n.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
            <p className="label mt-8 px-5">Season {data.season}{IS_DEMO ? ' · demonstration data' : ''}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
