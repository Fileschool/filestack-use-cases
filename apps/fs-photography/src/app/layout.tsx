import type { Metadata, Viewport } from 'next';
import { Fraunces, Inter } from 'next/font/google';
import './globals.css';
import { rootMetadata, viewport as buildViewport } from '@repo/seo';
import { GoogleAnalytics } from '@repo/seo/components';
import { SITE } from '@/lib/seo';

const fraunces = Fraunces({ variable: '--font-fraunces', subsets: ['latin'], weight: ['500', '600', '700'] });
const inter = Inter({ variable: '--font-inter', subsets: ['latin'], weight: ['400', '500', '600', '700'] });

export const metadata: Metadata = rootMetadata(SITE);
export const viewport: Viewport = buildViewport(SITE);

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <GoogleAnalytics site={SITE} />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
