// Class names shared by the redesigned public pages: pill buttons, 36px inputs, filter chips.

const buttonBase =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[scale,background-color,color,border-color,opacity] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";

export const button = {
  primary: `${buttonBase} h-9 bg-primary px-3.5 text-sm text-primary-foreground hover:bg-primary-strong`,
  outline: `${buttonBase} h-9 border bg-card px-3.5 text-sm hover:border-primary hover:text-primary`,
  ghost: `${buttonBase} h-9 px-3.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground`,
  icon: `${buttonBase} size-9 border bg-card hover:border-primary hover:text-primary`,
};

export const input =
  "h-9 w-full rounded-lg border bg-card px-3 text-base outline-none transition-[border-color,box-shadow] duration-150 ease-out placeholder:text-muted-foreground/70 hover:border-foreground/25 focus:border-primary focus:ring-2 focus:ring-primary/25 md:text-sm";

export const filterChip = (on: boolean) =>
  `${buttonBase} min-h-8 border px-3 text-[13px] ${
    on ? "border-foreground bg-foreground text-background" : "bg-card hover:border-foreground/25"
  }`;

export const link = "font-medium text-primary underline-offset-4 hover:underline";
