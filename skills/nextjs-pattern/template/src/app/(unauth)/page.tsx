import { buttonVariants } from '@/components/ui/button';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Index page',
  description: 'Description of the index page',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    // ... add more open graph meta tags
  },
};

export default function IndexPage() {
  return (
    <div className="text-center">
      <h1>Index Page</h1>
      <p className="my-3 text-muted-foreground">
        A frontend starter built with Next.js and shadcn/ui.
      </p>
      <Link href="/products" className={buttonVariants()}>
        Browse products
      </Link>
    </div>
  );
}
