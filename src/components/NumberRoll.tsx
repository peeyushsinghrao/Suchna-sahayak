import NumberFlow from "@number-flow/react";

/** Rolling digits for totals. Indian grouping; respects reduced motion. */
export function NumberRoll({ value, kind = "rupees", className }: { value: number; kind?: "rupees" | "percent" | "plain"; className?: string }) {
  return (
    <NumberFlow
      className={className}
      value={value}
      locales="en-IN"
      prefix={kind === "rupees" ? "₹" : undefined}
      suffix={kind === "percent" ? "%" : undefined}
      format={{ maximumFractionDigits: 2 }}
      transformTiming={{ duration: 420, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }}
      spinTiming={{ duration: 420, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }}
      respectMotionPreference
    />
  );
}
