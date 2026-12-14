// Mobile money marks for "Pay with" rows: the networks' own logos (public/payment).

function NetworkLogo({
  src,
  label,
  className = "",
}: {
  src: string;
  label: string;
  className?: string;
}) {
  return (
    <img
      src={src}
      alt={label}
      width={24}
      height={24}
      loading="lazy"
      decoding="async"
      className={`inline-block shrink-0 rounded-md object-cover ${className}`}
    />
  );
}

export function MtnLogo({ className = "" }: { className?: string }) {
  return <NetworkLogo src="/payment/mtn.png" label="MTN MoMo" className={className} />;
}

export function AirtelLogo({ className = "" }: { className?: string }) {
  return <NetworkLogo src="/payment/airtel.png" label="Airtel Money" className={className} />;
}

export function ZamtelLogo({ className = "" }: { className?: string }) {
  return <NetworkLogo src="/payment/zamtel.png" label="Zamtel Kwacha" className={className} />;
}
