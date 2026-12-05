import type { LocalStoreData } from "@/lib/local-store";
import { resumoDados, temDadosLocais } from "@/lib/sync-guard";

const LOCAL_BACKUPS_KEY = "yawalapiti-local-backups-v1";
const MAX_LOCAL_BACKUPS = 5;

export interface LocalBackupEntry {
  id: string;
  savedAt: string;
  motivo: string;
  resumo: string;
  data: LocalStoreData;
}

function semUpdatedAtJson(data: LocalStoreData): string {
  const { updatedAt: _ignorado, ...resto } = data;
  return JSON.stringify(resto);
}

function novoBackupId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `bkp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loadLocalBackups(): LocalBackupEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_BACKUPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalBackupEntry =>
        Boolean(
          item &&
            typeof item.id === "string" &&
            typeof item.savedAt === "string" &&
            typeof item.motivo === "string" &&
            item.data &&
            typeof item.data === "object",
        ),
    );
  } catch {
    return [];
  }
}

function persistirBackupsComFallback(entries: LocalBackupEntry[]): LocalBackupEntry[] {
  let atual = entries.slice(0, MAX_LOCAL_BACKUPS);
  try {
    localStorage.setItem(LOCAL_BACKUPS_KEY, JSON.stringify(atual));
    return atual;
  } catch {
    // Tenta remover assinaturas em snapshots antigos para caber na cota do localStorage
    const compactado = atual.map((entry, idx) =>
      idx === 0
        ? entry
        : {
            ...entry,
            data: {
              ...entry.data,
              assinaturas: {},
            },
          },
    );
    try {
      localStorage.setItem(LOCAL_BACKUPS_KEY, JSON.stringify(compactado));
      return compactado;
    } catch {
      // Descarta backups mais antigos até caber
      for (let limite = compactado.length - 1; limite >= 1; limite--) {
        const reduzido = compactado.slice(0, limite);
        try {
          localStorage.setItem(LOCAL_BACKUPS_KEY, JSON.stringify(reduzido));
          return reduzido;
        } catch {
          // continua reduzindo
        }
      }
      return loadLocalBackups();
    }
  }
}

export function saveLocalBackupSnapshot(
  data: LocalStoreData,
  motivo: string,
): LocalBackupEntry[] {
  const atuais = loadLocalBackups();
  if (!temDadosLocais(data)) {
    return atuais;
  }

  const clone: LocalStoreData = JSON.parse(JSON.stringify(data)) as LocalStoreData;
  const maisRecente = atuais[0];
  if (maisRecente && semUpdatedAtJson(maisRecente.data) === semUpdatedAtJson(clone)) {
    return atuais;
  }

  const novo: LocalBackupEntry = {
    id: novoBackupId(),
    savedAt: new Date().toISOString(),
    motivo: motivo.trim() || "Backup automático",
    resumo: resumoDados(clone),
    data: clone,
  };

  return persistirBackupsComFallback([novo, ...atuais].slice(0, MAX_LOCAL_BACKUPS));
}

export function deleteLocalBackup(id: string): LocalBackupEntry[] {
  const proximos = loadLocalBackups().filter((b) => b.id !== id);
  try {
    localStorage.setItem(LOCAL_BACKUPS_KEY, JSON.stringify(proximos));
  } catch {
    // ignora erro de cota ao excluir
  }
  return proximos;
}
