import type {Metadata} from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import './globals.css'; // Global styles

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-display',
});

export const metadata: Metadata = {
  title: 'IB Tech E-Health Platform',
  description: 'Ethiopian Enterprise Digital Health Ecosystem - Connecting Patients, Hospitals, Doctors and Administrators.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable} dark`}>
      <body className="font-sans antialiased bg-[#020617] text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-100 min-h-screen" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
