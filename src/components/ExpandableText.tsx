import { useState, type ReactNode } from "react";

const LIMIT = 600;

function linkifyPlain(text: string, keyPrefix = ""): ReactNode[] {
  const parts = text.split(/(https?:\/\/[^\s]+|www\.[^\s]+)/g);
  return parts.map((part, i) => {
    if (/^https?:\/\//.test(part) || /^www\./.test(part)) {
      const href = part.startsWith("http") ? part : `https://${part}`;
      return (
        <a
          key={`${keyPrefix}l${i}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline break-all"
        >
          {part}
        </a>
      );
    }
    return <span key={`${keyPrefix}t${i}`}>{part}</span>;
  });
}

export function linkify(text: string): ReactNode[] {
  const segments = text.split(/\*([^*\n]+)\*/g);
  return segments.map((seg, i) => {
    if (i % 2 === 1) {
      return (
        <strong key={`b${i}`} className="font-semibold">
          {linkifyPlain(seg, `b${i}-`)}
        </strong>
      );
    }
    return <span key={`s${i}`}>{linkifyPlain(seg, `s${i}-`)}</span>;
  });
}

// Encontra um ponto de corte que não esteja dentro de um link ou de um trecho em *negrito*
function safeCutPoint(text: string, limit: number): number {
  let cut = Math.min(limit, text.length);
  // Verifica links (http/https/www)
  const linkRe = /(https?:\/\/\S+|www\.\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(text)) !== null) {
    const start = m.index;
    const end = start + m[0].length;
    if (cut > start && cut < end) {
      // Se o link começa perto do limite, inclui o link inteiro; senão, corta antes dele
      cut = start <= limit * 0.5 ? end : start;
    }
  }
  // Verifica trechos em *negrito* para não cortar entre os asteriscos
  const boldRe = /\*[^*\n]+\*/g;
  while ((m = boldRe.exec(text)) !== null) {
    const start = m.index;
    const end = start + m[0].length;
    if (cut > start && cut < end) {
      cut = start <= limit * 0.5 ? end : start;
    }
  }
  return cut;
}

export function ExpandableText({
  text,
  className,
  limit = LIMIT,
}: {
  text: string;
  className?: string;
  limit?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > limit;
  const shown =
    !isLong || expanded
      ? text
      : text.slice(0, safeCutPoint(text, limit)).trimEnd() + "…";
  return (
    <div className={className}>
      <p className="whitespace-pre-wrap break-words">{linkify(shown)}</p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-primary text-xs font-medium hover:underline mt-1"
        >
          {expanded ? "Ver menos" : "Ver mais"}
        </button>
      )}
    </div>
  );
}
