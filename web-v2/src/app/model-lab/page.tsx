import type { Metadata } from 'next';
import { ModelLab } from '@/components/model-lab/ModelLab';
export const metadata: Metadata = { title: 'Model Lab — APEX', description: 'Explore experimental 2027 F1 forecasts and compare development-period models.' };
export default function Page() { return <ModelLab />; }
