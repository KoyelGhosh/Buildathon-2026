import Image from "next/image";

export function BrandLogo({
  size = 40,
  className = ""
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src="/logo/carethread-logo-v2.svg"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={`brand-logo ${className}`.trim()}
      loading="eager"
      unoptimized
    />
  );
}
