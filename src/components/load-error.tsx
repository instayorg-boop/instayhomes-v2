import { RotateCw, WifiOff } from "lucide-react";

const press =
  "transition-[scale,background-color,color,border-color] duration-150 ease-out active:scale-[0.97]";

/** Homes didn't load (server or connection). */
export function LoadError({ what = "homes" }: { what?: string }) {
  return (
    <div
      role="alert"
      className="mt-8 flex flex-col items-center rounded-2xl bg-muted px-6 py-12 text-center"
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-background">
        <WifiOff className="size-6 text-muted-foreground" />
      </span>
      <h2 className="mt-5 text-lg font-medium tracking-[-0.03em]">We couldn't load {what}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Check your connection and try again. Nothing you saved is lost.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className={`mt-5 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background ${press}`}
      >
        <RotateCw className="size-4" /> Try again
      </button>
    </div>
  );
}
