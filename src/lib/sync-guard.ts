export interface SyncDataLike {
  updatedAt?: string;
  patrulhas: { id: string; nome: string }[];
  jovens: unknown[];
  atividades: unknown[];
  chamadas: Record<string, unknown>;
  tarefas: unknown[];
  ajustesPontuacao: unknown[];
  assinaturas: { chefe?: string; diretor?: string };
  caixaMovimentacoes: unknown[];
}

export const PATRULHAS_PADRAO_IDS = ["galibi", "krenak", "maxakali", "txucarramae"] as const;
const PATRULHAS_PADRAO_NOMES = ["Galibi", "Krenak", "Maxakali", "Txucarramãe"] as const;

export function temDadosLocais(data: SyncDataLike): boolean {
  if (data.jovens.length > 0) return true;
  if (data.atividades.length > 0) return true;
  if (Object.keys(data.chamadas).length > 0) return true;
  if (data.tarefas.length > 0) return true;
  if (data.ajustesPontuacao.length > 0) return true;
  if (data.caixaMovimentacoes.length > 0) return true;
  if (data.assinaturas?.chefe || data.assinaturas?.diretor) return true;

  if (data.patrulhas.length !== PATRULHAS_PADRAO_IDS.length) return true;
  for (let i = 0; i < PATRULHAS_PADRAO_IDS.length; i++) {
    const p = data.patrulhas[i];
    if (!p || p.id !== PATRULHAS_PADRAO_IDS[i] || p.nome !== PATRULHAS_PADRAO_NOMES[i]) {
      return true;
    }
  }
  return false;
}

export function resumoDados(data: SyncDataLike): string {
  const partes: string[] = [];
  if (data.jovens.length > 0) {
    partes.push(`${data.jovens.length} ${data.jovens.length === 1 ? "jovem" : "jovens"}`);
  }
  if (data.atividades.length > 0) {
    partes.push(
      `${data.atividades.length} ${data.atividades.length === 1 ? "atividade" : "atividades"}`,
    );
  }
  const qtdChamadas = Object.keys(data.chamadas).length;
  if (qtdChamadas > 0) {
    partes.push(`${qtdChamadas} ${qtdChamadas === 1 ? "chamada" : "chamadas"}`);
  }
  if (data.tarefas.length > 0) {
    partes.push(`${data.tarefas.length} ${data.tarefas.length === 1 ? "tarefa" : "tarefas"}`);
  }
  if (data.caixaMovimentacoes.length > 0) {
    partes.push(`${data.caixaMovimentacoes.length} lanç. caixa`);
  }
  return partes.length > 0 ? partes.join(" · ") : "Sem registros";
}

export function parseTimestampMs(v?: string | null): number {
  if (!v) return 0;
  const ms = Date.parse(v);
  return Number.isFinite(ms) ? ms : 0;
}

export type SyncDecisionAction =
  | "pull"
  | "push"
  | "conflict_first_access"
  | "keep_local_remote_empty"
  | "noop";

export type SyncDecisionReason =
  | "first_access_remote_has_data"
  | "first_access_both_have_data"
  | "first_access_init_drive"
  | "both_empty"
  | "local_empty_restore_remote"
  | "remote_empty_local_has_data"
  | "remote_newer"
  | "pending_local"
  | "local_newer"
  | "already_in_sync";

export interface SyncDecision {
  action: SyncDecisionAction;
  reason: SyncDecisionReason;
}

export function decidirAcaoSync(params: {
  deviceInitialized: boolean;
  localData: SyncDataLike;
  remoteExists: boolean;
  remoteData: SyncDataLike | null;
  remoteUpdatedAt?: string | null;
  pendingSync: boolean;
}): SyncDecision {
  const {
    deviceInitialized,
    localData,
    remoteExists,
    remoteData,
    remoteUpdatedAt,
    pendingSync,
  } = params;

  const localHasData = temDadosLocais(localData);
  const remoteHasData = Boolean(remoteExists && remoteData && temDadosLocais(remoteData));
  const localTs = parseTimestampMs(localData.updatedAt);
  const remoteTs = parseTimestampMs(remoteData?.updatedAt ?? remoteUpdatedAt);

  // 1. Primeiro acesso deste aparelho/navegador à sincronização com o Drive
  if (!deviceInitialized) {
    if (remoteHasData && !localHasData) {
      return { action: "pull", reason: "first_access_remote_has_data" };
    }
    if (remoteHasData && localHasData) {
      return { action: "conflict_first_access", reason: "first_access_both_have_data" };
    }
    if (!remoteHasData && localHasData) {
      return { action: "push", reason: "first_access_init_drive" };
    }
    return { action: "noop", reason: "both_empty" };
  }

  // 2. Proteção anti-wipe pós-inicialização
  if (!localHasData && remoteHasData) {
    return { action: "pull", reason: "local_empty_restore_remote" };
  }
  if (localHasData && !remoteHasData) {
    return { action: "keep_local_remote_empty", reason: "remote_empty_local_has_data" };
  }

  // 3. Comparação normal de timestamps (deviceInitialized === true)
  if (remoteData && remoteTs > localTs) {
    return { action: "pull", reason: "remote_newer" };
  }
  if (pendingSync || (localTs > remoteTs && localTs > 0)) {
    return { action: "push", reason: pendingSync ? "pending_local" : "local_newer" };
  }

  return { action: "noop", reason: "already_in_sync" };
}

export function validarPushManual(params: {
  deviceInitialized: boolean;
  localData: SyncDataLike;
  remoteExists: boolean;
  remoteData: SyncDataLike | null;
  remoteUpdatedAt?: string | null;
  force?: boolean;
}): { allowed: true } | { allowed: false; message: string } {
  const {
    deviceInitialized,
    localData,
    remoteExists,
    remoteData,
    remoteUpdatedAt,
    force = false,
  } = params;

  const localHasData = temDadosLocais(localData);
  const remoteHasData = Boolean(remoteExists && remoteData && temDadosLocais(remoteData));

  if (!localHasData && remoteHasData) {
    return {
      allowed: false,
      message:
        "Envio bloqueado para sua segurança: este aparelho está vazio e o Google Drive já contém dados. Use 'Sincronizar agora' ou 'Baixar do Drive'.",
    };
  }

  if (!deviceInitialized && remoteHasData && !force) {
    return {
      allowed: false,
      message:
        "Primeiro acesso detectado: já existem dados salvos no Google Drive. Use 'Sincronizar agora' ou 'Baixar do Drive' antes de enviar.",
    };
  }

  const localTs = parseTimestampMs(localData.updatedAt);
  const remoteTs = parseTimestampMs(remoteData?.updatedAt ?? remoteUpdatedAt);
  if (remoteHasData && remoteTs > localTs && !force) {
    return {
      allowed: false,
      message:
        "O Google Drive possui dados mais recentes que este aparelho. Clique em 'Sincronizar agora' para atualizar antes de enviar.",
    };
  }

  return { allowed: true };
}
