import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import '@/styles/global.css';
import { ReactNode } from 'react';
import { cn } from 'cn';
import { getBaseUrl } from '@/utils/helpers';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  metadataBase: new URL(getBaseUrl()),
  title: {
    default: 'Next.js Starter Template',
    template: '%s | Next.js Starter Template',
  },
  description:
    'A static Next.js frontend starter with TypeScript, Tailwind CSS, and shadcn/ui.',
  openGraph: {
    title: 'Next.js Starter Template',
    description:
      'A static Next.js frontend starter with TypeScript, Tailwind CSS, and shadcn/ui.',
    type: 'website',
    locale: 'en_US',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className={cn('font-sans', geist.variable)}>
      <body className="min-h-screen min-w-[320px] antialiased">{children}</body>
    </html>
  );
}
