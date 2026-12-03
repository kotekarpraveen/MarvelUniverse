import { Coffee, ExternalLink, Heart } from 'lucide-react';

const SUPPORT_URL = 'https://buymeacoffee.com/marvelversefan';

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-[#D6A85F]/20 bg-[#05070D]/95 px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto grid w-full max-w-6xl gap-8 sm:grid-cols-[1.2fr_1fr] sm:items-center">
        <div className="max-w-xl">
          <a
            href="/"
            className="inline-flex text-lg font-semibold tracking-[0.22em] text-[#F4F6FA] transition-colors hover:text-[#E7C27A]"
            aria-label="MARVELVERSE home"
          >
            MARVELVERSE
          </a>
          <p className="mt-3 max-w-md text-sm leading-6 text-[#A8B3C7]">
            An independent fan-created experience exploring cinematic stories, characters and connections across the multiverse.
          </p>
        </div>

        <div className="rounded-2xl border border-[#D6A85F]/20 bg-gradient-to-br from-[#111521] to-[#090C14] p-5 sm:p-6">
          <div className="flex items-center gap-2 text-[#E7C27A]">
            <Coffee size={19} aria-hidden="true" />
            <h2 className="text-sm font-semibold tracking-wide text-[#F4F6FA]">
              Enjoying MARVELVERSE?
            </h2>
          </div>
          <p className="mt-2 text-sm leading-6 text-[#A8B3C7]">
            Help support hosting, maintenance and future development. Every coffee is appreciated, and support is always optional.
          </p>
          <a
            href={SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Support MARVELVERSE with a one-time coffee contribution on Buy Me a Coffee (opens in a new tab)"
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E7C27A]/60 bg-[#D6A85F] px-5 py-3 text-sm font-semibold text-[#17120A] shadow-[0_8px_24px_rgba(214,168,95,0.14)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#E7C27A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4D79B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090C14] sm:w-auto"
          >
            <Coffee size={17} aria-hidden="true" />
            Buy MARVELVERSE a coffee
            <ExternalLink size={14} aria-hidden="true" />
          </a>
          <p className="mt-2 text-xs text-[#7F8BA0]">
            One-time contribution · No subscription
          </p>
        </div>
      </div>

      <div className="mx-auto mt-8 flex max-w-6xl flex-col gap-2 border-t border-white/8 pt-5 text-center text-xs leading-5 text-[#748198] sm:flex-row sm:items-center sm:justify-between sm:text-left">
        <span>© {new Date().getFullYear()} MARVELVERSE. An independent fan project.</span>
        <span className="inline-flex items-center justify-center gap-1.5">
          Made with <Heart size={12} className="text-[#D6A85F]" aria-label="care" /> for fans. Not affiliated with or endorsed by Marvel or Disney.
        </span>
      </div>
    </footer>
  );
}
