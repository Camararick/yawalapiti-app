import { useMemo, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Save,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { fmtData } from "@/lib/data-format";
import {
  distribuirEntradaCaixa,
  obterDetalhesPatrulhasMovimentacao,
  useLocalStore,
  type CaixaDestino,
  type MovimentacaoCaixaItem,
} from "@/lib/local-store";

const inputCls = "w-full border rounded-md px-3 py-2 text-base bg-background";

const FORMATADOR_BRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function fmtBRL(centavos: number): string {
  return FORMATADOR_BRL.format(centavos / 100);
}

function fmtBRLDelta(centavos: number): string {
  if (centavos === 0) return fmtBRL(0);
  return `${centavos > 0 ? "+" : "-"}${fmtBRL(Math.abs(centavos))}`;
}

function centavosParaInput(centavos: number): string {
  return (centavos / 100).toFixed(2).replace(".", ",");
}

/**
 * Converte string digitada pelo usuário (ex.: "50", "50,50", "1.250,00", "50.5")
 * em centavos inteiros. Se allowZero for true, aceita "0" / "0,00".
 * Se allowNegative for true, aceita também sinal negativo (para editar ajustes).
 */
function parseValorParaCentavos(
  raw: string,
  allowZero = false,
  allowNegative = false,
): number | null {
  let limpo = raw.trim().replace(/^R\$\s*/i, "").replace(/\s+/g, "");
  if (!limpo) return null;

  let negativo = false;
  if (limpo.startsWith("-")) {
    if (!allowNegative) return null;
    negativo = true;
    limpo = limpo.slice(1);
  } else if (limpo.startsWith("+")) {
    limpo = limpo.slice(1);
  }

  let normalizado = limpo;
  if (normalizado.includes(",")) {
    normalizado = normalizado.replace(/\./g, "").replace(",", ".");
  }
  if (!/^\d+(\.\d{1,2})?$/.test(normalizado)) return null;

  const num = Number(normalizado);
  if (!Number.isFinite(num)) return null;
  if (!allowNegative && (allowZero ? num < 0 : num <= 0)) return null;
  const centavos = Math.round(num * 100);
  return negativo ? -centavos : centavos;
}

/**
 * Representa a opção selecionada no dropdown de retirada:
 * "escotistas" | "tropa" | "patrulha:<patrulhaId>"
 */
function parseSelecaoRetirada(sel: string): { destino: CaixaDestino; patrulhaId?: string } {
  if (sel === "escotistas") return { destino: "escotistas" };
  if (sel === "tropa") return { destino: "tropa" };
  if (sel.startsWith("patrulha:")) {
    return { destino: "patrulhas", patrulhaId: sel.slice("patrulha:".length) };
  }
  return { destino: "tropa" };
}

function selecaoDeMovimentacao(m: MovimentacaoCaixaItem, fallbackPatId: string): string {
  if (m.destino === "escotistas") return "escotistas";
  if (m.destino === "tropa") return "tropa";
  if (m.destino === "patrulhas") {
    return `patrulha:${m.patrulhaId || fallbackPatId}`;
  }
  return "tropa";
}

export function CaixaPanel() {
  const {
    data,
    addEntradaCaixa,
    addRetiradaCaixa,
    setSaldosCaixa,
    updateMovimentacaoCaixa,
    deleteMovimentacaoCaixa,
  } = useLocalStore();

  const patrulhaIds = useMemo(() => data.patrulhas.map((p) => p.id), [data.patrulhas]);
  const nomePatrulha = (id?: string) =>
    id ? (data.patrulhas.find((p) => p.id === id)?.nome ?? "Patrulha") : "Patrulhas";

  const [modo, setModo] = useState<"entrada" | "retirada">("entrada");
  const [valorEntrada, setValorEntrada] = useState("");
  const [descricaoEntrada, setDescricaoEntrada] = useState("");
  const [selecaoRetirada, setSelecaoRetirada] = useState<string>("tropa");
  const [valorRetirada, setValorRetirada] = useState("");
  const [descricaoRetirada, setDescricaoRetirada] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pagina, setPagina] = useState(1);

  // Edição personalizada dos saldos (Escotistas, Tropa e cada Patrulha)
  const [editandoSaldos, setEditandoSaldos] = useState(false);
  const [editEscotistas, setEditEscotistas] = useState("");
  const [editTropa, setEditTropa] = useState("");
  const [editPatrulhas, setEditPatrulhas] = useState<Record<string, string>>({});
  const [editMotivo, setEditMotivo] = useState("");
  const [editErro, setEditErro] = useState<string | null>(null);

  // Edição inline de um lançamento já feito
  const [editMovId, setEditMovId] = useState<string | null>(null);
  const [editMovTipo, setEditMovTipo] = useState<"entrada" | "retirada" | "ajuste">("entrada");
  const [editMovValor, setEditMovValor] = useState("");
  const [editMovSelecao, setEditMovSelecao] = useState<string>("tropa");
  const [editMovEsc, setEditMovEsc] = useState("");
  const [editMovTro, setEditMovTro] = useState("");
  const [editMovPatMap, setEditMovPatMap] = useState<Record<string, string>>({});
  const [editMovDesc, setEditMovDesc] = useState("");
  const [editMovErro, setEditMovErro] = useState<string | null>(null);

  const saldos = useMemo(() => {
    let escotistas = 0;
    let tropa = 0;
    const porPatrulha: Record<string, number> = {};
    for (const id of patrulhaIds) porPatrulha[id] = 0;

    for (const m of data.caixaMovimentacoes) {
      escotistas += m.escotistasCentavos;
      tropa += m.tropaCentavos;
      const det = obterDetalhesPatrulhasMovimentacao(m, patrulhaIds);
      for (const [pid, val] of Object.entries(det)) {
        if (pid in porPatrulha) {
          porPatrulha[pid] += val;
        }
      }
    }

    const totalPatrulhas = Object.values(porPatrulha).reduce((acc, v) => acc + v, 0);
    return {
      escotistas,
      tropa,
      porPatrulha,
      totalPatrulhas,
      total: escotistas + tropa + totalPatrulhas,
    };
  }, [data.caixaMovimentacoes, patrulhaIds]);

  function saldoDaSelecao(sel: string): { label: string; saldo: number } {
    const { destino, patrulhaId } = parseSelecaoRetirada(sel);
    if (destino === "escotistas") return { label: "Escotistas", saldo: saldos.escotistas };
    if (destino === "tropa") return { label: "Tropa", saldo: saldos.tropa };
    return {
      label: `Patrulha ${nomePatrulha(patrulhaId)}`,
      saldo: patrulhaId ? (saldos.porPatrulha[patrulhaId] ?? 0) : 0,
    };
  }

  function abrirEdicaoSaldos() {
    setEditEscotistas(centavosParaInput(saldos.escotistas));
    setEditTropa(centavosParaInput(saldos.tropa));
    const mapa: Record<string, string> = {};
    for (const p of data.patrulhas) {
      mapa[p.id] = centavosParaInput(saldos.porPatrulha[p.id] ?? 0);
    }
    setEditPatrulhas(mapa);
    setEditMotivo("");
    setEditErro(null);
    setEditandoSaldos(true);
  }

  function salvarSaldosEditados(e: React.FormEvent) {
    e.preventDefault();
    setEditErro(null);
    const esc = parseValorParaCentavos(editEscotistas, true);
    const tro = parseValorParaCentavos(editTropa, true);
    if (esc === null || tro === null) {
      return setEditErro("Informe valores válidos (zero ou maiores, ex.: 150,00).");
    }
    const patrulhasSaldos: Record<string, number> = {};
    for (const p of data.patrulhas) {
      const val = parseValorParaCentavos(editPatrulhas[p.id] ?? "0,00", true);
      if (val === null) {
        return setEditErro(`Informe um valor válido para a patrulha ${p.nome}.`);
      }
      patrulhasSaldos[p.id] = val;
    }
    setSaldosCaixa(
      { escotistasCentavos: esc, tropaCentavos: tro, patrulhasSaldos },
      editMotivo,
    );
    setEditandoSaldos(false);
    setPagina(1);
  }

  function iniciarEdicaoMovimentacao(m: MovimentacaoCaixaItem) {
    const det = obterDetalhesPatrulhasMovimentacao(m, patrulhaIds);
    const patMap: Record<string, string> = {};
    for (const p of data.patrulhas) {
      patMap[p.id] = centavosParaInput(det[p.id] ?? 0);
    }
    setEditMovId(m.id);
    setEditMovTipo(m.tipo);
    setEditMovValor(centavosParaInput(m.valorCentavos));
    setEditMovSelecao(selecaoDeMovimentacao(m, data.patrulhas[0]?.id ?? ""));
    setEditMovEsc(centavosParaInput(m.escotistasCentavos));
    setEditMovTro(centavosParaInput(m.tropaCentavos));
    setEditMovPatMap(patMap);
    setEditMovDesc(m.descricao);
    setEditMovErro(null);
  }

  function cancelarEdicaoMovimentacao() {
    setEditMovId(null);
    setEditMovErro(null);
  }

  function salvarEdicaoMovimentacao(e: React.FormEvent, original: MovimentacaoCaixaItem) {
    e.preventDefault();
    setEditMovErro(null);

    if (editMovTipo === "entrada") {
      const centavos = parseValorParaCentavos(editMovValor);
      if (!centavos) {
        return setEditMovErro("Informe um valor válido maior que zero.");
      }
      updateMovimentacaoCaixa(original.id, {
        tipo: "entrada",
        valorCentavos: centavos,
        descricao: editMovDesc,
      });
      setEditMovId(null);
      return;
    }

    if (editMovTipo === "retirada") {
      const centavos = parseValorParaCentavos(editMovValor);
      if (!centavos) {
        return setEditMovErro("Informe um valor válido maior que zero.");
      }
      const { destino, patrulhaId } = parseSelecaoRetirada(editMovSelecao);
      const { label, saldo } = saldoDaSelecao(editMovSelecao);
      const detOrig = obterDetalhesPatrulhasMovimentacao(original, patrulhaIds);
      const contribuicaoOriginal =
        destino === "escotistas"
          ? original.escotistasCentavos
          : destino === "tropa"
            ? original.tropaCentavos
            : patrulhaId
              ? (detOrig[patrulhaId] ?? 0)
              : 0;
      const saldoSemOriginal = saldo - contribuicaoOriginal;
      if (centavos > saldoSemOriginal) {
        return setEditMovErro(
          `Saldo insuficiente em ${label} (disponível: ${fmtBRL(saldoSemOriginal)}).`,
        );
      }
      updateMovimentacaoCaixa(original.id, {
        tipo: "retirada",
        destino,
        patrulhaId,
        valorCentavos: centavos,
        descricao: editMovDesc,
      });
      setEditMovId(null);
      return;
    }

    const esc = parseValorParaCentavos(editMovEsc, true, true);
    const tro = parseValorParaCentavos(editMovTro, true, true);
    if (esc === null || tro === null) {
      return setEditMovErro("Informe valores válidos para os ajustes (ex.: 50,00 ou -10,00).");
    }
    const patrulhasDetalhes: Record<string, number> = {};
    for (const p of data.patrulhas) {
      const val = parseValorParaCentavos(editMovPatMap[p.id] ?? "0,00", true, true);
      if (val === null) {
        return setEditMovErro(`Informe um valor de ajuste válido para ${p.nome}.`);
      }
      patrulhasDetalhes[p.id] = val;
    }
    updateMovimentacaoCaixa(original.id, {
      tipo: "ajuste",
      escotistasCentavos: esc,
      tropaCentavos: tro,
      patrulhasDetalhes,
      descricao: editMovDesc,
    });
    setEditMovId(null);
  }

  const centavosEntradaPreview = parseValorParaCentavos(valorEntrada);
  const previaDistribuicao = centavosEntradaPreview
    ? distribuirEntradaCaixa(centavosEntradaPreview, patrulhaIds)
    : null;

  const centavosEditEntradaPreview =
    editMovId && editMovTipo === "entrada" ? parseValorParaCentavos(editMovValor) : null;
  const previaEditEntrada = centavosEditEntradaPreview
    ? distribuirEntradaCaixa(centavosEditEntradaPreview, patrulhaIds)
    : null;

  function registrarEntrada(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const centavos = parseValorParaCentavos(valorEntrada);
    if (!centavos) {
      return setErro("Informe um valor válido maior que zero (ex.: 100,00).");
    }
    addEntradaCaixa(centavos, descricaoEntrada);
    setValorEntrada("");
    setDescricaoEntrada("");
    setPagina(1);
  }

  function registrarRetirada(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const centavos = parseValorParaCentavos(valorRetirada);
    if (!centavos) {
      return setErro("Informe um valor válido maior que zero (ex.: 25,00).");
    }
    const { destino, patrulhaId } = parseSelecaoRetirada(selecaoRetirada);
    const { label, saldo } = saldoDaSelecao(selecaoRetirada);
    if (centavos > saldo) {
      return setErro(`Saldo insuficiente em ${label} (disponível: ${fmtBRL(saldo)}).`);
    }
    addRetiradaCaixa(destino, centavos, descricaoRetirada, patrulhaId);
    setValorRetirada("");
    setDescricaoRetirada("");
    setPagina(1);
  }

  const porPagina = 8;
  const totalPaginas = Math.max(1, Math.ceil(data.caixaMovimentacoes.length / porPagina));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const visiveis = data.caixaMovimentacoes.slice(
    (paginaAtual - 1) * porPagina,
    paginaAtual * porPagina,
  );

  function descreverMovimentacao(m: MovimentacaoCaixaItem): string {
    const det = obterDetalhesPatrulhasMovimentacao(m, patrulhaIds);
    if (m.tipo === "entrada") {
      const porPat =
        patrulhaIds.length > 0
          ? (det[patrulhaIds[0]!] ?? Math.floor(m.patrulhasCentavos / patrulhaIds.length))
          : 0;
      return `Escotistas ${fmtBRL(m.escotistasCentavos)} · Tropa ${fmtBRL(m.tropaCentavos)} · Patrulhas ${fmtBRL(m.patrulhasCentavos)} (${fmtBRL(porPat)} cada)`;
    }
    if (m.tipo === "retirada") {
      if (m.destino === "escotistas") return "Retirado de: Escotistas";
      if (m.destino === "tropa") return "Retirado de: Tropa";
      return `Retirado de: Patrulha ${nomePatrulha(m.patrulhaId)}`;
    }
    const partes: string[] = [];
    if (m.escotistasCentavos !== 0) partes.push(`Escotistas ${fmtBRLDelta(m.escotistasCentavos)}`);
    if (m.tropaCentavos !== 0) partes.push(`Tropa ${fmtBRLDelta(m.tropaCentavos)}`);
    for (const p of data.patrulhas) {
      const v = det[p.id] ?? 0;
      if (v !== 0) partes.push(`${p.nome} ${fmtBRLDelta(v)}`);
    }
    return partes.length > 0 ? partes.join(" · ") : "Sem alteração de saldo";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-primary flex items-center gap-2">
            <Wallet className="w-6 h-6" /> Caixa da Seção
          </h1>
          <p className="text-xs text-muted-foreground">
            Escotistas (30%), Tropa (40%) e Patrulhas (30% dividido igualmente)
          </p>
        </div>
        <Button
          size="sm"
          variant={editandoSaldos ? "default" : "outline"}
          onClick={() => (editandoSaldos ? setEditandoSaldos(false) : abrirEdicaoSaldos())}
        >
          {editandoSaldos ? (
            <>
              <X className="w-4 h-4" /> Fechar
            </>
          ) : (
            <>
              <Pencil className="w-4 h-4" /> Editar saldos
            </>
          )}
        </Button>
      </div>

      {/* Formulário de edição personalizada dos caixas */}
      {editandoSaldos && (
        <form onSubmit={salvarSaldosEditados} className="bg-card border rounded-lg p-4 space-y-3">
          <div>
            <h2 className="font-serif text-lg text-primary">Editar valores dos caixas</h2>
            <p className="text-xs text-muted-foreground">
              Defina manualmente o saldo atual de Escotistas, Tropa e de cada patrulha.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block text-sm">
              Escotistas (R$)
              <input
                required
                inputMode="decimal"
                className={`${inputCls} mt-1`}
                value={editEscotistas}
                onChange={(e) => {
                  setEditEscotistas(e.target.value);
                  setEditErro(null);
                }}
              />
            </label>
            <label className="block text-sm">
              Tropa (R$)
              <input
                required
                inputMode="decimal"
                className={`${inputCls} mt-1`}
                value={editTropa}
                onChange={(e) => {
                  setEditTropa(e.target.value);
                  setEditErro(null);
                }}
              />
            </label>
          </div>
          <div className="pt-1 border-t space-y-2">
            <div className="text-xs font-medium text-muted-foreground">Patrulhas (R$)</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {data.patrulhas.map((p) => (
                <label key={p.id} className="block text-sm">
                  {p.nome}
                  <input
                    required
                    inputMode="decimal"
                    className={`${inputCls} mt-1`}
                    value={editPatrulhas[p.id] ?? "0,00"}
                    onChange={(e) => {
                      setEditPatrulhas((prev) => ({ ...prev, [p.id]: e.target.value }));
                      setEditErro(null);
                    }}
                  />
                </label>
              ))}
            </div>
          </div>
          <label className="block text-sm">
            Motivo / descrição (opcional)
            <input
              className={`${inputCls} mt-1`}
              placeholder="Ex.: Saldo inicial, conferência de caixa..."
              value={editMotivo}
              onChange={(e) => setEditMotivo(e.target.value)}
            />
          </label>
          {editErro && <p className="text-sm text-destructive">{editErro}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm">
              <Save className="w-4 h-4" /> Salvar saldos
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setEditandoSaldos(false)}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {/* Resumo dos saldos */}
      <section className="space-y-3">
        <div className="bg-primary text-primary-foreground rounded-lg p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wide opacity-80">Total em caixa</div>
            <div className="text-2xl sm:text-3xl font-bold mt-0.5">{fmtBRL(saldos.total)}</div>
          </div>
          <Wallet className="w-8 h-8 opacity-80 shrink-0" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-card border rounded-lg p-3.5 text-center space-y-0.5">
            <div className="font-serif text-base font-semibold text-primary">Escotistas</div>
            <div className="text-[11px] text-muted-foreground">30%</div>
            <div className="text-xl font-bold pt-1">{fmtBRL(saldos.escotistas)}</div>
          </div>
          <div className="bg-card border rounded-lg p-3.5 text-center space-y-0.5">
            <div className="font-serif text-base font-semibold text-primary">Tropa</div>
            <div className="text-[11px] text-muted-foreground">40%</div>
            <div className="text-xl font-bold pt-1">{fmtBRL(saldos.tropa)}</div>
          </div>
        </div>

        <div className="bg-card border rounded-lg p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="font-serif text-base font-semibold text-primary">
              Patrulhas{" "}
              <span className="font-sans text-xs font-normal text-muted-foreground">
                (30% ÷ {data.patrulhas.length})
              </span>
            </div>
            <div className="text-sm font-bold">{fmtBRL(saldos.totalPatrulhas)}</div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {data.patrulhas.map((p) => (
              <div key={p.id} className="bg-muted/40 border rounded-md p-2.5 text-center">
                <div className="text-xs font-medium text-muted-foreground truncate">{p.nome}</div>
                <div className="text-base font-bold mt-0.5">
                  {fmtBRL(saldos.porPatrulha[p.id] ?? 0)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Adicionar / Retirar */}
      <section className="bg-card border rounded-lg p-4 space-y-4">
        <div className="grid grid-cols-2 gap-1.5 bg-muted p-1 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setModo("entrada");
              setErro(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs sm:text-sm font-medium transition-colors ${
              modo === "entrada"
                ? "bg-background text-primary shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ArrowUpCircle className="w-4 h-4 shrink-0" /> Adicionar valor
          </button>
          <button
            type="button"
            onClick={() => {
              setModo("retirada");
              setErro(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs sm:text-sm font-medium transition-colors ${
              modo === "retirada"
                ? "bg-background text-destructive shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ArrowDownCircle className="w-4 h-4 shrink-0" /> Retirar valor
          </button>
        </div>

        {modo === "entrada" ? (
          <form onSubmit={registrarEntrada} className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block text-sm">
                Valor a adicionar (R$) *
                <input
                  required
                  inputMode="decimal"
                  className={`${inputCls} mt-1`}
                  placeholder="Ex.: 100,00"
                  value={valorEntrada}
                  onChange={(e) => {
                    setValorEntrada(e.target.value);
                    setErro(null);
                  }}
                />
              </label>
              <label className="block text-sm">
                Descrição (opcional)
                <input
                  className={`${inputCls} mt-1`}
                  placeholder="Ex.: Rifa, cantina, mensalidade..."
                  value={descricaoEntrada}
                  onChange={(e) => setDescricaoEntrada(e.target.value)}
                />
              </label>
            </div>

            {previaDistribuicao && (
              <div className="bg-muted/50 border rounded-md p-3 text-xs space-y-1">
                <div className="font-medium text-foreground">
                  Distribuição (arredondado para baixo):
                </div>
                <div className="grid sm:grid-cols-3 gap-1.5 pt-0.5 text-muted-foreground">
                  <div>
                    Escotistas (30%):{" "}
                    <strong className="text-foreground">
                      {fmtBRL(previaDistribuicao.escotistasCentavos)}
                    </strong>
                  </div>
                  <div>
                    Tropa (40%):{" "}
                    <strong className="text-foreground">
                      {fmtBRL(previaDistribuicao.tropaCentavos)}
                    </strong>
                  </div>
                  <div>
                    Cada patrulha ({data.patrulhas.length}×):{" "}
                    <strong className="text-foreground">
                      {fmtBRL(previaDistribuicao.porPatrulhaCentavos)}
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {erro && <p className="text-sm text-destructive">{erro}</p>}

            <Button type="submit" size="sm">
              <ArrowUpCircle className="w-4 h-4" /> Adicionar ao caixa
            </Button>
          </form>
        ) : (
          <form onSubmit={registrarRetirada} className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block text-sm">
                Retirar de qual caixa *
                <select
                  className={`${inputCls} mt-1`}
                  value={selecaoRetirada}
                  onChange={(e) => {
                    setSelecaoRetirada(e.target.value);
                    setErro(null);
                  }}
                >
                  <optgroup label="Seção">
                    <option value="escotistas">
                      Escotistas (saldo: {fmtBRL(saldos.escotistas)})
                    </option>
                    <option value="tropa">Tropa (saldo: {fmtBRL(saldos.tropa)})</option>
                  </optgroup>
                  <optgroup label="Patrulhas">
                    {data.patrulhas.map((p) => (
                      <option key={p.id} value={`patrulha:${p.id}`}>
                        {p.nome} (saldo: {fmtBRL(saldos.porPatrulha[p.id] ?? 0)})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>
              <label className="block text-sm">
                Valor a retirar (R$) *
                <input
                  required
                  inputMode="decimal"
                  className={`${inputCls} mt-1`}
                  placeholder="Ex.: 25,00"
                  value={valorRetirada}
                  onChange={(e) => {
                    setValorRetirada(e.target.value);
                    setErro(null);
                  }}
                />
              </label>
            </div>
            <label className="block text-sm">
              Motivo / descrição (opcional)
              <input
                className={`${inputCls} mt-1`}
                placeholder="Ex.: Compra de cordas, material de atividade..."
                value={descricaoRetirada}
                onChange={(e) => setDescricaoRetirada(e.target.value)}
              />
            </label>

            {erro && <p className="text-sm text-destructive">{erro}</p>}

            <Button type="submit" size="sm" variant="destructive">
              <ArrowDownCircle className="w-4 h-4" /> Retirar do caixa
            </Button>
          </form>
        )}
      </section>

      {/* Histórico */}
      <section className="bg-card border rounded-lg p-4 space-y-3">
        <h2 className="font-serif text-lg text-primary">
          Histórico ({data.caixaMovimentacoes.length})
        </h2>
        {data.caixaMovimentacoes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma movimentação registrada ainda.</p>
        ) : (
          <>
            <ul className="divide-y text-sm">
              {visiveis.map((m) => {
                const editando = editMovId === m.id;
                if (editando) {
                  return (
                    <li key={m.id} className="py-3">
                      <form
                        onSubmit={(e) => salvarEdicaoMovimentacao(e, m)}
                        className="bg-muted/40 border rounded-lg p-3 space-y-3"
                      >
                        <div className="text-xs font-semibold text-primary">
                          Editando{" "}
                          {editMovTipo === "entrada"
                            ? "entrada"
                            : editMovTipo === "retirada"
                              ? "retirada"
                              : "ajuste"}
                        </div>

                        {editMovTipo === "entrada" && (
                          <>
                            <div className="grid sm:grid-cols-2 gap-2.5">
                              <label className="block text-xs">
                                Valor (R$) *
                                <input
                                  required
                                  inputMode="decimal"
                                  className={`${inputCls} mt-1 text-sm`}
                                  value={editMovValor}
                                  onChange={(e) => {
                                    setEditMovValor(e.target.value);
                                    setEditMovErro(null);
                                  }}
                                />
                              </label>
                              <label className="block text-xs">
                                Descrição
                                <input
                                  className={`${inputCls} mt-1 text-sm`}
                                  value={editMovDesc}
                                  onChange={(e) => setEditMovDesc(e.target.value)}
                                />
                              </label>
                            </div>
                            {previaEditEntrada && (
                              <div className="text-[11px] text-muted-foreground">
                                Nova divisão: Escotistas{" "}
                                <strong className="text-foreground">
                                  {fmtBRL(previaEditEntrada.escotistasCentavos)}
                                </strong>{" "}
                                · Tropa{" "}
                                <strong className="text-foreground">
                                  {fmtBRL(previaEditEntrada.tropaCentavos)}
                                </strong>{" "}
                                · Cada patrulha{" "}
                                <strong className="text-foreground">
                                  {fmtBRL(previaEditEntrada.porPatrulhaCentavos)}
                                </strong>
                              </div>
                            )}
                          </>
                        )}

                        {editMovTipo === "retirada" && (
                          <>
                            <div className="grid sm:grid-cols-2 gap-2.5">
                              <label className="block text-xs">
                                Caixa
                                <select
                                  className={`${inputCls} mt-1 text-sm`}
                                  value={editMovSelecao}
                                  onChange={(e) => {
                                    setEditMovSelecao(e.target.value);
                                    setEditMovErro(null);
                                  }}
                                >
                                  <optgroup label="Seção">
                                    <option value="escotistas">Escotistas</option>
                                    <option value="tropa">Tropa</option>
                                  </optgroup>
                                  <optgroup label="Patrulhas">
                                    {data.patrulhas.map((p) => (
                                      <option key={p.id} value={`patrulha:${p.id}`}>
                                        {p.nome}
                                      </option>
                                    ))}
                                  </optgroup>
                                </select>
                              </label>
                              <label className="block text-xs">
                                Valor (R$) *
                                <input
                                  required
                                  inputMode="decimal"
                                  className={`${inputCls} mt-1 text-sm`}
                                  value={editMovValor}
                                  onChange={(e) => {
                                    setEditMovValor(e.target.value);
                                    setEditMovErro(null);
                                  }}
                                />
                              </label>
                            </div>
                            <label className="block text-xs">
                              Descrição
                              <input
                                className={`${inputCls} mt-1 text-sm`}
                                value={editMovDesc}
                                onChange={(e) => setEditMovDesc(e.target.value)}
                              />
                            </label>
                          </>
                        )}

                        {editMovTipo === "ajuste" && (
                          <>
                            <div className="grid sm:grid-cols-2 gap-2.5">
                              <label className="block text-xs">
                                Ajuste Escotistas (R$)
                                <input
                                  required
                                  inputMode="decimal"
                                  className={`${inputCls} mt-1 text-sm`}
                                  value={editMovEsc}
                                  onChange={(e) => {
                                    setEditMovEsc(e.target.value);
                                    setEditMovErro(null);
                                  }}
                                />
                              </label>
                              <label className="block text-xs">
                                Ajuste Tropa (R$)
                                <input
                                  required
                                  inputMode="decimal"
                                  className={`${inputCls} mt-1 text-sm`}
                                  value={editMovTro}
                                  onChange={(e) => {
                                    setEditMovTro(e.target.value);
                                    setEditMovErro(null);
                                  }}
                                />
                              </label>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                              {data.patrulhas.map((p) => (
                                <label key={p.id} className="block text-xs">
                                  Ajuste {p.nome}
                                  <input
                                    required
                                    inputMode="decimal"
                                    className={`${inputCls} mt-1 text-sm`}
                                    value={editMovPatMap[p.id] ?? "0,00"}
                                    onChange={(e) => {
                                      setEditMovPatMap((prev) => ({
                                        ...prev,
                                        [p.id]: e.target.value,
                                      }));
                                      setEditMovErro(null);
                                    }}
                                  />
                                </label>
                              ))}
                            </div>
                            <label className="block text-xs">
                              Descrição
                              <input
                                className={`${inputCls} mt-1 text-sm`}
                                value={editMovDesc}
                                onChange={(e) => setEditMovDesc(e.target.value)}
                              />
                            </label>
                          </>
                        )}

                        {editMovErro && <p className="text-xs text-destructive">{editMovErro}</p>}

                        <div className="flex gap-2">
                          <Button type="submit" size="sm">
                            <Save className="w-3.5 h-3.5" /> Salvar
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={cancelarEdicaoMovimentacao}
                          >
                            <X className="w-3.5 h-3.5" /> Cancelar
                          </Button>
                        </div>
                      </form>
                    </li>
                  );
                }

                return (
                  <li key={m.id} className="py-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-medium">
                        {m.tipo === "entrada" ? (
                          <span className="text-primary font-semibold">
                            + {fmtBRL(m.valorCentavos)}
                          </span>
                        ) : m.tipo === "retirada" ? (
                          <span className="text-destructive font-semibold">
                            - {fmtBRL(m.valorCentavos)}
                          </span>
                        ) : (
                          <span className="text-foreground font-semibold">Ajuste</span>
                        )}{" "}
                        · {m.descricao}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {descreverMovimentacao(m)} · {fmtData(m.created_at)}
                      </div>
                    </div>
                    <div className="flex items-center shrink-0">
                      <button
                        type="button"
                        onClick={() => iniciarEdicaoMovimentacao(m)}
                        className="p-1.5 text-muted-foreground hover:text-primary"
                        aria-label="Editar movimentação"
                        title="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            confirm("Remover esta movimentação do histórico e recalcular os saldos?")
                          ) {
                            deleteMovimentacaoCaixa(m.id);
                          }
                        }}
                        className="p-1.5 text-muted-foreground hover:text-destructive"
                        aria-label="Remover movimentação"
                        title="Remover"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            {totalPaginas > 1 && (
              <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                <span>
                  Página {paginaAtual} de {totalPaginas}
                </span>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={paginaAtual <= 1}
                    onClick={() => setPagina((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={paginaAtual >= totalPaginas}
                    onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
