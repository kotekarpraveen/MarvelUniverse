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


      </div>

      <div className="mx-auto mt-8 flex max-w-6xl flex-col gap-3 border-t border-white/8 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1 text-center text-xs leading-5 text-[#748198] sm:text-left">
          <span>© {new Date().getFullYear()} MARVELVERSE. An independent fan project.</span>
          <span className="inline-flex items-center justify-center gap-1.5 sm:justify-start">
            Made with <Heart size={11} className="text-[#D6A85F]" aria-label="care" /> for fans. Not affiliated with or endorsed by Marvel or Disney.
          </span>
        </div>
        <a
          href={SUPPORT_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Buy MARVELVERSE a coffee with a one-time contribution (opens in a new tab)"
          className="inline-flex min-h-8 self-center items-center justify-center gap-1.5 rounded-full border border-[#D6A85F]/35 bg-[#D6A85F]/8 px-3 py-1.5 text-[11px] font-medium tracking-wide text-[#DCC18C] transition-colors hover:border-[#D6A85F]/70 hover:bg-[#D6A85F]/15 hover:text-[#F2DDAE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F] sm:self-auto"
        >
          <Coffee size={12} aria-hidden="true" />
          Buy me a coffee
          <ExternalLink size={10} aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
