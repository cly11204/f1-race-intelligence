import type { Metadata } from 'next';
import { Barlow_Condensed, Space_Grotesk, IBM_Plex_Mono } from 'next/font/google';
import { ModelProvider } from '@/data/ModelProvider';
import { SiteNav } from '@/components/nav/SiteNav';
import { DemoRibbon } from '@/components/ui/DemoRibbon';
import './globals.css';

const barlow = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800', '900'],
  style: ['normal', 'italic'],
  variable: '--font-barlow',
});
const grotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-grotesk' });
const plex = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-plex' });

export const metadata: Metadata = {
  title: 'APEX — Intelligence at the limit',
  description: 'Machine-learning Formula 1 forecasting: race predictions, championship projections and driver intelligence.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${barlow.variable} ${grotesk.variable} ${plex.variable}`}>
      <body className="min-h-screen overflow-x-hidden">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-red focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <ModelProvider>
          <SiteNav />
          <main id="main">{children}</main>
          <DemoRibbon />
        </ModelProvider>
      </body>
    </html>
  );
}
