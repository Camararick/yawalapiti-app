import { Capacitor, CapacitorHttp } from "@capacitor/core";

export interface DriveSyncConfig {
  url: string;
  token: string;
  autoSync: boolean;
  lastSyncAt: string | null;
  pendingSync: boolean;
}

export type SyncStatus = "disabled" | "idle" | "syncing" | "synced" | "pending" | "error";

const SYNC_CONFIG_KEY = "yawalapiti-drive-sync-v1";

export function loadSyncConfig(): DriveSyncConfig {
  try {
    const raw = localStorage.getItem(SYNC_CONFIG_KEY);
    if (!raw) {
      return { url: "", token: "", autoSync: true, lastSyncAt: null, pendingSync: false };
    }
    const parsed = JSON.parse(raw) as Partial<DriveSyncConfig>;
    return {
      url: typeof parsed.url === "string" ? parsed.url : "",
      token: typeof parsed.token === "string" ? parsed.token : "",
      autoSync: parsed.autoSync !== false,
      lastSyncAt: typeof parsed.lastSyncAt === "string" ? parsed.lastSyncAt : null,
      pendingSync: Boolean(parsed.pendingSync),
    };
  } catch {
    return { url: "", token: "", autoSync: true, lastSyncAt: null, pendingSync: false };
  }
}

export function saveSyncConfig(config: DriveSyncConfig) {
  try {
    localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(config));
  } catch (e) {
    console.error("Falha ao salvar configuração de sincronização:", e);
  }
}

export function isSyncConfigured(config: DriveSyncConfig): boolean {
  return config.url.trim().startsWith("https://") && config.token.trim().length > 0;
}

function getHeaderCaseInsensitive(
  headers: Record<string, string> | undefined,
  name: string,
): string | undefined {
  if (!headers) return undefined;
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target) return value;
  }
  return undefined;
}

function parseJsonResponse<T>(raw: unknown): T {
  if (raw && typeof raw === "object") {
    return raw as T;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.startsWith("<") || trimmed.toLowerCase().includes("<!doctype html")) {
      throw new Error(
        'O Google retornou uma página HTML em vez de JSON. Verifique se a implantação do Apps Script está com "Quem pode acessar: Qualquer pessoa" e se a URL termina em /exec.',
      );
    }
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      throw new Error("Resposta inválida do Google Apps Script.");
    }
  }
  throw new Error("Resposta vazia do Google Apps Script.");
}

function formatHttpError(status: number, acao: string): Error {
  if (status === 401 || status === 403) {
    return new Error(
      `Erro HTTP ${status} ao ${acao}. No Google Apps Script, confira se a implantação está como "Executar como: Eu" e "Quem pode acessar: Qualquer pessoa" (não "Qualquer pessoa com uma Conta do Google") e se a URL termina em /exec.`,
    );
  }
  return new Error(`Erro HTTP ${status} ao ${acao}.`);
}

/**
 * Envia o JSON para o Google Apps Script.
 * No Android (Capacitor), usa CapacitorHttp nativo com disableRedirects no POST
 * e segue o 302 manualmente via GET (como o Google Apps Script exige).
 */
export async function pushDataToDrive(
  url: string,
  token: string,
  data: unknown,
): Promise<{ savedAt: string }> {
  const cleanUrl = url.trim();
  const payload = JSON.stringify({ token: token.trim(), data });

  let rawResponse: unknown;

  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.post({
      url: cleanUrl,
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      data: payload,
      disableRedirects: true,
      connectTimeout: 20_000,
      readTimeout: 20_000,
    });

    if (res.status >= 300 && res.status < 400) {
      const location = getHeaderCaseInsensitive(res.headers, "location");
      if (!location) {
        throw new Error(`Redirecionamento HTTP ${res.status} sem URL de destino.`);
      }
      const follow = await CapacitorHttp.get({
        url: location,
        connectTimeout: 20_000,
        readTimeout: 20_000,
      });
      if (follow.status < 200 || follow.status >= 300) {
        throw formatHttpError(follow.status, "enviar para o Google Drive");
      }
      rawResponse = follow.data;
    } else if (res.status < 200 || res.status >= 300) {
      throw formatHttpError(res.status, "enviar para o Google Drive");
    } else {
      rawResponse = res.data;
    }
  } else {
    const res = await fetch(cleanUrl, {
      method: "POST",
      redirect: "follow",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: payload,
    });
    if (!res.ok) {
      throw formatHttpError(res.status, "enviar para o Google Drive");
    }
    rawResponse = await res.text();
  }

  const json = parseJsonResponse<{ ok?: boolean; error?: string; savedAt?: string }>(rawResponse);
  if (!json.ok) {
    throw new Error(json.error || "O Google Apps Script recusou a sincronização.");
  }

  return { savedAt: json.savedAt ?? new Date().toISOString() };
}

/**
 * Baixa o JSON salvo no Google Drive via Google Apps Script.
 */
export async function pullDataFromDrive(
  url: string,
  token: string,
): Promise<{ exists: boolean; data: unknown; updatedAt?: string }> {
  const endpoint = new URL(url.trim());
  endpoint.searchParams.set("token", token.trim());

  let rawResponse: unknown;

  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.get({
      url: endpoint.toString(),
      connectTimeout: 20_000,
      readTimeout: 20_000,
    });
    if (res.status < 200 || res.status >= 300) {
      throw formatHttpError(res.status, "baixar do Google Drive");
    }
    rawResponse = res.data;
  } else {
    const res = await fetch(endpoint.toString(), {
      method: "GET",
      redirect: "follow",
    });
    if (!res.ok) {
      throw formatHttpError(res.status, "baixar do Google Drive");
    }
    rawResponse = await res.text();
  }

  const json = parseJsonResponse<{
    ok?: boolean;
    error?: string;
    exists?: boolean;
    data?: unknown;
    updatedAt?: string;
  }>(rawResponse);
  if (!json.ok) {
    throw new Error(json.error || "Não foi possível ler os dados no Google Drive.");
  }

  return {
    exists: Boolean(json.exists),
    data: json.data,
    updatedAt: json.updatedAt,
  };
}
