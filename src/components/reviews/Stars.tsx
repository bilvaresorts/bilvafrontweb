import { cn } from "../ui";

export const STAR_PATH = "M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45 6.2 20.5l1.1-6.45-4.7-4.6 6.5-.95z";

function Row({ className }: { className: string }) {
  return (
    <span className={cn("flex", className)}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} aria-hidden viewBox="0 0 24 24" fill="currentColor" className="h-[1em] w-[1em] shrink-0">
          <path d={STAR_PATH} />
        </svg>
      ))}
    </span>
  );
}

/** Five stars, filled to the rating. 4.6 fills four stars and part of the fifth. */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className={cn("relative inline-flex", className)}>
      <Row className="text-rule" />
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(rating / 5) * 100}%` }}>
        <Row className="text-gold" />
      </span>
    </span>
  );
}
