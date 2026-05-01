import { cn, initials } from "@/lib/utils";
import { languageCountry, languageLabel } from "@/lib/languages";

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
  online?: boolean;
  languageCode?: string | null;
  className?: string;
}

const sizes = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
};

const initialsSizes = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
};

const flagSizes = {
  sm: "w-4 aspect-[4/3]",
  md: "w-5 aspect-[4/3]",
  lg: "w-6 aspect-[4/3]",
};

const onlineSizes = {
  sm: "h-2 w-2",
  md: "h-2.5 w-2.5",
  lg: "h-3 w-3",
};

export function Avatar({
  name,
  src,
  size = "md",
  online,
  languageCode,
  className,
}: AvatarProps) {
  const country = languageCountry(languageCode);

  return (
    <div className={cn("relative shrink-0", sizes[size], className)}>
      <div
        className={cn(
          "flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-brand-500 to-brand-700 font-display text-white",
        )}
      >
        {src ? (
          <img
            src={src}
            alt={name}
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          <span className={cn("font-semibold", initialsSizes[size])}>
            {initials(name || "?")}
          </span>
        )}
      </div>

      {country && (
        <span
          className={cn(
            `fi fi-${country}`,
            "absolute left-1/2 -bottom-1 -translate-x-1/2 overflow-hidden rounded-[3px]",
            flagSizes[size],
          )}
          title={languageLabel(languageCode)}
          aria-label={languageLabel(languageCode)}
        />
      )}

      {online !== undefined && (
        <span
          className={cn(
            "absolute right-0 top-0 block rounded-full ring-2 ring-neutral-950",
            onlineSizes[size],
            online ? "bg-emerald-500" : "bg-neutral-600",
          )}
        />
      )}
    </div>
  );
}
