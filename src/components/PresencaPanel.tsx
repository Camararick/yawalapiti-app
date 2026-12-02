import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ClipboardCheck,
  History,
  Pencil,
  Plus,
  Save,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DateInput } from "@/components/ui/date-input";
import { dataISOEmBrasilia, dataLocal, fmtData } from "@/lib/data-format";
import { useLocalStore, type JovemItem } from "@/lib/local-store";

const inputCls = "w-full border rounded-md px-3 py-2 text-base bg-background";

function proximoSabadoISO(): string {
  const hoje = dataLocal(dataISOEmBrasilia());
  const dow = hoje.getUTCDay();
  const delta = (6 - dow + 7) % 7;
  hoje.setUTCDate(hoje.getUTCDate() + delta);
  return hoje.toISOString().slice(0, 10);
}

type SubAba = "chamada" | "historico" | "jovens";

export function PresencaPanel() {
  const {
    data,
    addJovem,
    updateJovem,
    deleteJovem,
    saveChamada,
    deleteChamada,
    clearChamadas,
  } = useLocalStore();

  const [subAba, setSubAba] = useState<SubAba>("chamada");
  const [dataSelecionada, setDataSelecionada] = useState<string>(proximoSabadoISO());
  const [rascunho, setRascunho] = useState<Record<string, boolean>>({});
  const [salvoMsg, setSalvoMsg] = useState<string | null>(null);

  // Estado do cadastro de jovens
  const [jovemNome, setJovemNome] = useState("");
  const [jovemPatrulha, setJovemPatrulha] = useState<string>(data.patrulhas[0]?.id ?? "");
  const [editandoJovemId, setEditandoJovemId] = useState<string | null>(null);

  useEffect(() => {
    const existente = data.chamadas[dataSelecionada] ?? {};
    const inicial: Record<string, boolean> = {};
    for (const j of data.jovens) {
      inicial[j.id] = Boolean(existente[j.id]);
    }
    setRascunho(inicial);
    setSalvoMsg(null);
  }, [dataSelecionada, data.chamadas, data.jovens]);

  const jovensOrdenados = useMemo(
    () => [...data.jovens].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    [data.jovens],
  );

  const grupos = useMemo(() => {
    const lista = [
      ...data.patrulhas.map((p) => ({
        key: p.id,
        label: p.nome,
        jovens: jovensOrdenados.filter((j) => j.patrulhaId === p.id),
      })),
      {
        key: "sem-patrulha",
        label: "Sem patrulha",
        jovens: jovensOrdenados.filter(
          (j) => !j.patrulhaId || !data.patrulhas.some((p) => p.id === j.patrulhaId),
        ),
      },
    ];
    return lista.filter((g) => g.jovens.length > 0);
  }, [data.patrulhas, jovensOrdenados]);

  const totalPresentes = jovensOrdenados.filter((j) => rascunho[j.id]).length;
  const chamadaJaSalva = Boolean(data.chamadas[dataSelecionada]);

  function toggleJovem(id: string) {
    setSalvoMsg(null);
    setRascunho((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function marcarGrupo(ids: string[], presente: boolean) {
    setSalvoMsg(null);
    setRascunho((prev) => {
      const next = { ...prev };
      for (const id of ids) next[id] = presente;
      return next;
    });
  }

  function salvarAtual() {
    if (!dataSelecionada) return;
    saveChamada(dataSelecionada, rascunho);
    setSalvoMsg(`Chamada de ${fmtData(dataLocal(dataSelecionada))} salva!`);
  }

  function salvarJovemForm(e: React.FormEvent) {
    e.preventDefault();
    if (!jovemNome.trim()) return;
    const patId = jovemPatrulha || null;
    if (editandoJovemId) {
      updateJovem(editandoJovemId, jovemNome, patId);
      setEditandoJovemId(null);
    } else {
      addJovem(jovemNome, patId);
    }
    setJovemNome("");
  }

  function iniciarEdicaoJovem(j: JovemItem) {
    setEditandoJovemId(j.id);
    setJovemNome(j.nome);
    setJovemPatrulha(j.patrulhaId ?? "");
  }

  const datasSalvas = useMemo(
    () => Object.keys(data.chamadas).sort((a, b) => b.localeCompare(a)),
    [data.chamadas],
  );

  const resumoPorJovem = useMemo(() => {
    const totalChamadas = datasSalvas.length;
    return jovensOrdenados.map((j) => {
      let presencas = 0;
      for (const dt of datasSalvas) {
        if (data.chamadas[dt]?.[j.id]) presencas += 1;
      }
      const patrulhaNome =
        data.patrulhas.find((p) => p.id === j.patrulhaId)?.nome ?? "Sem patrulha";
      const pct = totalChamadas > 0 ? Math.round((presencas / totalChamadas) * 100) : 0;
      return { jovem: j, patrulhaNome, presencas, totalChamadas, pct };
    });
  }, [datasSalvas, jovensOrdenados, data.chamadas, data.patrulhas]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl text-primary flex items-center gap-2">
          <ClipboardCheck className="w-6 h-6" /> Lista de Presença
        </h1>
        <p className="text-xs text-muted-foreground">
          Chamada por patrulha, histórico e cadastro de jovens
        </p>
      </div>

      {/* Sub-abas */}
      <div className="grid grid-cols-3 gap-1.5 bg-muted p-1 rounded-lg">
        {(
          [
            { id: "chamada", label: "Chamada", icon: ClipboardCheck },
            { id: "historico", label: "Histórico", icon: History },
            { id: "jovens", label: `Jovens (${data.jovens.length})`, icon: Users },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subAba === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubAba(tab.id)}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs sm:text-sm font-medium transition-colors ${
                active
                  ? "bg-background text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {subAba === "chamada" && (
        <div className="space-y-4">
          <div className="bg-card border rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex-1 min-w-[180px] text-sm">
                <span className="font-medium">Data da chamada</span>
                <DateInput
                  className={`${inputCls} mt-1`}
                  value={dataSelecionada}
                  onChange={setDataSelecionada}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDataSelecionada(proximoSabadoISO())}
              >
                Próximo sábado
              </Button>
            </div>

            {data.jovens.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm pt-1 border-t">
                <span className="text-muted-foreground">
                  Presentes:{" "}
                  <strong className="text-foreground">
                    {totalPresentes} / {data.jovens.length}
                  </strong>
                  {chamadaJaSalva && (
                    <span className="ml-2 text-xs text-primary font-medium">(salva)</span>
                  )}
                </span>
                <Button type="button" size="sm" onClick={salvarAtual}>
                  <Save className="w-4 h-4" /> Salvar chamada
                </Button>
              </div>
            )}
            {salvoMsg && <p className="text-sm text-primary font-medium">{salvoMsg}</p>}
          </div>

          {data.jovens.length === 0 ? (
            <div className="bg-card border rounded-lg p-6 text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                Nenhum jovem cadastrado ainda. Cadastre os jovens da tropa para fazer a chamada.
              </p>
              <Button size="sm" onClick={() => setSubAba("jovens")}>
                <UserPlus className="w-4 h-4" /> Cadastrar jovens
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {grupos.map((grupo) => {
                const ids = grupo.jovens.map((j) => j.id);
                const todosPresentes = ids.every((id) => rascunho[id]);
                const qtdGrupo = ids.filter((id) => rascunho[id]).length;
                return (
                  <div key={grupo.key} className="bg-card border rounded-lg overflow-hidden">
                    <div className="bg-muted/50 px-4 py-2.5 flex items-center justify-between border-b">
                      <div className="font-serif font-semibold text-primary">
                        {grupo.label}{" "}
                        <span className="font-sans text-xs text-muted-foreground font-normal">
                          ({qtdGrupo}/{ids.length})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => marcarGrupo(ids, !todosPresentes)}
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        {todosPresentes ? "Desmarcar todos" : "Marcar todos"}
                      </button>
                    </div>
                    <ul className="divide-y">
                      {grupo.jovens.map((jovem) => {
                        const presente = Boolean(rascunho[jovem.id]);
                        return (
                          <li key={jovem.id}>
                            <button
                              type="button"
                              onClick={() => toggleJovem(jovem.id)}
                              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-muted/30 transition-colors"
                            >
                              <span className="text-sm font-medium">{jovem.nome}</span>
                              <span
                                className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                  presente
                                    ? "bg-primary border-primary text-primary-foreground"
                                    : "border-input bg-background"
                                }`}
                              >
                                {presente && <Check className="w-4 h-4" />}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}

              <Button type="button" className="w-full" onClick={salvarAtual}>
                <Save className="w-4 h-4" /> Salvar chamada de{" "}
                {fmtData(dataLocal(dataSelecionada))}
              </Button>
            </div>
          )}
        </div>
      )}

      {subAba === "historico" && (
        <div className="space-y-5">
          <section className="bg-card border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-lg text-primary">
                Chamadas registradas ({datasSalvas.length})
              </h2>
              {datasSalvas.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (confirm("Apagar todo o histórico de chamadas?")) clearChamadas();
                  }}
                >
                  <Trash2 className="w-4 h-4" /> Limpar tudo
                </Button>
              )}
            </div>
            {datasSalvas.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma chamada salva ainda.</p>
            ) : (
              <ul className="divide-y">
                {datasSalvas.map((dt) => {
                  const mapa = data.chamadas[dt] ?? {};
                  const presentes = Object.values(mapa).filter(Boolean).length;
                  return (
                    <li
                      key={dt}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setDataSelecionada(dt);
                          setSubAba("chamada");
                        }}
                        className="text-left hover:underline"
                      >
                        <div className="font-medium">{fmtData(dataLocal(dt))}</div>
                        <div className="text-xs text-muted-foreground">
                          {presentes} presente{presentes === 1 ? "" : "s"}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Apagar chamada de ${fmtData(dataLocal(dt))}?`)) {
                            deleteChamada(dt);
                          }
                        }}
                        className="p-2 text-muted-foreground hover:text-destructive"
                        aria-label="Apagar chamada"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {resumoPorJovem.length > 0 && datasSalvas.length > 0 && (
            <section className="bg-card border rounded-lg p-4 space-y-3">
              <h2 className="font-serif text-lg text-primary">Frequência por jovem</h2>
              <ul className="divide-y text-sm">
                {resumoPorJovem.map(({ jovem, patrulhaNome, presencas, totalChamadas, pct }) => (
                  <li key={jovem.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{jovem.nome}</div>
                      <div className="text-xs text-muted-foreground">{patrulhaNome}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-semibold text-primary">{pct}%</div>
                      <div className="text-xs text-muted-foreground">
                        {presencas}/{totalChamadas}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {subAba === "jovens" && (
        <div className="space-y-4">
          <form onSubmit={salvarJovemForm} className="bg-card border rounded-lg p-4 space-y-3">
            <h2 className="font-serif text-lg text-primary">
              {editandoJovemId ? "Editar jovem" : "Adicionar jovem"}
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block text-sm">
                Nome completo *
                <input
                  required
                  className={`${inputCls} mt-1`}
                  placeholder="Nome do jovem"
                  value={jovemNome}
                  onChange={(e) => setJovemNome(e.target.value)}
                />
              </label>
              <label className="block text-sm">
                Patrulha
                <select
                  className={`${inputCls} mt-1`}
                  value={jovemPatrulha}
                  onChange={(e) => setJovemPatrulha(e.target.value)}
                >
                  <option value="">Sem patrulha</option>
                  {data.patrulhas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm">
                {editandoJovemId ? (
                  <>
                    <Save className="w-4 h-4" /> Salvar
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" /> Adicionar
                  </>
                )}
              </Button>
              {editandoJovemId && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditandoJovemId(null);
                    setJovemNome("");
                  }}
                >
                  <X className="w-4 h-4" /> Cancelar
                </Button>
              )}
            </div>
          </form>

          {jovensOrdenados.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Nenhum jovem cadastrado.
            </p>
          ) : (
            <div className="space-y-4">
              {grupos.map((grupo) => (
                <div key={grupo.key} className="bg-card border rounded-lg overflow-hidden">
                  <div className="bg-muted/50 px-4 py-2.5 flex items-center justify-between border-b">
                    <div className="font-serif font-semibold text-primary">
                      {grupo.label}{" "}
                      <span className="font-sans text-xs text-muted-foreground font-normal">
                        ({grupo.jovens.length})
                      </span>
                    </div>
                  </div>
                  <div className="divide-y">
                    {grupo.jovens.map((j) => (
                      <div
                        key={j.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-2 text-sm"
                      >
                        <div className="min-w-0 font-medium truncate">{j.nome}</div>
                        <div className="flex items-center shrink-0">
                          <button
                            type="button"
                            onClick={() => iniciarEdicaoJovem(j)}
                            className="p-2 text-muted-foreground hover:text-primary"
                            aria-label="Editar jovem"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Remover ${j.nome} da lista de jovens?`)) {
                                deleteJovem(j.id);
                              }
                            }}
                            className="p-2 text-muted-foreground hover:text-destructive"
                            aria-label="Remover jovem"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
