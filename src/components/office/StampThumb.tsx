"use client";

import { useState } from "react";
import { MailIcon } from "@/components/ui/icons";
import { stampImageUrl } from "@/lib/stamp-image";
import type { OfficeStatus } from "@/types";

interface StampThumbProps {
  /** The post office's `stampImagePath`. */
  path: string | null;
  status: OfficeStatus;
  /**
   * Tailwind size classes for the container, e.g. "size-[52px]".
   * Defaults to a fixed square for use in list cards.
   */
  className?: string;
  /**
   * When true the container shrinks to the image's natural dimensions
   * instead of being a fixed square. Use this in contexts where each stamp
   * should show at its own aspect ratio (e.g. the OfficeDetail hero).
   */
  natural?: boolean;
  /**
   * A fixed tile (size comes from className) that shows the whole image,
   * never cropped, whatever its shape. Tap to see it larger.
   */
  fixed?: boolean;
  /**
   * Describes the stamp for search engines and screen readers. Omit it (the
   * default) where the stamp is decoration beside the office name, as in the
   * app's lists and cards.
   */
  alt?: string;
}

/**
 * The post office's official PPC stamp image. Always shown in full colour —
 * the green verified badge on the card is the visited indicator instead.
 * Falls back to a mail icon placeholder when there is no stamp yet or the
 * image fails to load.
 */
export function StampThumb({
  path,
  className = "size-[52px]",
  natural = false,
  fixed = false,
  alt = "",
}: StampThumbProps) {
  const [failed, setFailed] = useState(false);
  const [enlarged, setEnlarged] = useState(false);
  const url = failed ? null : stampImageUrl(path);

  if (fixed) {
    const tile = (
      <span
        aria-hidden={alt || url ? undefined : true}
        className={`relative grid place-items-center overflow-hidden bg-sand text-muted ${className}`}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={alt}
            loading="lazy"
            onError={() => setFailed(true)}
            className="size-full object-contain p-2"
          />
        ) : (
          <MailIcon className="size-1/3" />
        )}
      </span>
    );
    if (!url) return tile;
    return (
      <>
        <button
          type="button"
          onClick={() => setEnlarged(true)}
          aria-label="View postmark larger"
          className="relative shrink-0 rounded-2xl [touch-action:manipulation] active:scale-[0.98] transition-transform"
        >
          {tile}
          <span
            aria-hidden
            className="absolute bottom-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-white/90 text-ink"
          >
            <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
            </svg>
          </span>
        </button>
        {enlarged ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Postmark"
            onClick={() => setEnlarged(false)}
            className="fixed inset-0 z-[2000] grid place-items-center bg-ink/60 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={alt || "Postmark"}
              className="max-h-full max-w-full rounded-2xl bg-sand object-contain p-3"
            />
          </div>
        ) : null}
      </>
    );
  }

  if (natural) {
    // Natural-size mode: let the image drive the dimensions.
    // The container only provides the rounded corners, background and border styling.
    return (
      <span
        aria-hidden={alt ? undefined : true}
        className={`block shrink-0 overflow-hidden rounded-xl bg-sand text-muted ${className}`}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={alt}
            loading="lazy"
            onError={() => setFailed(true)}
            className="block max-h-[180px] max-w-[160px] p-1"
          />
        ) : (
          <span className="flex size-[52px] items-center justify-center">
            <MailIcon className="size-1/2" />
          </span>
        )}
      </span>
    );
  }

  return (
    <span
      aria-hidden={alt ? undefined : true}
      className={`grid shrink-0 place-items-center overflow-hidden rounded-xl bg-sand text-muted ${className}`}
    >
      {url ? (
        // Public bucket assets are already sized; a plain img avoids image-loader config.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className="size-full object-contain p-1"
        />
      ) : (
        <MailIcon className="size-1/2" />
      )}
    </span>
  );
}
