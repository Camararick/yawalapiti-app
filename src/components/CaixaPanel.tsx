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
  useLocalStore,
  type CaixaDestino,
  type MovimentacaoCaixaItem,
} from "@/lib/local-store";

const inputCls = "w-full border rounded-md px-3 py-2 text-base bg-background";

const ROTULO_CAIXA: Record<CaixaDestino, string> = {
  escotistas: "Escotistas",
  tropa: "Tropa",
  patrulhas: "Patrulhas",
};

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

export function CaixaPanel() {
  const {
    data,
    addEntradaCaixa,
    addRetiradaCaixa,
    setSaldosCaixa,
    updateMovimentacaoCaixa,
    deleteMovimentacaoCaixa,
  } = useLocalStore();

  const [modo, setModo] = useState<"entrada" | "retirada">("entrada");
  const [valorEntrada, setValorEntrada] = useState("");
  const [descricaoEntrada, setDescricaoEntrada] = useState("");
  const [destinoRetirada, setDestinoRetirada] = useState<CaixaDestino>("tropa");
  const [valorRetirada, setValorRetirada] = useState("");
  const [descricaoRetirada, setDescricaoRetirada] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pagina, setPagina] = useState(1);

  // Edição personalizada dos saldos dos 3 caixas
  const [editandoSaldos, setEditandoSaldos] = useState(false);
  const [editEscotistas, setEditEscotistas] = useState("");
  const [editTropa, setEditTropa] = useState("");
  const [editPatrulhas, setEditPatrulhas] = useState("");
  const [editMotivo, setEditMotivo] = useState("");
  const [editErro, setEditErro] = useState<string | null>(null);

  // Edição inline de um lançamento já feito
  const [editMovId, setEditMovId] = useState<string | null>(null);
  const [editMovTipo, setEditMovTipo] = useState<"entrada" | "retirada" | "ajuste">("entrada");
  const [editMovValor, setEditMovValor] = useState("");
  const [editMovDestino, setEditMovDestino] = useState<CaixaDestino>("tropa");
  const [editMovEsc, setEditMovEsc] = useState("");
  const [editMovTro, setEditMovTro] = useState("");
  const [editMovPat, setEditMovPat] = useState("");
  const [editMovDesc, setEditMovDesc] = useState("");
  const [editMovErro, setEditMovErro] = useState<string | null>(null);

  const saldos = useMemo(() => {
    let escotistas = 0;
    let tropa = 0;
    let patrulhas = 0;
    for (const m of data.caixaMovimentacoes) {
      escotistas += m.escotistasCentavos;
      tropa += m.tropaCentavos;
      patrulhas += m.patrulhasCentavos;
    }
    return {
      escotistas,
      tropa,
      patrulhas,
      total: escotistas + tropa + patrulhas,
    };
  }, [data.caixaMovimentacoes]);

  function abrirEdicaoSaldos() {
    setEditEscotistas(centavosParaInput(saldos.escotistas));
    setEditTropa(centavosParaInput(saldos.tropa));
    setEditPatrulhas(centavosParaInput(saldos.patrulhas));
    setEditMotivo("");
    setEditErro(null);
    setEditandoSaldos(true);
  }

  function salvarSaldosEditados(e: React.FormEvent) {
    e.preventDefault();
    setEditErro(null);
    const esc = parseValorParaCentavos(editEscotistas, true);
    const tro = parseValorParaCentavos(editTropa, true);
    const pat = parseValorParaCentavos(editPatrulhas, true);
    if (esc === null || tro === null || pat === null) {
      return setEditErro("Informe valores válidos (zero ou maiores, ex.: 150,00).");
    }
    setSaldosCaixa(
      { escotistasCentavos: esc, tropaCentavos: tro, patrulhasCentavos: pat },
      editMotivo,
    );
    setEditandoSaldos(false);
    setPagina(1);
  }

  function iniciarEdicaoMovimentacao(m: MovimentacaoCaixaItem) {
    setEditMovId(m.id);
    setEditMovTipo(m.tipo);
    setEditMovValor(centavosParaInput(m.valorCentavos));
    setEditMovDestino(m.destino ?? "tropa");
    setEditMovEsc(centavosParaInput(m.escotistasCentavos));
    setEditMovTro(centavosParaInput(m.tropaCentavos));
    setEditMovPat(centavosParaInput(m.patrulhasCentavos));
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
      // Saldo disponível no caixa escolhido desconsiderando o valor original desta retirada
      const saldoSemOriginal =
        saldos[editMovDestino] -
        (editMovDestino === "escotistas"
          ? original.escotistasCentavos
          : editMovDestino === "tropa"
            ? original.tropaCentavos
            : original.patrulhasCentavos);
      if (centavos > saldoSemOriginal) {
        return setEditMovErro(
          `Saldo insuficiente em ${ROTULO_CAIXA[editMovDestino]} (disponível: ${fmtBRL(saldoSemOriginal)}).`,
        );
      }
      updateMovimentacaoCaixa(original.id, {
        tipo: "retirada",
        destino: editMovDestino,
        valorCentavos: centavos,
        descricao: editMovDesc,
      });
      setEditMovId(null);
      return;
    }

    const esc = parseValorParaCentavos(editMovEsc, true, true);
    const tro = parseValorParaCentavos(editMovTro, true, true);
    const pat = parseValorParaCentavos(editMovPat, true, true);
    if (esc === null || tro === null || pat === null) {
      return setEditMovErro("Informe valores válidos para os ajustes (ex.: 50,00 ou -10,00).");
    }
    updateMovimentacaoCaixa(original.id, {
      tipo: "ajuste",
      escotistasCentavos: esc,
      tropaCentavos: tro,
      patrulhasCentavos: pat,
      descricao: editMovDesc,
    });
    setEditMovId(null);
  }

  const centavosEntradaPreview = parseValorParaCentavos(valorEntrada);
  const previaDistribuicao = centavosEntradaPreview
    ? distribuirEntradaCaixa(centavosEntradaPreview)
    : null;

  const centavosEditEntradaPreview =
    editMovId && editMovTipo === "entrada" ? parseValorParaCentavos(editMovValor) : null;
  const previaEditEntrada = centavosEditEntradaPreview
    ? distribuirEntradaCaixa(centavosEditEntradaPreview)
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
    const saldoDisponivel = saldos[destinoRetirada];
    if (centavos > saldoDisponivel) {
      return setErro(
        `Saldo insuficiente em ${ROTULO_CAIXA[destinoRetirada]} (disponível: ${fmtBRL(saldoDisponivel)}).`,
      );
    }
    addRetiradaCaixa(destinoRetirada, centavos, descricaoRetirada);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-primary flex items-center gap-2">
            <Wallet className="w-6 h-6" /> Caixa da Seção
          </h1>
          <p className="text-xs text-muted-foreground">
            Divisão automática: Escotistas (30%), Tropa (40%) e Patrulhas (30%)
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

      {/* Formulário de edição personalizada dos 3 caixas */}
      {editandoSaldos && (
        <form onSubmit={salvarSaldosEditados} className="bg-card border rounded-lg p-4 space-y-3">
          <div>
            <h2 className="font-serif text-lg text-primary">Editar valores dos caixas</h2>
            <p className="text-xs text-muted-foreground">
              Defina manualmente o saldo atual de cada caixa (útil para saldo inicial ou ajustes).
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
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
            <label className="block text-sm">
              Patrulhas (R$)
              <input
                required
                inputMode="decimal"
                className={`${inputCls} mt-1`}
                value={editPatrulhas}
                onChange={(e) => {
                  setEditPatrulhas(e.target.value);
                  setEditErro(null);
                }}
              />
            </label>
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

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          {(
            [
              { id: "escotistas", label: "Escotistas", pct: "30%", valor: saldos.escotistas },
              { id: "tropa", label: "Tropa", pct: "40%", valor: saldos.tropa },
              { id: "patrulhas", label: "Patrulhas", pct: "30%", valor: saldos.patrulhas },
            ] as const
          ).map((item) => (
            <div key={item.id} className="bg-card border rounded-lg p-3 text-center space-y-0.5">
              <div className="font-serif text-sm sm:text-base font-semibold text-primary truncate">
                {item.label}
              </div>
              <div className="text-[11px] text-muted-foreground">{item.pct}</div>
              <div className="text-base sm:text-xl font-bold pt-1">{fmtBRL(item.valor)}</div>
            </div>
          ))}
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
                <div className="grid grid-cols-3 gap-2 pt-0.5 text-muted-foreground">
                  <div>
                    Escotistas (30%):{" "}
                    <strong className="text-foreground block sm:inline">
                      {fmtBRL(previaDistribuicao.escotistasCentavos)}
                    </strong>
                  </div>
                  <div>
                    Tropa (40%):{" "}
                    <strong className="text-foreground block sm:inline">
                      {fmtBRL(previaDistribuicao.tropaCentavos)}
                    </strong>
                  </div>
                  <div>
                    Patrulhas (30%):{" "}
                    <strong className="text-foreground block sm:inline">
                      {fmtBRL(previaDistribuicao.patrulhasCentavos)}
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
                  value={destinoRetirada}
                  onChange={(e) => {
                    setDestinoRetirada(e.target.value as CaixaDestino);
                    setErro(null);
                  }}
                >
                  <option value="escotistas">
                    Escotistas (saldo: {fmtBRL(saldos.escotistas)})
                  </option>
                  <option value="tropa">Tropa (saldo: {fmtBRL(saldos.tropa)})</option>
                  <option value="patrulhas">
                    Patrulhas (saldo: {fmtBRL(saldos.patrulhas)})
                  </option>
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
                                · Patrulhas{" "}
                                <strong className="text-foreground">
                                  {fmtBRL(previaEditEntrada.patrulhasCentavos)}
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
                                  value={editMovDestino}
                                  onChange={(e) => {
                                    setEditMovDestino(e.target.value as CaixaDestino);
                                    setEditMovErro(null);
                                  }}
                                >
                                  <option value="escotistas">Escotistas</option>
                                  <option value="tropa">Tropa</option>
                                  <option value="patrulhas">Patrulhas</option>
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
                            <div className="grid sm:grid-cols-3 gap-2.5">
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
                              <label className="block text-xs">
                                Ajuste Patrulhas (R$)
                                <input
                                  required
                                  inputMode="decimal"
                                  className={`${inputCls} mt-1 text-sm`}
                                  value={editMovPat}
                                  onChange={(e) => {
                                    setEditMovPat(e.target.value);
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
                        {m.tipo === "entrada"
                          ? `Escotistas ${fmtBRL(m.escotistasCentavos)} · Tropa ${fmtBRL(m.tropaCentavos)} · Patrulhas ${fmtBRL(m.patrulhasCentavos)}`
                          : m.tipo === "retirada"
                            ? `Retirado de: ${m.destino ? ROTULO_CAIXA[m.destino] : ""}`
                            : `Escotistas ${fmtBRLDelta(m.escotistasCentavos)} · Tropa ${fmtBRLDelta(m.tropaCentavos)} · Patrulhas ${fmtBRLDelta(m.patrulhasCentavos)}`}
                        {" · "}
                        {fmtData(m.created_at)}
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
