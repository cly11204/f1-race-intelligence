import type { Metadata } from 'next';
import { Championship } from '@/components/championship/Championship';
import { SiteFooter } from '@/components/home/HomeSections';

export const metadata: Metadata = { title: 'Championship — APEX' };

export default function Page() {
  return (
    <>
      <Championship />
      <SiteFooter />
    </>
  );
}
