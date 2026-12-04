import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  isSyncConfigured,
  loadSyncConfig,
  pullDataFromDrive,
  pushDataToDrive,
  saveSyncConfig,
  type DriveSyncConfig,
  type SyncStatus,
} from "@/lib/drive-sync";

export interface PatrulhaItem {
  id: string;
  nome: string;
}

export interface JovemItem {
  id: string;
  nome: string;
  patrulhaId: string | null;
}

export interface MaterialItem {
  id: string;
  item: string;
  marcado: boolean;
}

export interface AtividadeItem {
  id: string;
  titulo: string;
  descricao: string;
  data: string;
  tem_horario: boolean;
  local: string;
  tipo: "externa" | "interna";
  atividade_sede: boolean | null;
  materiais: MaterialItem[];
}

export interface TarefaItem {
  id: string;
  titulo: string;
  descricao: string;
  prazo: string;
  pontos: number;
  pontuada: boolean;
  patrulhaId: string | null;
  concluidasPor: string[];
}

export interface AjustePontuacaoItem {
  id: string;
  patrulhaId: string;
  pontos: number;
  motivo: string;
  created_at: string;
}

export interface AssinaturasData {
  chefe?: string;
  diretor?: string;
}

export type CaixaDestino = "escotistas" | "tropa" | "patrulhas";

export interface MovimentacaoCaixaItem {
  id: string;
  tipo: "entrada" | "retirada" | "ajuste";
  valorCentavos: number;
  escotistasCentavos: number;
  tropaCentavos: number;
  patrulhasCentavos: number;
  /** Distribuição/alteração individual em centavos por patrulhaId */
  patrulhasDetalhes?: Record<string, number>;
  destino?: CaixaDestino;
  /** Preenchido quando tipo === "retirada" e destino === "patrulhas" */
  patrulhaId?: string;
  descricao: string;
  created_at: string;
}

export interface LocalStoreData {
  version: 1;
  updatedAt?: string;
  patrulhas: PatrulhaItem[];
  jovens: JovemItem[];
  atividades: AtividadeItem[];
  /** Mapa de data ISO (YYYY-MM-DD) -> { [jovemId]: presente } */
  chamadas: Record<string, Record<string, boolean>>;
  tarefas: TarefaItem[];
  ajustesPontuacao: AjustePontuacaoItem[];
  assinaturas: AssinaturasData;
  caixaMovimentacoes: MovimentacaoCaixaItem[];
}

const STORAGE_KEY = "yawalapiti-offline-v1";

export const PATRULHAS_PADRAO: PatrulhaItem[] = [
  { id: "galibi", nome: "Galibi" },
  { id: "krenak", nome: "Krenak" },
  { id: "maxakali", nome: "Maxakali" },
  { id: "txucarramae", nome: "Txucarramãe" },
];

function estadoInicial(): LocalStoreData {
  return {
    version: 1,
    patrulhas: PATRULHAS_PADRAO.map((p) => ({ ...p })),
    jovens: [],
    atividades: [],
    chamadas: {},
    tarefas: [],
    ajustesPontuacao: [],
    assinaturas: {},
    caixaMovimentacoes: [],
  };
}

export function gerarId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizarDados(raw: unknown): LocalStoreData {
  const base = estadoInicial();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Partial<LocalStoreData>;
  return {
    version: 1,
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : undefined,
    patrulhas:
      Array.isArray(obj.patrulhas) && obj.patrulhas.length > 0
        ? obj.patrulhas
            .filter(
              (p): p is PatrulhaItem =>
                Boolean(p && typeof p.id === "string" && typeof p.nome === "string"),
            )
            .map((p) => ({ id: p.id, nome: p.nome.trim() || p.id }))
        : base.patrulhas,
    jovens: Array.isArray(obj.jovens) ? obj.jovens : [],
    atividades: Array.isArray(obj.atividades)
      ? obj.atividades.map((a) => ({
          ...a,
          materiais: Array.isArray(a.materiais) ? a.materiais : [],
        }))
      : [],
    chamadas: obj.chamadas && typeof obj.chamadas === "object" ? obj.chamadas : {},
    tarefas: Array.isArray(obj.tarefas)
      ? obj.tarefas.map((t) => ({
          ...t,
          concluidasPor: Array.isArray(t.concluidasPor) ? t.concluidasPor : [],
        }))
      : [],
    ajustesPontuacao: Array.isArray(obj.ajustesPontuacao) ? obj.ajustesPontuacao : [],
    assinaturas: obj.assinaturas && typeof obj.assinaturas === "object" ? obj.assinaturas : {},
    caixaMovimentacoes: Array.isArray(obj.caixaMovimentacoes) ? obj.caixaMovimentacoes : [],
  };
}

