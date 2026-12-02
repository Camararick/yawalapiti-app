import { useMemo, useState } from "react";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  ListChecks,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DateInput } from "@/components/ui/date-input";
import { ExpandableText } from "@/components/ExpandableText";
import {
  dataAtividade,
  dataHoraInputParaISO,
  dataISOEmBrasilia,
  fmtData,
  fmtDataHora,
  fmtDiaSemana,
  fmtHora,
  fmtMesAbrev,
} from "@/lib/data-format";
import { useLocalStore, type AtividadeItem } from "@/lib/local-store";

const inputCls = "w-full border rounded-md px-3 py-2 text-base bg-background";

export function CalendarioPanel() {
  const {
    data,
    saveAtividade,
    deleteAtividade,
    clearAtividades,
    addMaterial,
    toggleMaterial,
    deleteMaterial,
  } = useLocalStore();

  const [mostrarForm, setMostrarForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mostrarPassadas, setMostrarPassadas] = useState(false);
  const [materiaisAbertoId, setMateriaisAbertoId] = useState<string | null>(null);
  const [novoMaterial, setNovoMaterial] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const [form, setForm] = useState({
    titulo: "",
    descricao: "",
    data: "",
    hora: "",
    local: "",
    tipo: "externa" as "externa" | "interna",
    atividadeSede: false,
  });

  function resetForm() {
    setForm({
      titulo: "",
      descricao: "",
      data: "",
      hora: "",
      local: "",
      tipo: "externa",
      atividadeSede: false,
    });
    setEditingId(null);
    setErro(null);
  }

  function iniciarNova() {
    resetForm();
    setMostrarForm(true);
  }

  function editar(a: AtividadeItem) {
    const d = dataAtividade(a.data, a.tem_horario);
    setEditingId(a.id);
    setForm({
      titulo: a.titulo,
      descricao: a.descricao,
      data: dataISOEmBrasilia(d),
      hora: a.tem_horario === false ? "" : fmtHora(d),
      local: a.local,
      tipo: a.tipo,
      atividadeSede: a.atividade_sede === true,
    });
    setErro(null);
    setMostrarForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!form.titulo.trim()) return setErro("Informe o título da atividade.");
    if (!form.data) return setErro("Informe a data da atividade.");
    const temHorario = form.hora.trim() !== "";
    saveAtividade({
      id: editingId ?? undefined,
      titulo: form.titulo.trim(),
      descricao: form.descricao.trim(),
      data: temHorario
        ? dataHoraInputParaISO(form.data, form.hora)
        : `${form.data}T12:00:00.000Z`,
      tem_horario: temHorario,
      local: form.local.trim(),
      tipo: form.tipo,
      atividade_sede: form.tipo === "externa" ? form.atividadeSede : null,
    });
    resetForm();
    setMostrarForm(false);
  }

  function apagar(id: string) {
    if (!confirm("Apagar esta atividade?")) return;
    deleteAtividade(id);
    if (editingId === id) {
      resetForm();
      setMostrarForm(false);
    }
  }

  function limparTodas() {
    if (!confirm("Apagar TODAS as atividades do calendário?")) return;
    clearAtividades();
    resetForm();
    setMostrarForm(false);
  }

  const hojeISO = dataISOEmBrasilia();
  const { proximas, passadas } = useMemo(() => {
    const ordenadas = [...data.atividades].sort((a, b) => a.data.localeCompare(b.data));
    const dataDia = (a: AtividadeItem) => dataISOEmBrasilia(dataAtividade(a.data, a.tem_horario));
    return {
      proximas: ordenadas.filter((a) => dataDia(a) >= hojeISO),
      passadas: ordenadas.filter((a) => dataDia(a) < hojeISO).reverse(),
    };
  }, [data.atividades, hojeISO]);

  function renderCard(a: AtividadeItem) {
    const dt = dataAtividade(a.data, a.tem_horario);
    const dia = dataISOEmBrasilia(dt).slice(8, 10);
    const mes = fmtMesAbrev(dt);
    const dow = fmtDiaSemana(dt);
    const aberto = materiaisAbertoId === a.id;
    const totalMat = a.materiais.length;
    const marcados = a.materiais.filter((m) => m.marcado).length;

    return (
      <li
        key={a.id}
        className={`bg-card border rounded-lg p-3.5 space-y-2.5 ${
          editingId === a.id ? "ring-2 ring-primary" : ""
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="shrink-0 w-13 rounded-md bg-primary/10 text-primary text-center py-1.5 px-1">
            <div className="text-[10px] uppercase font-semibold tracking-wide opacity-80">
              {dow}
            </div>
            <div className="text-lg font-bold leading-tight">{dia}</div>
            <div className="text-[11px] uppercase font-medium">{mes}</div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="font-semibold text-base leading-snug">{a.titulo}</div>
            <div className="text-xs text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                {a.tem_horario ? fmtDataHora(a.data) : `${fmtData(dt)} · sem horário`}
              </span>
              {a.local && (
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="w-3 h-3" /> {a.local}
                </span>
              )}
              <span>· {a.tipo === "interna" ? "Em sede" : "Externa"}</span>
              {a.tipo === "externa" && a.atividade_sede !== null && (
                <span>· Sede: {a.atividade_sede ? "Sim" : "Não"}</span>
              )}
            </div>
            {a.descricao && (
              <div className="mt-1.5 text-sm text-foreground/90">
                <ExpandableText text={a.descricao} limit={180} />
              </div>
            )}
          </div>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => editar(a)}
              className="p-2 text-muted-foreground hover:text-primary"
              aria-label="Editar atividade"
              title="Editar"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => apagar(a.id)}
              className="p-2 text-muted-foreground hover:text-destructive"
              aria-label="Apagar atividade"
              title="Apagar"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="border-t pt-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setMateriaisAbertoId(aberto ? null : a.id);
              setNovoMaterial("");
            }}
            className="text-xs font-medium text-primary flex items-center gap-1.5 hover:underline"
          >
            <ListChecks className="w-3.5 h-3.5" />
            Materiais {totalMat > 0 ? `(${marcados}/${totalMat})` : "(adicionar)"}
            {aberto ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {aberto && (
          <div className="bg-muted/40 rounded-md p-2.5 space-y-2">
            {a.materiais.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhum material listado ainda.</p>
            ) : (
              <ul className="space-y-1.5">
                {a.materiais.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-2 text-sm">
                    <button
                      type="button"
                      onClick={() => toggleMaterial(a.id, m.id)}
                      className="flex items-center gap-2 text-left flex-1 min-w-0"
                    >
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          m.marcado
                            ? "bg-primary border-primary text-primary-foreground"
                            : "border-input bg-background"
                        }`}
                      >
                        {m.marcado && <Check className="w-3 h-3" />}
                      </span>
                      <span className={m.marcado ? "line-through text-muted-foreground" : ""}>
                        {m.item}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMaterial(a.id, m.id)}
                      className="text-muted-foreground hover:text-destructive p-1"
                      aria-label="Remover material"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!novoMaterial.trim()) return;
                addMaterial(a.id, novoMaterial);
                setNovoMaterial("");
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                placeholder="Adicionar item (ex.: cantil, lanterna...)"
                value={novoMaterial}
                onChange={(e) => setNovoMaterial(e.target.value)}
                className="flex-1 border rounded-md px-2.5 py-1.5 text-sm bg-background"
              />
              <Button type="submit" size="sm">
                <Plus className="w-4 h-4" />
              </Button>
            </form>
          </div>
        )}
      </li>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-primary flex items-center gap-2">
            <Calendar className="w-6 h-6" /> Calendário
          </h1>
          <p className="text-xs text-muted-foreground">
            Atividades e reuniões da Tropa Yawalapiti
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data.atividades.length > 0 && (
            <Button variant="outline" size="sm" onClick={limparTodas}>
              <Trash2 className="w-4 h-4" /> Limpar
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => {
              if (mostrarForm) {
                resetForm();
                setMostrarForm(false);
              } else {
                iniciarNova();
              }
            }}
          >
            {mostrarForm ? (
              <>
                <X className="w-4 h-4" /> Fechar
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" /> Nova atividade
              </>
            )}
          </Button>
        </div>
      </div>

      {mostrarForm && (
        <form onSubmit={salvar} className="bg-card border rounded-lg p-4 space-y-3">
          <h2 className="font-serif text-lg text-primary">
            {editingId ? "Editar atividade" : "Nova atividade"}
          </h2>

          <label className="block text-sm">
            Título *
            <input
              required
              className={`${inputCls} mt-1`}
              placeholder="Ex.: Acampamento de Patrulhas"
              value={form.titulo}
              onChange={(e) => setForm((f) => ({ ...f, titulo: e.target.value }))}
            />
          </label>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="text-sm">
              Data *
              <DateInput
                className={`${inputCls} mt-1`}
                value={form.data}
                onChange={(v) => setForm((f) => ({ ...f, data: v }))}
              />
            </div>
            <label className="block text-sm">
              Horário (opcional)
              <input
                type="time"
                className={`${inputCls} mt-1`}
                value={form.hora}
                onChange={(e) => setForm((f) => ({ ...f, hora: e.target.value }))}
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block text-sm">
              Local
              <input
                className={`${inputCls} mt-1`}
                placeholder="Ex.: Parque Lagoa do Nado"
                value={form.local}
                onChange={(e) => setForm((f) => ({ ...f, local: e.target.value }))}
              />
            </label>
            <label className="block text-sm">
              Tipo
              <select
                className={`${inputCls} mt-1`}
                value={form.tipo}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    tipo: e.target.value === "interna" ? "interna" : "externa",
                  }))
                }
              >
                <option value="interna">Em sede</option>
                <option value="externa">Externa</option>
              </select>
            </label>
          </div>

          {form.tipo === "externa" && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.atividadeSede}
                onChange={(e) => setForm((f) => ({ ...f, atividadeSede: e.target.checked }))}
              />
              Também haverá atividade na sede neste dia
            </label>
          )}

          <label className="block text-sm">
            Descrição / observações
            <textarea
              rows={3}
              className={`${inputCls} mt-1`}
              placeholder="Detalhes, uniforme, valor, observações..."
              value={form.descricao}
              onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))}
            />
          </label>

          {erro && <p className="text-sm text-destructive">{erro}</p>}

          <div className="flex flex-wrap gap-2">
            <Button type="submit">{editingId ? "Salvar alterações" : "Adicionar atividade"}</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetForm();
                setMostrarForm(false);
              }}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}

      <section className="space-y-3">
        <h2 className="font-serif text-lg text-primary">
          Próximas atividades ({proximas.length})
        </h2>
        {proximas.length === 0 ? (
          <div className="bg-card border rounded-lg p-6 text-center text-sm text-muted-foreground">
            Nenhuma atividade futura cadastrada. Toque em{" "}
            <strong className="text-foreground">Nova atividade</strong> para começar.
          </div>
        ) : (
          <ul className="space-y-3">{proximas.map(renderCard)}</ul>
        )}
      </section>

      {passadas.length > 0 && (
        <section className="space-y-3">
          <button
            type="button"
            onClick={() => setMostrarPassadas((v) => !v)}
            className="flex items-center gap-2 font-serif text-lg text-muted-foreground hover:text-foreground"
          >
            Atividades passadas ({passadas.length})
            {mostrarPassadas ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
          {mostrarPassadas && <ul className="space-y-3 opacity-85">{passadas.map(renderCard)}</ul>}
        </section>
      )}
    </div>
  );
}
