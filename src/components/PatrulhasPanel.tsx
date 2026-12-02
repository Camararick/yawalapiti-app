import { useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Settings2,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DateInput } from "@/components/ui/date-input";
import { dataISOEmBrasilia, dataLocal, fmtData } from "@/lib/data-format";
import { useLocalStore, type TarefaItem } from "@/lib/local-store";

const inputCls = "w-full border rounded-md px-3 py-2 text-base bg-background";

export function PatrulhasPanel() {
  const {
    data,
    addPatrulha,
    renamePatrulha,
    deletePatrulha,
    saveTarefa,
    deleteTarefa,
    toggleTarefaConcluida,
    addAjustePontuacao,
    deleteAjustePontuacao,
    resetPontuacoes,
  } = useLocalStore();

  const [gerenciarPatrulhas, setGerenciarPatrulhas] = useState(false);
  const [novaPatrulhaNome, setNovaPatrulhaNome] = useState("");
  const [editandoPatrulhaId, setEditandoPatrulhaId] = useState<string | null>(null);
  const [editandoPatrulhaNome, setEditandoPatrulhaNome] = useState("");

  // Ajuste manual de pontos
  const [ajustePatrulhaId, setAjustePatrulhaId] = useState<string>(data.patrulhas[0]?.id ?? "");
  const [ajusteOperacao, setAjusteOperacao] = useState<"somar" | "subtrair">("somar");
  const [ajustePontos, setAjustePontos] = useState<number>(10);
  const [ajusteMotivo, setAjusteMotivo] = useState("");
  const [ajusteErro, setAjusteErro] = useState<string | null>(null);
  const [ajustePagina, setAjustePagina] = useState(1);

  // Tarefas
  const [mostrarFormTarefa, setMostrarFormTarefa] = useState(false);
  const [tarefaEditandoId, setTarefaEditandoId] = useState<string | null>(null);
  const [tarefaForm, setTarefaForm] = useState({
    titulo: "",
    descricao: "",
    prazo: "",
    pontos: 10,
    pontuada: true,
    patrulhaId: "todas",
  });

  const patrulhaSelecionadaValida = data.patrulhas.some((p) => p.id === ajustePatrulhaId)
    ? ajustePatrulhaId
    : (data.patrulhas[0]?.id ?? "");

  // Calcula saldo total por patrulha (tarefas concluídas + ajustes manuais)
  const saldos = useMemo(() => {
    const mapa: Record<string, number> = {};
    for (const p of data.patrulhas) mapa[p.id] = 0;

    for (const t of data.tarefas) {
      if (!t.pontuada || t.pontos <= 0) continue;
      for (const pid of t.concluidasPor) {
        if (pid in mapa) mapa[pid] += t.pontos;
      }
    }
    for (const a of data.ajustesPontuacao) {
      if (a.patrulhaId in mapa) mapa[a.patrulhaId] += a.pontos;
    }
    return data.patrulhas
      .map((p) => ({ patrulha: p, pontos: Math.max(0, mapa[p.id] ?? 0) }))
      .sort((a, b) => b.pontos - a.pontos || a.patrulha.nome.localeCompare(b.patrulha.nome, "pt-BR"));
  }, [data.patrulhas, data.tarefas, data.ajustesPontuacao]);

  const saldoAtualAjuste =
    saldos.find((s) => s.patrulha.id === patrulhaSelecionadaValida)?.pontos ?? 0;

  const nomePatrulha = (id: string | null) =>
    id ? (data.patrulhas.find((p) => p.id === id)?.nome ?? "Patrulha removida") : "Todas as patrulhas";

  const totalPaginas = Math.max(1, Math.ceil(data.ajustesPontuacao.length / 5));
  const paginaAtual = Math.min(ajustePagina, totalPaginas);
  const ajustesVisiveis = data.ajustesPontuacao.slice((paginaAtual - 1) * 5, paginaAtual * 5);

  function registrarAjuste(e: React.FormEvent) {
    e.preventDefault();
    setAjusteErro(null);
    if (!patrulhaSelecionadaValida) return setAjusteErro("Selecione uma patrulha.");
    if (ajustePontos <= 0) return setAjusteErro("Informe uma pontuação maior que zero.");
    if (!ajusteMotivo.trim()) return setAjusteErro("Informe o motivo do ajuste.");
    if (ajusteOperacao === "subtrair" && ajustePontos > saldoAtualAjuste) {
      return setAjusteErro(
        `A patrulha tem ${saldoAtualAjuste} pontos disponíveis. Não é possível remover ${ajustePontos}.`,
      );
    }
    addAjustePontuacao(
      patrulhaSelecionadaValida,
      ajusteOperacao === "somar" ? ajustePontos : -ajustePontos,
      ajusteMotivo.trim(),
    );
    setAjusteMotivo("");
    setAjustePontos(10);
    setAjustePagina(1);
  }

  function limparTarefaForm() {
    setTarefaForm({
      titulo: "",
      descricao: "",
      prazo: "",
      pontos: 10,
      pontuada: true,
      patrulhaId: "todas",
    });
    setTarefaEditandoId(null);
  }

  function salvarTarefaForm(e: React.FormEvent) {
    e.preventDefault();
    if (!tarefaForm.titulo.trim()) return;
    saveTarefa({
      id: tarefaEditandoId ?? undefined,
      titulo: tarefaForm.titulo.trim(),
      descricao: tarefaForm.descricao.trim(),
      prazo: tarefaForm.prazo || dataISOEmBrasilia(),
      pontos: tarefaForm.pontuada ? Math.max(0, Number(tarefaForm.pontos) || 0) : 0,
      pontuada: tarefaForm.pontuada,
      patrulhaId: tarefaForm.patrulhaId === "todas" ? null : tarefaForm.patrulhaId,
    });
    limparTarefaForm();
    setMostrarFormTarefa(false);
  }

  function editarTarefa(t: TarefaItem) {
    setTarefaEditandoId(t.id);
    setTarefaForm({
      titulo: t.titulo,
      descricao: t.descricao,
      prazo: t.prazo,
      pontos: t.pontos,
      pontuada: t.pontuada,
      patrulhaId: t.patrulhaId ?? "todas",
    });
    setMostrarFormTarefa(true);
  }

  function reiniciarTudo() {
    if (
      !confirm(
        "Reiniciar todas as pontuações? Isso apagará todas as tarefas e ajustes de pontos das patrulhas.",
      )
    ) {
      return;
    }
    resetPontuacoes();
    setAjustePagina(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-primary flex items-center gap-2">
            <Trophy className="w-6 h-6" /> Patrulhas e Pontuações
          </h1>
          <p className="text-xs text-muted-foreground">
            Placar, ajustes de pontos, tarefas e edição das patrulhas
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={gerenciarPatrulhas ? "default" : "outline"}
            onClick={() => setGerenciarPatrulhas((v) => !v)}
          >
            <Settings2 className="w-4 h-4" /> Patrulhas
          </Button>
          {(data.tarefas.length > 0 || data.ajustesPontuacao.length > 0) && (
            <Button size="sm" variant="outline" onClick={reiniciarTudo}>
              <RotateCcw className="w-4 h-4" /> Zerar
            </Button>
          )}
        </div>
      </div>

      {/* Gerenciador de patrulhas (editar nome, adicionar, remover) */}
      {gerenciarPatrulhas && (
        <section className="bg-card border rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg text-primary">Gerenciar patrulhas</h2>
            <button
              type="button"
              onClick={() => setGerenciarPatrulhas(false)}
              className="p-1 text-muted-foreground hover:text-foreground"
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <ul className="divide-y">
            {data.patrulhas.map((p) => {
              const editando = editandoPatrulhaId === p.id;
              return (
                <li key={p.id} className="py-2 flex items-center justify-between gap-2">
                  {editando ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        renamePatrulha(p.id, editandoPatrulhaNome);
                        setEditandoPatrulhaId(null);
                      }}
                      className="flex items-center gap-2 flex-1"
                    >
                      <input
                        autoFocus
                        className="flex-1 border rounded-md px-2.5 py-1 text-sm bg-background"
                        value={editandoPatrulhaNome}
                        onChange={(e) => setEditandoPatrulhaNome(e.target.value)}
                      />
                      <Button type="submit" size="sm">
                        Salvar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setEditandoPatrulhaId(null)}
                      >
                        Cancelar
                      </Button>
                    </form>
                  ) : (
                    <>
                      <span className="text-sm font-medium">{p.nome}</span>
                      <div className="flex items-center">
                        <button
                          type="button"
                          onClick={() => {
                            setEditandoPatrulhaId(p.id);
                            setEditandoPatrulhaNome(p.nome);
                          }}
                          className="p-1.5 text-muted-foreground hover:text-primary"
                          aria-label={`Renomear ${p.nome}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {data.patrulhas.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                confirm(
                                  `Remover a patrulha "${p.nome}"? Os jovens dela ficarão como "Sem patrulha".`,
                                )
                              ) {
                                deletePatrulha(p.id);
                              }
                            }}
                            className="p-1.5 text-muted-foreground hover:text-destructive"
                            aria-label={`Remover ${p.nome}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!novaPatrulhaNome.trim()) return;
              addPatrulha(novaPatrulhaNome);
              setNovaPatrulhaNome("");
            }}
            className="flex gap-2 pt-2 border-t"
          >
            <input
              type="text"
              placeholder="Nome da nova patrulha..."
              className="flex-1 border rounded-md px-3 py-1.5 text-sm bg-background"
              value={novaPatrulhaNome}
              onChange={(e) => setNovaPatrulhaNome(e.target.value)}
            />
            <Button type="submit" size="sm">
              <Plus className="w-4 h-4" /> Adicionar
            </Button>
          </form>
        </section>
      )}

      {/* Placar */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {saldos.map(({ patrulha, pontos }, idx) => (
          <div
            key={patrulha.id}
            className={`bg-card border rounded-lg p-3.5 text-center space-y-1 ${
              idx === 0 && pontos > 0 ? "ring-2 ring-primary/60" : ""
            }`}
          >
            <div className="text-xs text-muted-foreground font-medium">#{idx + 1}</div>
            <div className="font-serif text-base font-semibold text-primary truncate">
              {patrulha.nome}
            </div>
            <div className="text-2xl font-bold">{pontos}</div>
            <div className="text-[11px] text-muted-foreground">pontos</div>
          </div>
        ))}
      </section>

      {/* Ajuste manual de pontos */}
      <section className="bg-card border rounded-lg p-4 space-y-4">
        <h2 className="font-serif text-lg text-primary">Ajustar pontuação</h2>
        <form onSubmit={registrarAjuste} className="space-y-3">
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="block text-sm">
              Patrulha
              <select
                className={`${inputCls} mt-1`}
                value={patrulhaSelecionadaValida}
                onChange={(e) => setAjustePatrulhaId(e.target.value)}
              >
                {data.patrulhas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
            </label>
            <div className="text-sm">
              Operação
              <div className="grid grid-cols-2 gap-1.5 mt-1">
                <button
                  type="button"
                  onClick={() => setAjusteOperacao("somar")}
                  className={`py-2 px-2 rounded-md border text-sm font-medium flex items-center justify-center gap-1 ${
                    ajusteOperacao === "somar"
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background hover:bg-muted"
                  }`}
                >
                  <Plus className="w-4 h-4" /> Somar
                </button>
                <button
                  type="button"
                  onClick={() => setAjusteOperacao("subtrair")}
                  className={`py-2 px-2 rounded-md border text-sm font-medium flex items-center justify-center gap-1 ${
                    ajusteOperacao === "subtrair"
                      ? "bg-destructive text-destructive-foreground border-destructive"
                      : "bg-background hover:bg-muted"
                  }`}
                >
                  <Minus className="w-4 h-4" /> Retirar
                </button>
              </div>
            </div>
            <label className="block text-sm">
              Pontos
              <input
                type="number"
                min={1}
                className={`${inputCls} mt-1`}
                value={ajustePontos}
                onChange={(e) => setAjustePontos(Math.max(1, Number(e.target.value) || 1))}
              />
            </label>
          </div>
          <label className="block text-sm">
            Motivo *
            <input
              required
              className={`${inputCls} mt-1`}
              placeholder="Ex.: Melhor canto de patrulha, pontualidade, jogo..."
              value={ajusteMotivo}
              onChange={(e) => setAjusteMotivo(e.target.value)}
            />
          </label>
          {ajusteErro && <p className="text-sm text-destructive">{ajusteErro}</p>}
          <Button type="submit" size="sm">
            Registrar ajuste
          </Button>
        </form>

        {data.ajustesPontuacao.length > 0 && (
          <div className="pt-3 border-t space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground">Histórico de ajustes</h3>
            <ul className="divide-y text-sm">
              {ajustesVisiveis.map((a) => (
                <li key={a.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium">
                      <span
                        className={
                          a.pontos >= 0 ? "text-primary font-semibold" : "text-destructive font-semibold"
                        }
                      >
                        {a.pontos > 0 ? `+${a.pontos}` : a.pontos} pts
                      </span>{" "}
                      · {nomePatrulha(a.patrulhaId)}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {a.motivo} · {fmtData(a.created_at)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm("Remover este ajuste de pontuação?")) {
                        deleteAjustePontuacao(a.id);
                      }
                    }}
                    className="p-1.5 text-muted-foreground hover:text-destructive shrink-0"
                    aria-label="Remover ajuste"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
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
                    onClick={() => setAjustePagina((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={paginaAtual >= totalPaginas}
                    onClick={() => setAjustePagina((p) => Math.min(totalPaginas, p + 1))}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Tarefas / Desafios */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-lg text-primary flex items-center gap-2">
            <ClipboardList className="w-5 h-5" /> Tarefas das Patrulhas
          </h2>
          <Button
            size="sm"
            variant={mostrarFormTarefa ? "outline" : "default"}
            onClick={() => {
              if (mostrarFormTarefa) {
                limparTarefaForm();
                setMostrarFormTarefa(false);
              } else {
                limparTarefaForm();
                setMostrarFormTarefa(true);
              }
            }}
          >
            {mostrarFormTarefa ? (
              <>
                <X className="w-4 h-4" /> Fechar
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" /> Nova tarefa
              </>
            )}
          </Button>
        </div>

        {mostrarFormTarefa && (
          <form onSubmit={salvarTarefaForm} className="bg-card border rounded-lg p-4 space-y-3">
            <label className="block text-sm">
              Título *
              <input
                required
                className={`${inputCls} mt-1`}
                placeholder="Ex.: Montar pioneiria de entrada"
                value={tarefaForm.titulo}
                onChange={(e) => setTarefaForm((f) => ({ ...f, titulo: e.target.value }))}
              />
            </label>
            <label className="block text-sm">
              Descrição
              <textarea
                rows={2}
                className={`${inputCls} mt-1`}
                value={tarefaForm.descricao}
                onChange={(e) => setTarefaForm((f) => ({ ...f, descricao: e.target.value }))}
              />
            </label>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="text-sm">
                Prazo
                <DateInput
                  className={`${inputCls} mt-1`}
                  value={tarefaForm.prazo}
                  onChange={(v) => setTarefaForm((f) => ({ ...f, prazo: v }))}
                />
              </div>
              <label className="block text-sm">
                Público
                <select
                  className={`${inputCls} mt-1`}
                  value={tarefaForm.patrulhaId}
                  onChange={(e) => setTarefaForm((f) => ({ ...f, patrulhaId: e.target.value }))}
                >
                  <option value="todas">Todas as patrulhas</option>
                  {data.patrulhas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                Pontos
                <input
                  type="number"
                  min={0}
                  disabled={!tarefaForm.pontuada}
                  className={`${inputCls} mt-1`}
                  value={tarefaForm.pontos}
                  onChange={(e) =>
                    setTarefaForm((f) => ({ ...f, pontos: Math.max(0, Number(e.target.value) || 0) }))
                  }
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={tarefaForm.pontuada}
                onChange={(e) => setTarefaForm((f) => ({ ...f, pontuada: e.target.checked }))}
              />
              Tarefa vale pontos no placar
            </label>
            <div className="flex gap-2">
              <Button type="submit" size="sm">
                {tarefaEditandoId ? "Salvar tarefa" : "Criar tarefa"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  limparTarefaForm();
                  setMostrarFormTarefa(false);
                }}
              >
                Cancelar
              </Button>
            </div>
          </form>
        )}

        {data.tarefas.length === 0 ? (
          <p className="text-sm text-muted-foreground bg-card border rounded-lg p-4 text-center">
            Nenhuma tarefa cadastrada.
          </p>
        ) : (
          <ul className="space-y-3">
            {data.tarefas.map((t) => {
              const alvo = t.patrulhaId
                ? data.patrulhas.filter((p) => p.id === t.patrulhaId)
                : data.patrulhas;
              return (
                <li key={t.id} className="bg-card border rounded-lg p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold">{t.titulo}</div>
                      <div className="text-xs text-muted-foreground">
                        Prazo: {fmtData(dataLocal(t.prazo))} · {nomePatrulha(t.patrulhaId)}
                        {t.pontuada && t.pontos > 0 ? ` · ${t.pontos} pts` : ""}
                      </div>
                      {t.descricao && (
                        <p className="text-sm text-foreground/90 mt-1">{t.descricao}</p>
                      )}
                    </div>
                    <div className="flex shrink-0">
                      <button
                        type="button"
                        onClick={() => editarTarefa(t)}
                        className="p-1.5 text-muted-foreground hover:text-primary"
                        aria-label="Editar tarefa"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm("Excluir esta tarefa?")) deleteTarefa(t.id);
                        }}
                        className="p-1.5 text-muted-foreground hover:text-destructive"
                        aria-label="Excluir tarefa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="pt-2 border-t">
                    <div className="text-xs text-muted-foreground mb-1.5">
                      Marcar patrulhas que concluíram:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {alvo.map((p) => {
                        const ok = t.concluidasPor.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => toggleTarefaConcluida(t.id, p.id)}
                            className={`px-2.5 py-1 rounded-full text-xs font-medium border flex items-center gap-1 transition-colors ${
                              ok
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-background hover:bg-muted"
                            }`}
                          >
                            {ok && <Check className="w-3 h-3" />}
                            {p.nome}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
