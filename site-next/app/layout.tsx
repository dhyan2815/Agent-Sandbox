import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Geist_Mono } from 'next/font/google';
import './globals.css';
import TabIcon from '@/components/TabIcon';

const sans = Bricolage_Grotesque({ subsets: ['latin'], variable: '--sans' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--mono', preload: false });

export const metadata: Metadata = {
  title: 'Agent Sandbox by Dhyan',
  description: 'Skills, research, visuals, design systems and workflows, all in one sandbox.',
  robots: { index: false, follow: false },
  icons: { icon: '/icon.svg' },
};
export const viewport: Viewport = { themeColor: '#131416' };

const theme = `document.documentElement.classList.toggle('dark',(localStorage.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':''))=='dark')`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: theme }} />
        {children}
        <TabIcon />
      </body>
    </html>
  );
}
