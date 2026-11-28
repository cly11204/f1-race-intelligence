import type { Metadata } from 'next';
import { DriverGallery } from '@/components/driver/DriverGallery';
import { SiteFooter } from '@/components/home/HomeSections';

export const metadata: Metadata = { title: 'Drivers — APEX' };

export default function Page() {
  return (
    <>
      <DriverGallery />
      <SiteFooter />
    </>
  );
}
