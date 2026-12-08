import { button } from "@/components/calm-ui";
import { AlertCircle } from "@/components/icons";

/** Homes didn't load (server or connection). */
export function LoadError({ what = "homes" }: { what?: string }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-10 text-center">
      <AlertCircle className="size-5 text-destructive" aria-hidden />
      <h2 className="type-title mt-3">Could not load {what}</h2>
      <p className="mt-1 max-w-sm text-muted-foreground">
        Check your connection and try again. Nothing you saved is lost.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className={`${button.outline} mt-4`}
      >
        Try again
      </button>
    </div>
  );
}
