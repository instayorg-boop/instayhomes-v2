import type { useNavigate } from "@tanstack/react-router";

export const HOW_IT_WORKS_ID = "how-it-works";

/**
 * "How it works" links: glide to the section when it is on this page,
 * otherwise go to the home page and glide to it there.
 */
export function goToHowItWorks(navigate: ReturnType<typeof useNavigate>) {
  const section = document.getElementById(HOW_IT_WORKS_ID);
  if (section) {
    section.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  void navigate({
    to: "/",
    hash: HOW_IT_WORKS_ID,
    hashScrollIntoView: { behavior: "smooth", block: "start" },
  });
}
