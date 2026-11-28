import type { Metadata } from 'next';
import { Constructors } from '@/components/constructor/Constructors';
import { SiteFooter } from '@/components/home/HomeSections';

export const metadata: Metadata = { title: 'Constructors — APEX' };

export default function Page() {
  return (
    <>
      <Constructors />
      <SiteFooter />
    </>
  );
}
