// Simple marks for the payment method tiles. These are drawn approximations, not the
// networks' official artwork: swap the bodies for official SVG files once we have them.

const ring =
  "box-border flex size-7 items-center justify-center rounded-full border-2 border-white font-bold shadow-[0_0_0_1px_var(--border,#e3e5ea)]";

/** MTN, Airtel and Zamtel as overlapping circles. */
export function MobileMoneyLogos() {
  return (
    <span aria-hidden="true" className="flex h-7 items-center">
      <span className={`${ring} bg-[#ffcb05] text-[8px] text-[#1b1b1b]`}>MTN</span>
      <span className={`${ring} -ml-[7px] bg-[#e4002b] text-[7px] text-white`}>airtel</span>
      <span className={`${ring} -ml-[7px] bg-[#00a651] text-[6px] text-white`}>zamtel</span>
    </span>
  );
}

/** Visa wordmark beside the two Mastercard circles. */
export function CardLogos() {
  return (
    <span aria-hidden="true" className="flex h-7 items-center gap-2">
      <span className="text-[15px] font-bold italic tracking-tight text-[#1a1f71]">VISA</span>
      <svg width="34" height="22" viewBox="0 0 34 22">
        <circle cx="12" cy="11" r="10" fill="#eb001b" />
        <circle cx="22" cy="11" r="10" fill="#f79e1b" />
        <path d="M17 3.2a10 10 0 0 1 0 15.6 10 10 0 0 1 0-15.6z" fill="#ff5f00" />
      </svg>
    </span>
  );
}
