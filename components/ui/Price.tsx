import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";

export function Price({
  amount,
  compareAt,
  className,
}: {
  amount: number;
  compareAt?: number | null;
  className?: string;
}) {
  const onSale = compareAt != null && compareAt > amount;
  return (
    <span className={cn("inline-flex items-baseline gap-2 tabular-nums", className)}>
      {onSale && (
        <s className="text-[0.9em] text-ink-soft">
          <span className="sr-only">Стара цена: </span>
          {formatPrice(compareAt)}
        </s>
      )}
      <span>
        {onSale && <span className="sr-only">Нова цена: </span>}
        {formatPrice(amount)}
      </span>
    </span>
  );
}
