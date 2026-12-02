import { useEffect, useRef, useState } from "react";
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  RefreshCw,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { dataISOEmBrasilia, fmtDataHora } from "@/lib/data-format";
import { salvarOuCompartilharTexto } from "@/lib/file-save";
import { useLocalStore } from "@/lib/local-store";

const inputCls = "w-full border rounded-md px-3 py-2 text-sm bg-background";

export function BackupDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const {
    exportBackup,
    importBackup,
    syncConfig,
    syncStatus,
    syncError,
    updateSyncConfig,
    syncPushNow,
    syncPullNow,
  } = useLocalStore();

  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(syncConfig.url);
  const [token, setToken] = useState(syncConfig.token);
  const [autoSync, setAutoSync] = useState(syncConfig.autoSync);
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setUrl(syncConfig.url);
      setToken(syncConfig.token);
      setAutoSync(syncConfig.autoSync);
      setMsg(null);
      setErro(null);
    }
  }, [open, syncConfig.url, syncConfig.token, syncConfig.autoSync]);

  function salvarConfig() {
    updateSyncConfig({ url: url.trim(), token: token.trim(), autoSync });
  }

  async function enviarAgora() {
    setMsg(null);
    setErro(null);
    salvarConfig();
    setOcupado(true);
    try {
      await syncPushNow({ url, token });
      setMsg("Dados enviados para o Google Drive com sucesso!");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao enviar para o Google Drive.");
    } finally {
      setOcupado(false);
    }
  }

  async function baixarDoDrive() {
    setMsg(null);
    setErro(null);
    salvarConfig();
    if (
      !confirm(
        "Baixar os dados do Google Drive substituirá os dados atuais deste aparelho. Deseja continuar?",
      )
    ) {
      return;
    }
    setOcupado(true);
    try {
      const encontrou = await syncPullNow({ url, token });
      setMsg(
        encontrou
          ? "Dados restaurados do Google Drive com sucesso!"
          : "Nenhum arquivo encontrado ainda no Google Drive.",
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao baixar do Google Drive.");
    } finally {
      setOcupado(false);
    }
  }

  async function exportarArquivo() {
    setMsg(null);
    setErro(null);
    try {
      const json = exportBackup();
      const nome = `yawalapiti-backup-${dataISOEmBrasilia()}.json`;
      await salvarOuCompartilharTexto(json, nome);
      setMsg("Backup .json exportado!");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao exportar backup.");
    }
  }

  async function importarArquivo(file: File | undefined) {
    if (!file) return;
    setMsg(null);
    setErro(null);
    try {
      const texto = await file.text();
      if (!confirm("Restaurar este backup substituirá todos os dados atuais. Continuar?")) {
        return;
      }
      importBackup(texto);
      setMsg("Backup restaurado com sucesso!");
    } catch {
      setErro("Arquivo inválido. Selecione um arquivo .json exportado por este app.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-primary flex items-center gap-2">
            <Cloud className="w-5 h-5" /> Sincronização e Backup
          </DialogTitle>
          <DialogDescription>
            Sincronize automaticamente o arquivo <code>yawalapiti-dados.json</code> no seu Google
            Drive via Apps Script. O app continua funcionando 100% offline.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          <div className="border rounded-lg p-3 space-y-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Status:{" "}
                <strong className="text-foreground">
                  {syncStatus === "syncing"
                    ? "Sincronizando..."
                    : syncStatus === "synced"
                      ? "Sincronizado"
                      : syncStatus === "pending"
                        ? "Aguardando internet"
                        : syncStatus === "error"
                          ? "Erro na sincronização"
                          : syncStatus === "disabled"
                            ? "Não configurado"
                            : "Pronto"}
                </strong>
              </span>
              {syncConfig.lastSyncAt && <span>{fmtDataHora(syncConfig.lastSyncAt)}</span>}
            </div>

            <label className="block text-sm">
              URL do Google Apps Script
              <input
                type="url"
                className={`${inputCls} mt-1`}
                placeholder="https://script.google.com/macros/s/.../exec"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onBlur={salvarConfig}
              />
            </label>

            <label className="block text-sm">
              Token secreto
              <input
                type="password"
                className={`${inputCls} mt-1`}
                placeholder="Mesmo SECRET_TOKEN do script"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                onBlur={salvarConfig}
              />
            </label>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => {
                  setAutoSync(e.target.checked);
                  updateSyncConfig({
                    url: url.trim(),
                    token: token.trim(),
                    autoSync: e.target.checked,
                  });
                }}
              />
              Sincronizar automaticamente ao alterar dados
            </label>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                disabled={ocupado || syncStatus === "syncing"}
                onClick={enviarAgora}
              >
                {ocupado ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <CloudUpload className="w-4 h-4" />
                )}
                Enviar agora
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={ocupado || syncStatus === "syncing"}
                onClick={baixarDoDrive}
              >
                <CloudDownload className="w-4 h-4" /> Baixar do Drive
              </Button>
            </div>
          </div>

          {(erro || syncError) && (
            <p className="text-sm text-destructive">{erro ?? syncError}</p>
          )}
          {msg && <p className="text-sm text-primary font-medium">{msg}</p>}

          <div className="border-t pt-3 space-y-2">
            <div className="text-xs font-medium text-muted-foreground">
              Backup manual em arquivo (opcional)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" size="sm" variant="outline" onClick={exportarArquivo}>
                <Download className="w-4 h-4" /> Exportar .json
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => importarArquivo(e.target.files?.[0])}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="w-4 h-4" /> Importar .json
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
