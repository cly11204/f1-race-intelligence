import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DriverProfile } from '@/components/driver/DriverProfile';
import { SiteFooter } from '@/components/home/HomeSections';
import { data, getDriver } from '@/data';

export function generateStaticParams() {
  return data.drivers.map((d) => ({ id: d.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const d = getDriver((await params).id);
  return { title: d ? `${d.firstName} ${d.lastName} — APEX` : 'Driver — APEX' };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getDriver(id)) notFound();
  return (
    <>
      <DriverProfile id={id} />
      <SiteFooter />
    </>
  );
}
