import type { Metadata } from "next";
import { messages } from "@/lib/messages";

const t = messages.site;

/**
 * The picture a link to the site shows in chats and social apps: the front page's dark stage, its
 * headline and the sample car, at the 1200 × 630 those apps ask for. Nothing links here;
 * `pnpm site:graphics` opens it and photographs it to public/site/share.jpg.
 */
export const metadata: Metadata = { title: "Share card", robots: { index: false, follow: false } };

export default function ShareCardPage() {
  return (
    <div className="relative isolate h-[630px] w-[1200px] overflow-hidden bg-[var(--site-night)] text-white">
      {/* The pool of light and the floor grid the car stands in, as on the stage (stage.css). */}
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: "radial-gradient(60% 62% at 74% 82%, rgba(43,76,255,.34), transparent 70%)" }} />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          backgroundImage: "linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(64% 64% at 72% 86%, #000 8%, transparent 74%)",
        }}
      />
      <svg aria-hidden="true" viewBox="0 0 1200 630" className="absolute inset-0 -z-10 size-full fill-none" preserveAspectRatio="none">
        <defs>
          <linearGradient id="share-cobalt" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#2b4cff" stopOpacity="0" />
            <stop offset="0.45" stopColor="#2b4cff" stopOpacity="0.9" />
            <stop offset="0.8" stopColor="#cdd6ff" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="share-signal" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#ff5a1f" stopOpacity="0" />
            <stop offset="0.55" stopColor="#ff5a1f" stopOpacity="0.85" />
            <stop offset="1" stopColor="#ffb08f" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M-60 560 C 280 535, 570 455, 1260 415" stroke="url(#share-cobalt)" strokeWidth="11" opacity="0.18" strokeLinecap="round" />
        <path d="M-60 560 C 280 535, 570 455, 1260 415" stroke="url(#share-cobalt)" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M-60 520 C 315 500, 615 422, 1260 383" stroke="url(#share-signal)" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M-60 605 C 345 585, 675 520, 1260 474" stroke="url(#share-cobalt)" strokeWidth="0.9" opacity="0.55" strokeLinecap="round" />
      </svg>

      {/* The poster the front page opens on, rendered from the sample car's model. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/site/stage-car.webp" alt="" width={1600} height={1000} className="absolute right-[-92px] bottom-[-34px] h-auto w-[900px]" />

      <div className="absolute top-[64px] left-[72px] flex w-[560px] flex-col">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-white.svg" alt={messages.app.name} className="h-[34px] w-auto self-start" />
        <p className="mt-[96px] text-[23px] leading-snug font-medium tracking-[-0.005em] text-white/70">{t.stage.eyebrow}</p>
        <h1 className="mt-[18px] text-[70px] leading-[0.98] font-semibold tracking-[-0.05em]">
          {t.hero.lines.map((line) => (
            <span key={line} className="block text-balance">
              {line}
            </span>
          ))}
        </h1>
      </div>
    </div>
  );
}
