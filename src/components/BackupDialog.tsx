import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  History,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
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
import type { DriveBackupInfo } from "@/lib/drive-sync";
import { salvarOuCompartilharTexto } from "@/lib/file-save";
import { useLocalStore } from "@/lib/local-store";

const inputCls = "w-full border rounded-md px-3 py-2 text-sm bg-background";

function fmtTamanhoBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1).replace(".", ",")} KB`;
}

export function BackupDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const {
    localBackups,
    restoreLocalBackup,
    removeLocalBackup,
    exportBackup,
    importBackup,
    syncConfig,
    syncStatus,
    syncError,
    updateSyncConfig,
    syncNow,
    syncPushNow,
    syncPullNow,
    listRemoteBackups,
    restoreRemoteBackup,
  } = useLocalStore();

  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(syncConfig.url);
  const [token, setToken] = useState(syncConfig.token);
  const [autoSync, setAutoSync] = useState(syncConfig.autoSync);
  const [ocupado, setOcupado] = useState(false);
  const [mostrarAvancado, setMostrarAvancado] = useState(false);
  const [driveBackups, setDriveBackups] = useState<DriveBackupInfo[] | null>(null);
  const [carregandoDriveBackups, setCarregandoDriveBackups] = useState(false);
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

  async function sincronizarSeguro() {
    setMsg(null);
    setErro(null);
    salvarConfig();
    setOcupado(true);
    try {
      const res = await syncNow({ url, token });
      if (res.action === "conflict_first_access" || res.action === "keep_local_remote_empty") {
        setErro(res.message);
        setMostrarAvancado(true);
      } else {
        setMsg(res.message);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao sincronizar com o Google Drive.");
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
        "Baixar os dados do Google Drive substituirá os dados atuais deste aparelho (um backup local será salvo automaticamente antes). Deseja continuar?",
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

  async function forcarEnvio() {
    setMsg(null);
    setErro(null);
    salvarConfig();
    if (!syncConfig.deviceInitialized) {
      if (
        !confirm(
          "ATENÇÃO (Primeiro acesso): forçar o envio substituirá os dados que já existem no Google Drive pelos dados deste aparelho. Tem certeza que deseja continuar?",
        )
      ) {
        return;
      }
    } else if (
      !confirm(
        "Forçar envio sobrescreverá o arquivo do Google Drive com os dados deste aparelho. Continuar?",
      )
    ) {
      return;
    }
    setOcupado(true);
    try {
      await syncPushNow({ url, token, force: true });
      setMsg("Dados enviados para o Google Drive com sucesso!");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao enviar para o Google Drive.");
    } finally {
      setOcupado(false);
    }
  }

  async function carregarBackupsDrive() {
    setMsg(null);
    setErro(null);
    salvarConfig();
    setCarregandoDriveBackups(true);
    try {
      const lista = await listRemoteBackups({ url, token });
      setDriveBackups(lista);
      if (lista.length === 0) {
        setMsg("Nenhum backup automático encontrado ainda na pasta yawalapiti-backups do Drive.");
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao buscar backups no Google Drive.");
    } finally {
      setCarregandoDriveBackups(false);
    }
  }

  async function restaurarBackupDrive(bkp: DriveBackupInfo) {
    setMsg(null);
    setErro(null);
    if (
      !confirm(
        `Restaurar o backup "${bkp.name}"? Um backup local dos dados atuais será salvo antes e o arquivo principal do Drive será atualizado.`,
      )
    ) {
      return;
    }
    setOcupado(true);
    try {
      await restoreRemoteBackup(bkp.id, { url, token });
      setMsg("Backup do Google Drive restaurado com sucesso!");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao restaurar backup do Drive.");
    } finally {
      setOcupado(false);
    }
  }

  function restaurarBackupLocal(id: string, motivo: string) {
    setMsg(null);
    setErro(null);
    if (
      !confirm(
        `Restaurar este backup local ("${motivo}")? Os dados atuais serão salvos em um novo snapshot antes da restauração.`,
      )
    ) {
      return;
    }
    try {
      restoreLocalBackup(id);
      setMsg("Backup local restaurado com sucesso!");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao restaurar backup local.");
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
            Sincronize automaticamente o arquivo <code>yawalapiti-dados.json</code> no Google Drive
            com proteção contra perda de dados e backups automáticos.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          {!syncConfig.deviceInitialized && (
            <div className="bg-primary/10 border border-primary/25 rounded-lg p-3 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>
                <strong>Primeiro acesso:</strong> ao conectar, o app vai conferir e baixar os dados
                já salvos no Google Drive automaticamente, sem apagar o Drive.
              </span>
            </div>
          )}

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
                          ? "Atenção / Erro"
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

            <Button
              type="button"
              className="w-full"
              disabled={ocupado || syncStatus === "syncing"}
              onClick={sincronizarSeguro}
            >
              {ocupado || syncStatus === "syncing" ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              {!syncConfig.deviceInitialized ? "Conectar e sincronizar" : "Sincronizar agora"}
            </Button>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setMostrarAvancado((v) => !v)}
                className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1"
              >
                {mostrarAvancado ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
                Opções avançadas
              </button>

              {mostrarAvancado && (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={ocupado || syncStatus === "syncing"}
                    onClick={baixarDoDrive}
                  >
                    <CloudDownload className="w-4 h-4" /> Baixar do Drive
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={ocupado || syncStatus === "syncing"}
                    onClick={forcarEnvio}
                  >
                    <CloudUpload className="w-4 h-4" /> Forçar envio
                  </Button>
                </div>
              )}
            </div>
          </div>

          {(erro || syncError) && (
            <div className="bg-destructive/10 border border-destructive/25 rounded-md p-2.5 text-xs text-destructive flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{erro ?? syncError}</span>
            </div>
          )}
          {msg && <p className="text-sm text-primary font-medium">{msg}</p>}

          {/* Backups automáticos (Recuperação) */}
          <div className="border-t pt-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <History className="w-4 h-4 text-primary" /> Backups automáticos (Recuperação)
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={carregandoDriveBackups || ocupado}
                onClick={carregarBackupsDrive}
              >
                {carregandoDriveBackups ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CloudDownload className="w-3.5 h-3.5" />
                )}
                Ver do Drive
              </Button>
            </div>

            {driveBackups && driveBackups.length > 0 && (
              <div className="bg-muted/40 border rounded-md p-2.5 space-y-2">
                <div className="text-[11px] font-medium text-muted-foreground">
                  Backups no Google Drive (yawalapiti-backups):
                </div>
                <ul className="divide-y text-xs max-h-40 overflow-y-auto">
                  {driveBackups.map((b) => (
                    <li key={b.id} className="py-1.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium truncate">{fmtDataHora(b.updatedAt)}</div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {b.name} {b.size ? `· ${fmtTamanhoBytes(b.size)}` : ""}
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={ocupado}
                        onClick={() => restaurarBackupDrive(b)}
                      >
                        <RotateCcw className="w-3 h-3" /> Restaurar
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-muted-foreground">
                Snapshots salvos neste aparelho ({localBackups.length}/5):
              </div>
              {localBackups.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Um snapshot automático é criado sempre antes de substituir os dados locais.
                </p>
              ) : (
                <ul className="divide-y border rounded-md px-2.5 bg-card text-xs">
                  {localBackups.map((b) => (
                    <li key={b.id} className="py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium truncate">
                          {fmtDataHora(b.savedAt)} · {b.motivo}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">{b.resumo}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => restaurarBackupLocal(b.id, b.motivo)}
                        >
                          <RotateCcw className="w-3 h-3" /> Restaurar
                        </Button>
                        <button
                          type="button"
                          onClick={() => removeLocalBackup(b.id)}
                          className="p-1.5 text-muted-foreground hover:text-destructive"
                          aria-label="Excluir snapshot"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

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
