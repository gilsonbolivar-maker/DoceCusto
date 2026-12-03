const MARK_SRC = `${import.meta.env.BASE_URL}pixelnexo-mark.svg`;
const SITE_URL = 'https://www.pixelnexo.com.br';

export function PixelNexoMark({ className = 'h-7 w-auto' }: { className?: string }) {
  return (
    <img
      src={MARK_SRC}
      alt=""
      width={88}
      height={54}
      className={className}
      decoding="async"
    />
  );
}

/** Logo oficial + “PixelNexo BR”, para o cabeçalho. */
export function PixelNexoHeaderCredit() {
  return (
    <a
      href={SITE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-0.5 inline-flex items-center gap-1.5 min-h-[24px] rounded-md no-underline hover:opacity-90"
      aria-label="PixelNexo BR, abrir o site"
    >
      <PixelNexoMark className="h-6 w-auto sm:h-7" />
      <span className="flex flex-col leading-[0.85] font-extrabold uppercase tracking-tight">
        <span className="text-[10px] sm:text-[11px] text-choco-900">Pixel</span>
        <span className="text-[10px] sm:text-[11px] text-[#F5C518]">
          Nexo <span className="tracking-normal">BR</span>
        </span>
      </span>
    </a>
  );
}

/** Rodapé discreto, no estilo pastel do app. */
export function PixelNexoFooter() {
  return (
    <footer className="no-print mx-auto max-w-6xl px-4 sm:px-6 pt-2 pb-2 text-center">
      <a
        href={SITE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-2xl px-3 py-1.5 text-choco-700 no-underline hover:bg-cream-100"
        aria-label="Um app PixelNexo BR, abrir o site"
      >
        <PixelNexoMark className="h-8 w-auto" />
        <span className="text-xs font-semibold tracking-tight">
          Um app <span className="text-choco-900">Pixel</span>
          <span className="text-[#F5C518]">Nexo</span> BR
        </span>
      </a>
    </footer>
  );
}
