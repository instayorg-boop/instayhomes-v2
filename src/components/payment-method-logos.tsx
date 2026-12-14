// Marks for the payment method tiles. The mobile money marks are the networks' own logos
// (public/payment), cropped to circles. The card marks are drawn approximations.

const NETWORKS = [
  { src: "/payment/mtn.png", name: "MTN" },
  { src: "/payment/airtel.png", name: "Airtel" },
  { src: "/payment/zamtel.png", name: "Zamtel" },
];

/** MTN, Airtel and Zamtel as slightly overlapping circles. */
export function MobileMoneyLogos() {
  return (
    <span aria-hidden="true" className="flex h-7 items-center">
      {NETWORKS.map(({ src, name }, i) => (
        <img
          key={name}
          src={src}
          alt=""
          width={28}
          height={28}
          loading="lazy"
          decoding="async"
          className={`box-border size-7 shrink-0 rounded-full border-2 border-white bg-white object-cover shadow-[0_0_0_1px_var(--border,#e3e5ea)] ${i ? "-ml-1" : ""}`}
        />
      ))}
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
