import type { Metadata } from 'next';
import { SiteFooter } from '@/components/home/HomeSections';
import { Methodology } from '@/components/methodology/Methodology';
import { ModelLab } from '@/components/model-lab/ModelLab';

export const metadata: Metadata = { title: 'Methodology — APEX' };

export default function Page() {
  return (
    <>
      <Methodology />
      <ModelLab embedded />
      <SiteFooter />
    </>
  );
}
