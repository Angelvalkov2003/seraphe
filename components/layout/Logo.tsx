import Image from "next/image";
import Link from "next/link";
import wordmark from "@/public/brand/logo-wordmark.png";
import { cn } from "@/lib/cn";

/**
 * The transparent wordmark. Its pale "aphé" needs a dark ground, so it is only placed
 * on plum (navbar, footer); see TASK.md §4.1.
 */
export function Logo({ className, priority = false }: { className?: string; priority?: boolean }) {
  return (
    <Link href="/" aria-label="Seraphè, към началната страница" className={cn("block", className)}>
      <Image
        src={wordmark}
        alt="Seraphè Jewelry"
        priority={priority}
        sizes="(min-width: 1024px) 200px, 150px"
        className="h-auto w-full"
      />
    </Link>
  );
}
