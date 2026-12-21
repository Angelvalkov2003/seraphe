import Link from "next/link";
import { Fragment } from "react";

export interface Crumb {
  name: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Навигация">
      <ol className="flex flex-wrap items-center gap-x-2 text-[0.8125rem] text-ink-soft">
        {items.map((item, index) => (
          <Fragment key={`${item.name}-${index}`}>
            {index > 0 && (
              <li aria-hidden="true" className="text-gold-500">
                /
              </li>
            )}
            <li>
              {item.href ? (
                <Link href={item.href} className="inline-flex min-h-8 items-center transition-colors hover:text-plum-800">
                  {item.name}
                </Link>
              ) : (
                <span aria-current="page" className="text-ink">
                  {item.name}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
