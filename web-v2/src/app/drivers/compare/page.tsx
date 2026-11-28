import type { Metadata } from 'next';
import { DriverCompare } from '@/components/driver/DriverCompare';
import { SiteFooter } from '@/components/home/HomeSections';

export const metadata: Metadata = { title: 'Compare drivers — APEX' };

export default async function Page({ searchParams }: { searchParams: Promise<{ a?: string; b?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <DriverCompare initialA={sp.a} initialB={sp.b} />
      <SiteFooter />
    </>
  );
}
