import Image, { getImageProps } from "next/image";

/**
 * A photograph that fills a hero. With a `mobile` crop, upright screens get that
 * one and wide screens get `src`, and each device downloads only its own.
 */
export function HeroPhoto({
  src,
  mobile,
  alt,
  className,
  hidden = false,
  first = false,
  sizes = "100vw",
  mobileSizes = "max(100vw, 62vh)",
}: {
  src: string;
  mobile?: string;
  alt: string;
  className?: string;
  /** Decorative: left out of the accessibility tree. */
  hidden?: boolean;
  /** The first thing on the page, so it loads at once. */
  first?: boolean;
  sizes?: string;
  /** Upright heroes are taller than the crop, so the picture is drawn wider than the screen. */
  mobileSizes?: string;
}) {
  const shared = { fill: true, quality: 90, className, "aria-hidden": hidden || undefined } as const;

  if (!mobile) return <Image {...shared} alt={alt} src={src} sizes={sizes} preload={first} />;

  const load = first ? ({ loading: "eager", fetchPriority: "high" } as const) : {};
  const wide = getImageProps({ ...shared, ...load, alt, src, sizes }).props;
  const upright = getImageProps({ ...shared, ...load, alt, src: mobile, sizes: mobileSizes }).props;

  return (
    <picture>
      <source media="(min-aspect-ratio: 4/5)" srcSet={wide.srcSet} sizes={wide.sizes} />
      <img {...upright} alt={alt} />
    </picture>
  );
}
