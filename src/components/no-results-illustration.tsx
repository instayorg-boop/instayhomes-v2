import emptySearch from "@/assets/empty-search.webp";

// Empty-state illustration: IconScout "nothing found" (item 2815869). It is a premium item and
// this is its preview file, so license it before launch. The crop trims the blank space around it.
export function NoResultsIllustration({ className = "" }: { className?: string }) {
  return <img src={emptySearch} alt="" className={`aspect-2/1 object-cover ${className}`} />;
}