/**
 * Distribui um valor em centavos entre Escotistas (30%), Tropa (40%) e Patrulhas (30% dividido
 * igualmente entre as patrulhas), respeitando sempre o arredondamento para baixo em centavos.
 */
export function distribuirEntradaCaixa(
  valorCentavos: number,
  patrulhaIds: string[] = PATRULHAS_PADRAO.map((p) => p.id),
) {
  const base = Math.max(0, Math.floor(valorCentavos));
  const escotistasCentavos = Math.floor((base * 30) / 100);
  const tropaCentavos = Math.floor((base * 40) / 100);
  const totalPatrulhasBruto = Math.floor((base * 30) / 100);
  const qtd = patrulhaIds.length;
  const porPatrulhaCentavos = qtd > 0 ? Math.floor(totalPatrulhasBruto / qtd) : 0;
  const patrulhasDetalhes: Record<string, number> = {};
  for (const id of patrulhaIds) {
    patrulhasDetalhes[id] = porPatrulhaCentavos;
  }
  return {
    escotistasCentavos,
    tropaCentavos,
    porPatrulhaCentavos,
    patrulhasCentavos: porPatrulhaCentavos * qtd,
    patrulhasDetalhes,
  };
}

/**
 * Resolve os valores por patrulha de uma movimentação, mantendo compatibilidade
 * com lançamentos antigos que tinham apenas patrulhasCentavos agregado.
 */
export function obterDetalhesPatrulhasMovimentacao(
  m: MovimentacaoCaixaItem,
  patrulhaIds: string[],
): Record<string, number> {
  if (m.patrulhasDetalhes && Object.keys(m.patrulhasDetalhes).length > 0) {
    return m.patrulhasDetalhes;
  }
  const out: Record<string, number> = {};
  if (m.patrulhaId) {
    out[m.patrulhaId] = m.patrulhasCentavos;
    return out;
  }
  if (m.patrulhasCentavos !== 0 && patrulhaIds.length > 0) {
    const porPatrulha = Math.trunc(m.patrulhasCentavos / patrulhaIds.length);
    for (const id of patrulhaIds) {
      out[id] = porPatrulha;
    }
  }
  return out;
}

function carregarDoStorage(): LocalStoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return estadoInicial();
    return normalizarDados(JSON.parse(raw));
  } catch {
    return estadoInicial();
  }
}

interface LocalStoreContextValue {
  data: LocalStoreData;
  // Patrulhas
  addPatrulha: (nome: string) => PatrulhaItem | null;
  renamePatrulha: (id: string, nome: string) => void;
  deletePatrulha: (id: string) => void;
  // Jovens
  addJovem: (nome: string, patrulhaId: string | null) => void;
  updateJovem: (id: string, nome: string, patrulhaId: string | null) => void;
  deleteJovem: (id: string) => void;
  // Atividades
  saveAtividade: (atividade: Omit<AtividadeItem, "id" | "materiais"> & { id?: string }) => void;
  deleteAtividade: (id: string) => void;
  clearAtividades: () => void;
  addMaterial: (atividadeId: string, item: string) => void;
  toggleMaterial: (atividadeId: string, materialId: string) => void;
  deleteMaterial: (atividadeId: string, materialId: string) => void;
  // Chamadas
  saveChamada: (dataISO: string, presencas: Record<string, boolean>) => void;
  deleteChamada: (dataISO: string) => void;
  clearChamadas: () => void;
  // Pontuações & Tarefas
  saveTarefa: (tarefa: Omit<TarefaItem, "id" | "concluidasPor"> & { id?: string }) => void;
  deleteTarefa: (id: string) => void;
  toggleTarefaConcluida: (tarefaId: string, patrulhaId: string) => void;
  addAjustePontuacao: (patrulhaId: string, pontos: number, motivo: string) => void;
  deleteAjustePontuacao: (id: string) => void;
  resetPontuacoes: () => void;
  // Caixa da seção
  addEntradaCaixa: (valorCentavos: number, descricao: string) => void;
  addRetiradaCaixa: (
    destino: CaixaDestino,
    valorCentavos: number,
    descricao: string,
    patrulhaId?: string,
  ) => void;
  setSaldosCaixa: (
    saldos: {
      escotistasCentavos: number;
      tropaCentavos: number;
      patrulhasSaldos: Record<string, number>;
    },
    descricao?: string,
  ) => void;
  updateMovimentacaoCaixa: (
    id: string,
    payload:
      | { tipo: "entrada"; valorCentavos: number; descricao: string }
      | {
          tipo: "retirada";
          destino: CaixaDestino;
          patrulhaId?: string;
          valorCentavos: number;
          descricao: string;
        }
      | {
          tipo: "ajuste";
          escotistasCentavos: number;
          tropaCentavos: number;
          patrulhasDetalhes: Record<string, number>;
          descricao: string;
        },
  ) => void;
  deleteMovimentacaoCaixa: (id: string) => void;
  // Assinaturas
  setAssinatura: (quem: "chefe" | "diretor", dataUrl: string) => void;
  // Backup manual
  exportBackup: () => string;
  importBackup: (json: string) => void;
  // Sincronização Google Drive (Apps Script)
  syncConfig: DriveSyncConfig;
  syncStatus: SyncStatus;
  syncError: string | null;
  updateSyncConfig: (partial: Partial<Pick<DriveSyncConfig, "url" | "token" | "autoSync">>) => void;
  syncPushNow: (override?: { url?: string; token?: string }) => Promise<void>;
  syncPullNow: (override?: { url?: string; token?: string }) => Promise<boolean>;
}

