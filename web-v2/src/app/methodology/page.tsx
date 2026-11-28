import type { Metadata } from 'next';
import { SiteFooter } from '@/components/home/HomeSections';
import { Methodology } from '@/components/methodology/Methodology';

export const metadata: Metadata = { title: 'Methodology — APEX' };

export default function Page() {
  return (
    <>
      <Methodology />
      <SiteFooter />
    </>
  );
}
