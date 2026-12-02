import { useEffect, useState } from "react";
import { Lock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocalStore } from "@/lib/local-store";

const inputCls = "w-full border rounded-md px-3 py-2 text-base bg-background";

const ENV_SCRIPT_URL = (import.meta.env.VITE_DRIVE_SYNC_URL as string | undefined)?.trim() ?? "";

export const WEB_UNLOCKED_KEY = "yawalapiti-web-unlocked-v1";

function lerScriptDaUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const param = params.get("script")?.trim() ?? "";
    if (param.startsWith("https://")) {
      params.delete("script");
      const query = params.toString();
      const limpa = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
      window.history.replaceState(null, "", limpa);
      return param;
    }
  } catch {
    // ignore
  }
  return "";
}

export function WebLockScreen({ onUnlocked }: { onUnlocked: () => void }) {
  const { syncConfig, updateSyncConfig, syncPullNow } = useLocalStore();
  const [url, setUrl] = useState(() => ENV_SCRIPT_URL || syncConfig.url || "");
  const [mostrarUrl, setMostrarUrl] = useState(() => !(ENV_SCRIPT_URL || syncConfig.url));
  const [senha, setSenha] = useState("");
  const [verificando, setVerificando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const fromQuery = lerScriptDaUrl();
    if (fromQuery) {
      setUrl(fromQuery);
      setMostrarUrl(false);
      updateSyncConfig({ url: fromQuery });
    }
  }, [updateSyncConfig]);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const cleanUrl = url.trim();
    const cleanSenha = senha.trim();

    if (!cleanUrl.startsWith("https://")) {
      setMostrarUrl(true);
      return setErro("Informe a URL do Google Apps Script (https://script.google.com/.../exec).");
    }
    if (!cleanSenha) {
      return setErro("Digite a senha de acesso.");
    }

    setVerificando(true);
    try {
      await syncPullNow({ url: cleanUrl, token: cleanSenha });
      updateSyncConfig({ url: cleanUrl, token: cleanSenha, autoSync: true });
      try {
        localStorage.setItem(WEB_UNLOCKED_KEY, "1");
      } catch {
        // ignore
      }
      onUnlocked();
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Senha incorreta ou não foi possível conectar ao Google Drive.",
      );
    } finally {
      setVerificando(false);
    }
  }

  return (
    <div className="min-h-dvh bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-card border rounded-xl shadow-sm p-6 space-y-5">
        <div className="text-center space-y-2">
          <img
            src="./favicon.png"
            alt="Tropa Yawalapiti"
            className="w-16 h-16 mx-auto rounded-full border bg-primary/5 object-cover"
          />
          <h1 className="font-serif text-2xl text-primary">Tropa Yawalapiti</h1>
          <p className="text-xs text-muted-foreground">
            Ramo Sênior · 46º GELAN - MG · Acesso restrito
          </p>
        </div>

        <form onSubmit={entrar} className="space-y-3.5">
          {mostrarUrl ? (
            <label className="block text-sm">
              URL do Google Apps Script
              <input
                type="url"
                required
                className={`${inputCls} mt-1 text-sm`}
                placeholder="https://script.google.com/macros/s/.../exec"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </label>
          ) : (
            <div className="flex items-center justify-between text-xs text-muted-foreground bg-muted/50 rounded-md px-3 py-2">
              <span className="truncate">Conectado ao Google Drive</span>
              <button
                type="button"
                onClick={() => setMostrarUrl(true)}
                className="text-primary font-medium hover:underline shrink-0 ml-2"
              >
                Alterar URL
              </button>
            </div>
          )}

          <label className="block text-sm">
            Senha de acesso
            <input
              type="password"
              required
              autoFocus={!mostrarUrl}
              className={`${inputCls} mt-1`}
              placeholder="Digite a senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </label>

          {erro && <p className="text-sm text-destructive">{erro}</p>}

          <Button type="submit" className="w-full" disabled={verificando}>
            {verificando ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" /> Verificando...
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" /> Entrar
              </>
            )}
          </Button>
        </form>

        <p className="text-[11px] text-center text-muted-foreground">
          A senha é validada diretamente no Google Drive da tropa.
        </p>
      </div>
    </div>
  );
}
