import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import {
  Award,
  Calendar,
  ClipboardCheck,
  Cloud,
  CloudAlert,
  CloudOff,
  Compass,
  LogOut,
  RefreshCw,
  Trophy,
  Wallet,
} from "lucide-react";
import { BackupDialog } from "@/components/BackupDialog";
import { CaixaPanel } from "@/components/CaixaPanel";
import { CalendarioPanel } from "@/components/CalendarioPanel";
import { CertificadosPanel } from "@/components/CertificadosPanel";
import { PatrulhasPanel } from "@/components/PatrulhasPanel";
import { PresencaPanel } from "@/components/PresencaPanel";
import { ProgressaoPanel } from "@/components/ProgressaoPanel";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WEB_UNLOCKED_KEY, WebLockScreen } from "@/components/WebLockScreen";
import { isSyncConfigured } from "@/lib/drive-sync";
import { LocalStoreProvider, useLocalStore } from "@/lib/local-store";

type Aba = "calendario" | "presenca" | "patrulhas" | "caixa" | "certificados" | "progressao";

const ABAS: { id: Aba; label: string; shortLabel: string; icon: typeof Calendar }[] = [
  { id: "calendario", label: "Calendário", shortLabel: "Agenda", icon: Calendar },
  { id: "presenca", label: "Presença", shortLabel: "Presença", icon: ClipboardCheck },
  { id: "patrulhas", label: "Patrulhas", shortLabel: "Patrulhas", icon: Trophy },
  { id: "caixa", label: "Caixa", shortLabel: "Caixa", icon: Wallet },
  { id: "certificados", label: "Certificados", shortLabel: "Certif.", icon: Award },
  { id: "progressao", label: "Progressão", shortLabel: "MAPPA", icon: Compass },
];

const IS_NATIVE = Capacitor.isNativePlatform();

function SyncStatusButton({ onClick }: { onClick: () => void }) {
  const { syncStatus } = useLocalStore();

  const title =
    syncStatus === "syncing"
      ? "Sincronizando com o Google Drive..."
      : syncStatus === "synced"
        ? "Sincronizado com o Google Drive"
        : syncStatus === "pending"
          ? "Alterações aguardando conexão para sincronizar"
          : syncStatus === "error"
            ? "Erro na sincronização com o Google Drive"
            : "Configurar sincronização / backup";

  return (
    <button
      type="button"
      onClick={onClick}
      className="p-2 rounded-md hover:bg-primary-dark transition-colors relative"
      aria-label={title}
      title={title}
    >
      {syncStatus === "syncing" ? (
        <RefreshCw className="w-5 h-5 animate-spin" />
      ) : syncStatus === "error" ? (
        <CloudAlert className="w-5 h-5 text-amber-300" />
      ) : syncStatus === "pending" ? (
        <CloudOff className="w-5 h-5 opacity-90" />
      ) : (
        <Cloud className="w-5 h-5" />
      )}
      {syncStatus === "synced" && (
        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400" />
      )}
      {syncStatus === "pending" && (
        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-300" />
      )}
    </button>
  );
}

function AppContent() {
  const { syncConfig, updateSyncConfig, syncPullNow } = useLocalStore();
  const [aba, setAba] = useState<Aba>("calendario");
  const [backupOpen, setBackupOpen] = useState(false);
  const [webUnlocked, setWebUnlocked] = useState(() => {
    if (IS_NATIVE) return true;
    try {
      return localStorage.getItem(WEB_UNLOCKED_KEY) === "1" && isSyncConfigured(syncConfig);
    } catch {
      return false;
    }
  });

  // Na versão web já desbloqueada, busca dados atualizados do Drive ao abrir (se não houver pendência local)
  useEffect(() => {
    if (!IS_NATIVE && webUnlocked && isSyncConfigured(syncConfig) && !syncConfig.pendingSync) {
      void syncPullNow().catch(() => undefined);
    }
    // Executa apenas ao abrir / desbloquear
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webUnlocked]);

  function bloquearWeb() {
    try {
      localStorage.removeItem(WEB_UNLOCKED_KEY);
    } catch {
      // ignore
    }
    updateSyncConfig({ token: "" });
    setWebUnlocked(false);
  }

  if (!IS_NATIVE && !webUnlocked) {
    return <WebLockScreen onUnlocked={() => setWebUnlocked(true)} />;
  }

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <header
        className="bg-primary text-primary-foreground shadow-sm sticky top-0 z-50"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="./favicon.png"
              alt="Tropa Yawalapiti"
              className="w-8 h-8 rounded-full bg-primary-foreground/10 object-cover shrink-0"
            />
            <div className="font-serif text-base sm:text-lg leading-tight truncate">
              Tropa Yawalapiti
              <div className="text-[11px] opacity-80 font-sans truncate">
                Ramo Sênior · 46º GELAN - MG
              </div>
            </div>
          </div>

          {/* Navegação desktop */}
          <nav className="hidden md:flex items-center gap-1">
            {ABAS.map((item) => {
              const active = aba === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAba(item.id)}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    active
                      ? "bg-primary-foreground text-primary keep-primary-text"
                      : "hover:bg-primary-dark"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1 shrink-0">
            <SyncStatusButton onClick={() => setBackupOpen(true)} />
            <ThemeToggle className="hover:bg-primary-dark" />
            {!IS_NATIVE && (
              <button
                type="button"
                onClick={bloquearWeb}
                className="p-2 rounded-md hover:bg-primary-dark transition-colors"
                aria-label="Sair e bloquear acesso"
                title="Sair e bloquear acesso"
              >
                <LogOut className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main
        className={`flex-1 max-w-5xl w-full mx-auto px-3 sm:px-4 pt-4 pb-24 md:pb-8 ${
          aba === "progressao" ? "px-2 sm:px-4 pt-2" : ""
        }`}
      >
        {aba === "calendario" && <CalendarioPanel />}
        {aba === "presenca" && <PresencaPanel />}
        {aba === "patrulhas" && <PatrulhasPanel />}
        {aba === "caixa" && <CaixaPanel />}
        {aba === "certificados" && <CertificadosPanel />}
        {aba === "progressao" && <ProgressaoPanel />}
      </main>

      {/* Barra de navegação inferior (mobile / Android) */}
      <nav
        aria-label="Navegação principal"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-card/95 backdrop-blur border-t"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="grid grid-cols-6">
          {ABAS.map((item) => {
            const Icon = item.icon;
            const active = aba === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setAba(item.id);
                  window.scrollTo({ top: 0 });
                }}
                className={`flex flex-col items-center justify-center py-2 px-0.5 gap-0.5 text-[10px] font-medium transition-colors ${
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? "stroke-[2.4]" : ""}`} />
                <span className="truncate max-w-full">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <BackupDialog open={backupOpen} onOpenChange={setBackupOpen} />
    </div>
  );
}

export function App() {
  return (
    <LocalStoreProvider>
      <AppContent />
    </LocalStoreProvider>
  );
}
