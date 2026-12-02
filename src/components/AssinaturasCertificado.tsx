import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocalStore } from "@/lib/local-store";
import type { QuemAssina } from "@/lib/certificados";
import assinaturaChefePadrao from "@/assets/assinatura-chefe.png";

const ROTULO: Record<QuemAssina, string> = {
  chefe: "Chefe de seção",
  diretor: "Diretor presidente",
};
const PADRAO: Partial<Record<QuemAssina, string>> = {
  chefe: assinaturaChefePadrao,
};

/** Converte a imagem enviada em PNG com fundo claro transparente e recortado (Data URL). */
async function prepararPngDataUrl(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, err) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => err(new Error("Imagem inválida."));
      i.src = url;
    });
    const escala = Math.min(1, 800 / img.width);
    const w = Math.round(img.width * escala);
    const h = Math.round(img.height * escala);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h);
    let x0 = w;
    let y0 = h;
    let x1 = -1;
    let y1 = -1;
    for (let p = 0; p < w * h; p++) {
      const k = p * 4;
      const lum = 0.3 * d.data[k]! + 0.59 * d.data[k + 1]! + 0.11 * d.data[k + 2]!;
      const a = Math.round(
        Math.max(0, Math.min(1, (200 - lum) / 120)) * (d.data[k + 3]! / 255) * 255,
      );
      d.data[k + 3] = a;
      if (a > 76) {
        const x = p % w;
        const y = (p / w) | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    if (x1 < 0) throw new Error("Não foi encontrada nenhuma assinatura na imagem.");
    ctx.putImageData(d, 0, 0);
    const out = document.createElement("canvas");
    out.width = x1 - x0 + 1;
    out.height = y1 - y0 + 1;
    out
      .getContext("2d")!
      .drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return out.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function useAssinaturas() {
  const { data, setAssinatura } = useLocalStore();
  const [incluir, setIncluir] = useState<Record<QuemAssina, boolean>>({
    chefe: true,
    diretor: true,
  });

  const urls: Partial<Record<QuemAssina, string>> = {
    chefe: data.assinaturas.chefe ?? PADRAO.chefe,
    diretor: data.assinaturas.diretor ?? PADRAO.diretor,
  };

  async function enviar(quem: QuemAssina, file: File) {
    const dataUrl = await prepararPngDataUrl(file);
    setAssinatura(quem, dataUrl);
  }

  async function selecionadas() {
    const out: Partial<Record<QuemAssina, ArrayBuffer>> = {};
    for (const quem of ["chefe", "diretor"] as QuemAssina[]) {
      const url = urls[quem];
      if (incluir[quem] && url) {
        out[quem] = await fetch(url).then((r) => r.arrayBuffer());
      }
    }
    return out;
  }

  return { urls, incluir, setIncluir, carregando: false, enviar, selecionadas };
}

export function AssinaturasBox({ estado }: { estado: ReturnType<typeof useAssinaturas> }) {
  return (
    <fieldset className="border rounded-md p-3 space-y-3">
      <legend className="px-1 text-sm font-semibold">Assinaturas</legend>
      <div className="grid sm:grid-cols-2 gap-3">
        {(["chefe", "diretor"] as QuemAssina[]).map((q) => (
          <LinhaAssinatura key={q} quem={q} estado={estado} />
        ))}
      </div>
    </fieldset>
  );
}

function LinhaAssinatura({
  quem,
  estado,
}: {
  quem: QuemAssina;
  estado: ReturnType<typeof useAssinaturas>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const url = estado.urls[quem];

  async function onFile(f: File | undefined) {
    if (!f) return;
    setEnviando(true);
    setMsg(null);
    try {
      await estado.enviar(quem, f);
      setMsg("Assinatura salva localmente.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Erro ao processar assinatura.");
    } finally {
      setEnviando(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="space-y-2 text-sm">
      <label className="flex items-center gap-2 font-medium">
        <input
          type="checkbox"
          checked={estado.incluir[quem] && !!url}
          disabled={!url}
          onChange={(e) => estado.setIncluir((v) => ({ ...v, [quem]: e.target.checked }))}
        />
        {ROTULO[quem]}
      </label>
      <div className="h-14 border rounded bg-white flex items-center justify-center p-1">
        {url ? (
          <img src={url} alt={ROTULO[quem]} className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="text-xs text-muted-foreground">Sem assinatura</span>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={enviando}
        onClick={() => input.current?.click()}
      >
        <Upload className="w-3.5 h-3.5" />{" "}
        {enviando ? "Processando..." : url ? "Trocar assinatura" : "Enviar assinatura"}
      </Button>
      {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
    </div>
  );
}
