import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

export function ProgressaoPanel() {
  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  if (!online) {
    return (
      <div className="bg-card border rounded-lg p-6 text-center space-y-2 my-6">
        <WifiOff className="w-8 h-8 mx-auto text-muted-foreground" />
        <h2 className="font-serif text-lg text-primary">Sem conexão com a internet</h2>
        <p className="text-sm text-muted-foreground">
          A aba de Progressão carrega o guia externo do MAPPA (wolfloiz.github.io/mappa-v2).
          Conecte-se à internet para visualizá-la.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full h-[calc(100dvh-132px)] min-h-[480px] rounded-lg overflow-hidden border bg-background">
      <iframe
        src="https://wolfloiz.github.io/mappa-v2/"
        title="Progressão Sênior"
        className="w-full h-full border-0"
      />
    </div>
  );
}
