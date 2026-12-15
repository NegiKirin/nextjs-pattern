import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="text-center mx-auto">
      <h2>404 Not Found</h2>
      <Link href="/" className={buttonVariants()}>
        Return Home
      </Link>
    </div>
  );
}