const LocalStoreContext = createContext<LocalStoreContextValue | null>(null);

export function LocalStoreProvider({ children }: { children: ReactNode }) {
  const [data, setDataState] = useState<LocalStoreData>(() => carregarDoStorage());
  const [syncConfig, setSyncConfig] = useState<DriveSyncConfig>(() => loadSyncConfig());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => {
    const cfg = loadSyncConfig();
    if (!isSyncConfigured(cfg)) return "disabled";
    return cfg.pendingSync ? "pending" : cfg.lastSyncAt ? "synced" : "idle";
  });
  const [syncError, setSyncError] = useState<string | null>(null);

  const dataRef = useRef(data);
  dataRef.current = data;
  const syncConfigRef = useRef(syncConfig);
  syncConfigRef.current = syncConfig;
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncingRef = useRef(false);

  // Persiste dados localmente sempre que mudam
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error("Falha ao salvar dados locais:", e);
    }
  }, [data]);

  // Persiste config de sync
  useEffect(() => {
    saveSyncConfig(syncConfig);
  }, [syncConfig]);

  const executarPush = useCallback(
    async (override?: { url?: string; token?: string }) => {
      const cfg = syncConfigRef.current;
      const url = (override?.url ?? cfg.url).trim();
      const token = (override?.token ?? cfg.token).trim();

      if (!url.startsWith("https://") || !token) {
        throw new Error("Configure a URL do Apps Script (https://...) e o Token secreto.");
      }

      if (syncingRef.current) return;
      syncingRef.current = true;
      setSyncStatus("syncing");
      setSyncError(null);

      try {
        const { savedAt } = await pushDataToDrive(url, token, dataRef.current);
        setSyncConfig((prev) => ({
          ...prev,
          lastSyncAt: savedAt,
          pendingSync: false,
        }));
        setSyncStatus("synced");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Erro ao sincronizar com o Google Drive.";
        setSyncConfig((prev) => ({ ...prev, pendingSync: true }));
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          setSyncStatus("pending");
          setSyncError("Sem internet. Será sincronizado automaticamente ao reconectar.");
        } else {
          setSyncStatus("error");
          setSyncError(msg);
        }
        throw err;
      } finally {
        syncingRef.current = false;
      }
    },
    [],
  );

  const agendarAutoSync = useCallback(() => {
    const cfg = syncConfigRef.current;
    if (!isSyncConfigured(cfg) || !cfg.autoSync) return;

    setSyncConfig((prev) => (prev.pendingSync ? prev : { ...prev, pendingSync: true }));

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSyncStatus("pending");
      return;
    }

    setSyncStatus("pending");
    debounceTimerRef.current = setTimeout(() => {
      void executarPush().catch(() => undefined);
    }, 2000);
  }, [executarPush]);

  // Wrapper de setData para alterações locais do usuário (atualiza updatedAt e agenda auto-sync)
  const mutateData = useCallback(
    (updater: (prev: LocalStoreData) => LocalStoreData) => {
      setDataState((prev) => ({
        ...updater(prev),
        updatedAt: new Date().toISOString(),
      }));
      agendarAutoSync();
    },
    [agendarAutoSync],
  );

  // Sincronização automática bidirecional:
  // - Se o Drive estiver mais atual que o local, baixa automaticamente.
  // - Se o local tiver pendências mais recentes (ou o Drive ainda não existir), envia automaticamente.
  const lastAutoCheckRef = useRef(0);

  const executarSyncAutomatica = useCallback(async (force = false) => {
    const cfg = syncConfigRef.current;
    if (!cfg.autoSync || !isSyncConfigured(cfg)) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    if (syncingRef.current) return;

    const agora = Date.now();
    if (!force && agora - lastAutoCheckRef.current < 10_000) return;
    lastAutoCheckRef.current = agora;

    syncingRef.current = true;
    setSyncStatus("syncing");
    setSyncError(null);

    try {
      const url = cfg.url.trim();
      const token = cfg.token.trim();
      const res = await pullDataFromDrive(url, token);

      const parseTs = (v?: string | null) => {
        if (!v) return 0;
        const ms = Date.parse(v);
        return Number.isFinite(ms) ? ms : 0;
      };

      const localData = dataRef.current;
      const localTs = parseTs(localData.updatedAt);
      const remoteNormalized = res.exists && res.data ? normalizarDados(res.data) : null;
      const remoteUpdatedAt = remoteNormalized?.updatedAt ?? res.updatedAt;
      const remoteTs = parseTs(remoteUpdatedAt);

      if (remoteNormalized && (remoteTs > localTs || (!localData.updatedAt && res.exists))) {
        // Drive está mais atual que o local -> atualiza o local automaticamente
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        setDataState({
          ...remoteNormalized,
          updatedAt: remoteUpdatedAt ?? new Date().toISOString(),
        });
        setSyncConfig((prev) => ({
          ...prev,
          lastSyncAt: remoteUpdatedAt ?? new Date().toISOString(),
          pendingSync: false,
        }));
        setSyncStatus("synced");
      } else if (cfg.pendingSync || (localTs > remoteTs && localTs > 0)) {
        // Local está mais atual (ou tem pendências) -> envia para o Drive
        const { savedAt } = await pushDataToDrive(url, token, dataRef.current);
        setSyncConfig((prev) => ({
          ...prev,
          lastSyncAt: savedAt,
          pendingSync: false,
        }));
        setSyncStatus("synced");
      } else {
        setSyncConfig((prev) => ({
          ...prev,
          lastSyncAt: prev.lastSyncAt ?? remoteUpdatedAt ?? new Date().toISOString(),
          pendingSync: false,
        }));
        setSyncStatus("synced");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao sincronizar com o Google Drive.";
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus(syncConfigRef.current.pendingSync ? "pending" : "idle");
      } else {
        setSyncStatus("error");
        setSyncError(msg);
      }
    } finally {
      syncingRef.current = false;
    }
  }, []);

  // Dispara sincronização automática ao abrir, reconectar, voltar ao app e a cada 60s
  useEffect(() => {
    void executarSyncAutomatica(true);

    const onOnline = () => void executarSyncAutomatica(true);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void executarSyncAutomatica(false);
      }
    };
    const onFocus = () => void executarSyncAutomatica(false);

    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        void executarSyncAutomatica(false);
      }
    }, 60_000);

    window.addEventListener("online", onOnline);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [executarSyncAutomatica]);

  const updateSyncConfig = useCallback(
    (partial: Partial<Pick<DriveSyncConfig, "url" | "token" | "autoSync">>) => {
      setSyncError(null);
      setSyncConfig((prev) => {
        const next = { ...prev, ...partial };
        if (!isSyncConfigured(next)) {
          setSyncStatus("disabled");
        } else if (next.pendingSync) {
          setSyncStatus("pending");
        } else {
          setSyncStatus(next.lastSyncAt ? "synced" : "idle");
        }
        return next;
      });
    },
    [],
  );

  const syncPullNow = useCallback(
    async (override?: { url?: string; token?: string }): Promise<boolean> => {
      const cfg = syncConfigRef.current;
      const url = (override?.url ?? cfg.url).trim();
      const token = (override?.token ?? cfg.token).trim();

      if (!url.startsWith("https://") || !token) {
        throw new Error("Configure a URL do Apps Script (https://...) e o Token secreto.");
      }

      setSyncStatus("syncing");
      setSyncError(null);
      try {
        const res = await pullDataFromDrive(url, token);
        if (!res.exists || !res.data) {
          setSyncStatus("idle");
          return false;
        }
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        setDataState(normalizarDados(res.data));
        setSyncConfig((prev) => ({
          ...prev,
          lastSyncAt: res.updatedAt ?? new Date().toISOString(),
          pendingSync: false,
        }));
        setSyncStatus("synced");
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Erro ao baixar dados do Google Drive.";
        setSyncStatus("error");
        setSyncError(msg);
        throw err;
      }
    },
    [],
  );

  const addPatrulha = useCallback(
    (nome: string): PatrulhaItem | null => {
      const limpo = nome.trim();
      if (!limpo) return null;
      const novo: PatrulhaItem = { id: gerarId(), nome: limpo };
      mutateData((prev) => ({ ...prev, patrulhas: [...prev.patrulhas, novo] }));
      return novo;
    },
    [mutateData],
  );

  const renamePatrulha = useCallback(
    (id: string, nome: string) => {
      const limpo = nome.trim();
      if (!limpo) return;
      mutateData((prev) => ({
        ...prev,
        patrulhas: prev.patrulhas.map((p) => (p.id === id ? { ...p, nome: limpo } : p)),
      }));
    },
    [mutateData],
  );

  const deletePatrulha = useCallback(
    (id: string) => {
      mutateData((prev) => ({
        ...prev,
        patrulhas: prev.patrulhas.filter((p) => p.id !== id),
        jovens: prev.jovens.map((j) => (j.patrulhaId === id ? { ...j, patrulhaId: null } : j)),
        tarefas: prev.tarefas.map((t) => ({
          ...t,
          patrulhaId: t.patrulhaId === id ? null : t.patrulhaId,
          concluidasPor: t.concluidasPor.filter((pid) => pid !== id),
        })),
        ajustesPontuacao: prev.ajustesPontuacao.filter((a) => a.patrulhaId !== id),
      }));
    },
    [mutateData],
  );

  const addJovem = useCallback(
    (nome: string, patrulhaId: string | null) => {
      const limpo = nome.trim();
      if (!limpo) return;
      mutateData((prev) => ({
        ...prev,
        jovens: [...prev.jovens, { id: gerarId(), nome: limpo, patrulhaId }],
      }));
    },
    [mutateData],
  );

  const updateJovem = useCallback(
    (id: string, nome: string, patrulhaId: string | null) => {
      const limpo = nome.trim();
      if (!limpo) return;
      mutateData((prev) => ({
        ...prev,
        jovens: prev.jovens.map((j) => (j.id === id ? { ...j, nome: limpo, patrulhaId } : j)),
      }));
    },
    [mutateData],
  );

  const deleteJovem = useCallback(
    (id: string) => {
      mutateData((prev) => {
        const novasChamadas: Record<string, Record<string, boolean>> = {};
        for (const [dt, mapa] of Object.entries(prev.chamadas)) {
          const copia = { ...mapa };
          delete copia[id];
          novasChamadas[dt] = copia;
        }
        return {
          ...prev,
          jovens: prev.jovens.filter((j) => j.id !== id),
          chamadas: novasChamadas,
        };
      });
    },
    [mutateData],
  );

  const saveAtividade = useCallback(
    (atividade: Omit<AtividadeItem, "id" | "materiais"> & { id?: string }) => {
      mutateData((prev) => {
        if (atividade.id) {
          return {
            ...prev,
            atividades: prev.atividades.map((a) =>
              a.id === atividade.id ? { ...a, ...atividade, id: a.id } : a,
            ),
          };
        }
        const nova: AtividadeItem = { ...atividade, id: gerarId(), materiais: [] };
        return { ...prev, atividades: [...prev.atividades, nova] };
      });
    },
    [mutateData],
  );

  const deleteAtividade = useCallback(
    (id: string) => {
      mutateData((prev) => ({
        ...prev,
        atividades: prev.atividades.filter((a) => a.id !== id),
      }));
    },
    [mutateData],
  );

  const clearAtividades = useCallback(() => {
    mutateData((prev) => ({ ...prev, atividades: [] }));
  }, [mutateData]);

  const addMaterial = useCallback(
    (atividadeId: string, item: string) => {
      const limpo = item.trim();
      if (!limpo) return;
      mutateData((prev) => ({
        ...prev,
        atividades: prev.atividades.map((a) =>
          a.id === atividadeId
            ? { ...a, materiais: [...a.materiais, { id: gerarId(), item: limpo, marcado: false }] }
            : a,
        ),
      }));
    },
    [mutateData],
  );

  const toggleMaterial = useCallback(
    (atividadeId: string, materialId: string) => {
      mutateData((prev) => ({
        ...prev,
        atividades: prev.atividades.map((a) =>
          a.id === atividadeId
            ? {
                ...a,
                materiais: a.materiais.map((m) =>
                  m.id === materialId ? { ...m, marcado: !m.marcado } : m,
                ),
              }
            : a,
        ),
      }));
    },
    [mutateData],
  );

  const deleteMaterial = useCallback(
    (atividadeId: string, materialId: string) => {
      mutateData((prev) => ({
        ...prev,
        atividades: prev.atividades.map((a) =>
          a.id === atividadeId
            ? { ...a, materiais: a.materiais.filter((m) => m.id !== materialId) }
            : a,
        ),
      }));
    },
    [mutateData],
  );

  const saveChamada = useCallback(
    (dataISO: string, presencas: Record<string, boolean>) => {
      mutateData((prev) => ({
        ...prev,
        chamadas: { ...prev.chamadas, [dataISO]: { ...presencas } },
      }));
    },
    [mutateData],
  );

  const deleteChamada = useCallback(
    (dataISO: string) => {
      mutateData((prev) => {
        const copia = { ...prev.chamadas };
        delete copia[dataISO];
        return { ...prev, chamadas: copia };
      });
    },
    [mutateData],
  );

  const clearChamadas = useCallback(() => {
    mutateData((prev) => ({ ...prev, chamadas: {} }));
  }, [mutateData]);

  const saveTarefa = useCallback(
    (tarefa: Omit<TarefaItem, "id" | "concluidasPor"> & { id?: string }) => {
      mutateData((prev) => {
        if (tarefa.id) {
          return {
            ...prev,
            tarefas: prev.tarefas.map((t) =>
              t.id === tarefa.id ? { ...t, ...tarefa, id: t.id } : t,
            ),
          };
        }
        return {
          ...prev,
          tarefas: [...prev.tarefas, { ...tarefa, id: gerarId(), concluidasPor: [] }],
        };
      });
    },
    [mutateData],
  );

  const deleteTarefa = useCallback(
    (id: string) => {
      mutateData((prev) => ({
        ...prev,
        tarefas: prev.tarefas.filter((t) => t.id !== id),
      }));
    },
    [mutateData],
  );

  const toggleTarefaConcluida = useCallback(
    (tarefaId: string, patrulhaId: string) => {
      mutateData((prev) => ({
        ...prev,
        tarefas: prev.tarefas.map((t) => {
          if (t.id !== tarefaId) return t;
          const ja = t.concluidasPor.includes(patrulhaId);
          return {
            ...t,
            concluidasPor: ja
              ? t.concluidasPor.filter((id) => id !== patrulhaId)
              : [...t.concluidasPor, patrulhaId],
          };
        }),
      }));
    },
    [mutateData],
  );

  const addAjustePontuacao = useCallback(
    (patrulhaId: string, pontos: number, motivo: string) => {
      const limpo = motivo.trim();
      if (!limpo || pontos === 0) return;
      mutateData((prev) => ({
        ...prev,
        ajustesPontuacao: [
          {
            id: gerarId(),
            patrulhaId,
            pontos,
            motivo: limpo,
            created_at: new Date().toISOString(),
          },
          ...prev.ajustesPontuacao,
        ],
      }));
    },
    [mutateData],
  );

  const deleteAjustePontuacao = useCallback(
    (id: string) => {
      mutateData((prev) => ({
        ...prev,
        ajustesPontuacao: prev.ajustesPontuacao.filter((a) => a.id !== id),
      }));
    },
    [mutateData],
  );

  const resetPontuacoes = useCallback(() => {
    mutateData((prev) => ({
      ...prev,
      tarefas: [],
      ajustesPontuacao: [],
    }));
  }, [mutateData]);

  const addEntradaCaixa = useCallback(
    (valorCentavos: number, descricao: string) => {
      const base = Math.floor(valorCentavos);
      if (base <= 0) return;
      mutateData((prev) => {
        const patrulhaIds = prev.patrulhas.map((p) => p.id);
        const dist = distribuirEntradaCaixa(base, patrulhaIds);
        const mov: MovimentacaoCaixaItem = {
          id: gerarId(),
          tipo: "entrada",
          valorCentavos: base,
          escotistasCentavos: dist.escotistasCentavos,
          tropaCentavos: dist.tropaCentavos,
          patrulhasCentavos: dist.patrulhasCentavos,
          patrulhasDetalhes: dist.patrulhasDetalhes,
          descricao: descricao.trim() || "Entrada em caixa",
          created_at: new Date().toISOString(),
        };
        return {
          ...prev,
          caixaMovimentacoes: [mov, ...prev.caixaMovimentacoes],
        };
      });
    },
    [mutateData],
  );

  const addRetiradaCaixa = useCallback(
    (destino: CaixaDestino, valorCentavos: number, descricao: string, patrulhaId?: string) => {
      const base = Math.floor(valorCentavos);
      if (base <= 0) return;
      if (destino === "patrulhas" && !patrulhaId) return;
      const patrulhasDetalhes =
        destino === "patrulhas" && patrulhaId ? { [patrulhaId]: -base } : undefined;
      const mov: MovimentacaoCaixaItem = {
        id: gerarId(),
        tipo: "retirada",
        valorCentavos: base,
        escotistasCentavos: destino === "escotistas" ? -base : 0,
        tropaCentavos: destino === "tropa" ? -base : 0,
        patrulhasCentavos: destino === "patrulhas" ? -base : 0,
        patrulhasDetalhes,
        destino,
        patrulhaId: destino === "patrulhas" ? patrulhaId : undefined,
        descricao: descricao.trim() || "Retirada de caixa",
        created_at: new Date().toISOString(),
      };
      mutateData((prev) => ({
        ...prev,
        caixaMovimentacoes: [mov, ...prev.caixaMovimentacoes],
      }));
    },
    [mutateData],
  );

  const setSaldosCaixa = useCallback(
    (
      novos: {
        escotistasCentavos: number;
        tropaCentavos: number;
        patrulhasSaldos: Record<string, number>;
      },
      descricao?: string,
    ) => {
      mutateData((prev) => {
        const patrulhaIds = prev.patrulhas.map((p) => p.id);
        let atualEsc = 0;
        let atualTropa = 0;
        const atualPat: Record<string, number> = {};
        for (const id of patrulhaIds) atualPat[id] = 0;

        for (const m of prev.caixaMovimentacoes) {
          atualEsc += m.escotistasCentavos;
          atualTropa += m.tropaCentavos;
          const det = obterDetalhesPatrulhasMovimentacao(m, patrulhaIds);
          for (const [pid, val] of Object.entries(det)) {
            atualPat[pid] = (atualPat[pid] ?? 0) + val;
          }
        }

        const deltaEsc = Math.max(0, Math.floor(novos.escotistasCentavos)) - atualEsc;
        const deltaTropa = Math.max(0, Math.floor(novos.tropaCentavos)) - atualTropa;
        const deltasPat: Record<string, number> = {};
        let somaDeltasPat = 0;
        let mudouPat = false;

        for (const id of patrulhaIds) {
          const alvo = Math.max(0, Math.floor(novos.patrulhasSaldos[id] ?? atualPat[id] ?? 0));
          const delta = alvo - (atualPat[id] ?? 0);
          deltasPat[id] = delta;
          somaDeltasPat += delta;
          if (delta !== 0) mudouPat = true;
        }

        if (deltaEsc === 0 && deltaTropa === 0 && !mudouPat) return prev;

        const mov: MovimentacaoCaixaItem = {
          id: gerarId(),
          tipo: "ajuste",
          valorCentavos: Math.abs(deltaEsc + deltaTropa + somaDeltasPat),
          escotistasCentavos: deltaEsc,
          tropaCentavos: deltaTropa,
          patrulhasCentavos: somaDeltasPat,
          patrulhasDetalhes: deltasPat,
          descricao: descricao?.trim() || "Ajuste manual de saldos",
          created_at: new Date().toISOString(),
        };
        return {
          ...prev,
          caixaMovimentacoes: [mov, ...prev.caixaMovimentacoes],
        };
      });
    },
    [mutateData],
  );

  const updateMovimentacaoCaixa = useCallback(
    (
      id: string,
      payload:
        | { tipo: "entrada"; valorCentavos: number; descricao: string }
        | {
            tipo: "retirada";
            destino: CaixaDestino;
            patrulhaId?: string;
            valorCentavos: number;
            descricao: string;
          }
        | {
            tipo: "ajuste";
            escotistasCentavos: number;
            tropaCentavos: number;
            patrulhasDetalhes: Record<string, number>;
            descricao: string;
          },
    ) => {
      mutateData((prev) => {
        const patrulhaIds = prev.patrulhas.map((p) => p.id);
        return {
          ...prev,
          caixaMovimentacoes: prev.caixaMovimentacoes.map((m) => {
            if (m.id !== id) return m;
            if (payload.tipo === "entrada") {
              const base = Math.floor(payload.valorCentavos);
              if (base <= 0) return m;
              const dist = distribuirEntradaCaixa(base, patrulhaIds);
              return {
                ...m,
                tipo: "entrada",
                valorCentavos: base,
                escotistasCentavos: dist.escotistasCentavos,
                tropaCentavos: dist.tropaCentavos,
                patrulhasCentavos: dist.patrulhasCentavos,
                patrulhasDetalhes: dist.patrulhasDetalhes,
                destino: undefined,
                patrulhaId: undefined,
                descricao: payload.descricao.trim() || "Entrada em caixa",
              };
            }
            if (payload.tipo === "retirada") {
              const base = Math.floor(payload.valorCentavos);
              if (base <= 0) return m;
              if (payload.destino === "patrulhas" && !payload.patrulhaId) return m;
              const patrulhasDetalhes =
                payload.destino === "patrulhas" && payload.patrulhaId
                  ? { [payload.patrulhaId]: -base }
                  : undefined;
              return {
                ...m,
                tipo: "retirada",
                valorCentavos: base,
                escotistasCentavos: payload.destino === "escotistas" ? -base : 0,
                tropaCentavos: payload.destino === "tropa" ? -base : 0,
                patrulhasCentavos: payload.destino === "patrulhas" ? -base : 0,
                patrulhasDetalhes,
                destino: payload.destino,
                patrulhaId: payload.destino === "patrulhas" ? payload.patrulhaId : undefined,
                descricao: payload.descricao.trim() || "Retirada de caixa",
              };
            }
            const esc = Math.trunc(payload.escotistasCentavos);
            const tro = Math.trunc(payload.tropaCentavos);
            const detLimpo: Record<string, number> = {};
            let somaPat = 0;
            for (const [pid, val] of Object.entries(payload.patrulhasDetalhes)) {
              const v = Math.trunc(val);
              detLimpo[pid] = v;
              somaPat += v;
            }
            return {
              ...m,
              tipo: "ajuste",
              valorCentavos: Math.abs(esc + tro + somaPat),
              escotistasCentavos: esc,
              tropaCentavos: tro,
              patrulhasCentavos: somaPat,
              patrulhasDetalhes: detLimpo,
              destino: undefined,
              patrulhaId: undefined,
              descricao: payload.descricao.trim() || "Ajuste manual de saldos",
            };
          }),
        };
      });
    },
    [mutateData],
  );

  const deleteMovimentacaoCaixa = useCallback(
    (id: string) => {
      mutateData((prev) => ({
        ...prev,
        caixaMovimentacoes: prev.caixaMovimentacoes.filter((m) => m.id !== id),
      }));
    },
    [mutateData],
  );

  const setAssinatura = useCallback(
    (quem: "chefe" | "diretor", dataUrl: string) => {
      mutateData((prev) => ({
        ...prev,
        assinaturas: { ...prev.assinaturas, [quem]: dataUrl },
      }));
    },
    [mutateData],
  );

  const exportBackup = useCallback(() => JSON.stringify(data, null, 2), [data]);

  const importBackup = useCallback(
    (json: string) => {
      const parsed = JSON.parse(json);
      mutateData(() => normalizarDados(parsed));
    },
    [mutateData],
  );

  return (
    <LocalStoreContext.Provider
      value={{
        data,
        addPatrulha,
        renamePatrulha,
        deletePatrulha,
        addJovem,
        updateJovem,
        deleteJovem,
        saveAtividade,
        deleteAtividade,
        clearAtividades,
        addMaterial,
        toggleMaterial,
        deleteMaterial,
        saveChamada,
        deleteChamada,
        clearChamadas,
        saveTarefa,
        deleteTarefa,
        toggleTarefaConcluida,
        addAjustePontuacao,
        deleteAjustePontuacao,
        resetPontuacoes,
        addEntradaCaixa,
        addRetiradaCaixa,
        setSaldosCaixa,
        updateMovimentacaoCaixa,
        deleteMovimentacaoCaixa,
        setAssinatura,
        exportBackup,
        importBackup,
        syncConfig,
        syncStatus,
        syncError,
        updateSyncConfig,
        syncPushNow: executarPush,
        syncPullNow,
      }}
    >
      {children}
    </LocalStoreContext.Provider>
  );
}

export function useLocalStore() {
  const ctx = useContext(LocalStoreContext);
  if (!ctx) throw new Error("useLocalStore deve ser usado dentro de LocalStoreProvider");
  return ctx;
}
