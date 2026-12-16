import { useState } from "react";
import { Download } from "lucide-react";
import { AssinaturasBox, useAssinaturas } from "@/components/AssinaturasCertificado";
import { Button } from "@/components/ui/button";
import { DateInput } from "@/components/ui/date-input";
import {
  CAMPO_LABEL,
  CAMPO_MULTILINHA,
  CAMPO_PLACEHOLDER,
  MODELOS,
  gerarCertificadoPdf,
  type CampoId,
  type DadosSlot,
} from "@/lib/certificados";
import { salvarOuCompartilharBlob } from "@/lib/file-save";
import { useLocalStore } from "@/lib/local-store";

const GRUPO_PADRAO = "Lagoa do Nado - 46º";
const inputCls = "w-full border rounded-md px-3 py-2 text-base bg-background";

export function CertificadosPanel() {
  const { data } = useLocalStore();
  const [modeloId, setModeloId] = useState(MODELOS[0]!.id);
  const [dados, setDados] = useState<DadosSlot[]>([{}, {}]);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const modelo = MODELOS.find((m) => m.id === modeloId)!;
  const assinaturas = useAssinaturas();

  const set = (i: number, campo: keyof DadosSlot, v: string) =>
    setDados((d) => d.map((s, j) => (j === i ? { ...s, [campo]: v } : s)));

  async function gerar() {
    setErro(null);
    const usados: DadosSlot[] = dados.slice(0, modelo.slots.length).map((d, i) =>
      i > 0 && !d.nome?.trim()
        ? {}
        : {
            ...d,
            local: d.local ?? "Belo Horizonte",
            grupo: d.grupo ?? GRUPO_PADRAO,
          },
    );
    if (!usados.some((d) => d.nome?.trim())) {
      setErro("Preencha o nome do jovem.");
      return;
    }
    setGerando(true);
    try {
      const blob = await gerarCertificadoPdf(modelo, usados, await assinaturas.selecionadas());
      const titulo = modelo.nome.split(" (")[0]!.split(" — ")[0]!.replace(/\s+/g, "");
      const limpo = (s: string) => s.normalize("NFD").replace(/[^\w]/g, "");
      const nomeArquivo = `${limpo(titulo)}.pdf`;
      await salvarOuCompartilharBlob(blob, nomeArquivo, modelo.nome);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao gerar o certificado.");
    } finally {
      setGerando(false);
    }
  }

  const jovensOrdenados = [...data.jovens].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  return (
    <div className="bg-card border rounded-lg p-4 space-y-4">
      <h2 className="font-serif text-xl text-primary">Certificados</h2>
      <label className="block text-sm font-medium">
        Tipo de certificado
        <select
          className={`${inputCls} mt-1`}
          value={modeloId}
          onChange={(e) => setModeloId(e.target.value)}
        >
          <optgroup label="Modelos novos">
            {MODELOS.filter((m) => m.grupo === "novos").map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </optgroup>
          <optgroup label="Modelos antigos">
            {MODELOS.filter((m) => m.grupo !== "novos").map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </optgroup>
        </select>
      </label>

      {jovensOrdenados.length > 0 && (
        <datalist id="lista-jovens-certificado">
          {jovensOrdenados.map((j) => (
            <option key={j.id} value={j.nome} />
          ))}
        </datalist>
      )}

      {modelo.slots.map((slot, i) => (
        <fieldset key={`${modelo.id}-${i}`} className="border rounded-md p-3 space-y-3">
          {modelo.slots.length > 1 && (
            <legend className="px-1 text-sm font-semibold">
              Certificado {i === 0 ? "superior" : "inferior (opcional)"}
            </legend>
          )}
          {(Object.keys(slot.campos) as CampoId[]).map((c) => (
            <label key={c} className="block text-sm">
              {CAMPO_LABEL[c]}
              {CAMPO_MULTILINHA.has(c) ? (
                <textarea
                  rows={2}
                  className={`${inputCls} mt-1 resize-y`}
                  placeholder={CAMPO_PLACEHOLDER[c]}
                  value={dados[i]?.[c] ?? ""}
                  onChange={(e) => set(i, c, e.target.value)}
                />
              ) : (
                <input
                  list={
                    c === "nome" && jovensOrdenados.length > 0
                      ? "lista-jovens-certificado"
                      : undefined
                  }
                  className={`${inputCls} mt-1`}
                  placeholder={CAMPO_PLACEHOLDER[c]}
                  value={dados[i]?.[c] ?? (c === "grupo" ? GRUPO_PADRAO : "")}
                  onChange={(e) => set(i, c, e.target.value)}
                />
              )}
            </label>
          ))}
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block text-sm">
              Local
              <input
                className={`${inputCls} mt-1`}
                placeholder="Belo Horizonte"
                value={dados[i]?.local ?? "Belo Horizonte"}
                onChange={(e) => set(i, "local", e.target.value)}
              />
            </label>
            <div className="text-sm">
              Data
              <DateInput
                className={`${inputCls} mt-1`}
                value={dados[i]?.data ?? ""}
                onChange={(v) => set(i, "data", v)}
              />
            </div>
          </div>
        </fieldset>
      ))}

      <AssinaturasBox estado={assinaturas} />
      {erro && <p className="text-sm text-destructive">{erro}</p>}
      <Button onClick={gerar} disabled={gerando} className="w-full sm:w-auto">
        <Download className="w-4 h-4" /> {gerando ? "Gerando..." : "Gerar / Compartilhar PDF"}
      </Button>
    </div>
  );
}
