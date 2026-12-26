import { site, telHref } from "@/lib/site";
import { PhoneIcon, cn } from "./ui";

/** The sales numbers as solid, tappable chips. Renders nothing until a number is set in site settings. */
export function PhoneNumbers({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  if (!site.contact.phones.length) return null;
  return (
    <ul aria-label="Call Bilva Resorts" className={cn("flex flex-wrap gap-3", className)}>
      {site.contact.phones.map((phone) => (
        <li key={phone}>
          <a
            href={telHref(phone)}
            className={cn(
              "inline-flex h-12 items-center gap-2.5 whitespace-nowrap rounded-[4px] px-4 text-base font-bold transition-colors duration-200",
              onDark ? "bg-paper text-ink hover:bg-white" : "bg-ink text-paper hover:bg-graphite",
            )}
          >
            <PhoneIcon />
            {phone}
          </a>
        </li>
      ))}
    </ul>
  );
}
