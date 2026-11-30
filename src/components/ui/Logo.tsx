import Image from "next/image";
import Link from "next/link";

// The company logo (navy BLUMARK, orange INDUSTRIES). `light` uses the version with a white
// wordmark for dark backgrounds such as the footer.
export default function Logo({ light = false, className = "" }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" aria-label="Blumark Industries home" className={`inline-flex items-center ${className}`}>
      <Image
        src={light ? "/images/site/blumark-logo-light.webp" : "/images/site/blumark-logo.webp"}
        alt="Blumark Industries"
        width={1200}
        height={257}
        preload={!light}
        className="h-9 w-auto sm:h-10"
      />
    </Link>
  );
}
