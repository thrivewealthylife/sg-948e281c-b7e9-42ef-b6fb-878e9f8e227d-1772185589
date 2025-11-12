
    import React from "react";
    import { useCurrency } from "@/contexts/CurrencyContext";

    interface PriceProps {
      amountUSD: number;
      className?: string;
      childrenBefore?: React.ReactNode;
      childrenAfter?: React.ReactNode;
    }

    export function Price({ amountUSD, className, childrenBefore, childrenAfter }: PriceProps) {
      const { format, loading } = useCurrency();
      const display = loading ? null : format(amountUSD);

      return (
        <span className={className}>
          {childrenBefore}
          {display ?? "$" + amountUSD.toFixed(2)}
          {childrenAfter}
        </span>
      );
    }
  