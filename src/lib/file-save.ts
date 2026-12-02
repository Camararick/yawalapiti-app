import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

function blobParaBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.readAsDataURL(blob);
  });
}

function downloadWeb(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/**
 * Salva/compartilha um arquivo binário (ex.: PDF de certificado).
 * No Android (Capacitor), grava em Cache e abre o menu nativo de compartilhamento/visualização.
 * No navegador, dispara o download padrão.
 */
export async function salvarOuCompartilharBlob(blob: Blob, nome: string, titulo?: string) {
  if (Capacitor.isNativePlatform()) {
    const base64 = await blobParaBase64(blob);
    const { uri } = await Filesystem.writeFile({
      path: nome,
      data: base64,
      directory: Directory.Cache,
    });
    await Share.share({
      title: titulo ?? nome,
      url: uri,
      dialogTitle: titulo ?? `Salvar ou compartilhar ${nome}`,
    });
    return;
  }
  downloadWeb(blob, nome);
}

/**
 * Salva/compartilha texto (ex.: backup JSON).
 */
export async function salvarOuCompartilharTexto(conteudo: string, nome: string, mime = "application/json") {
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({
      path: nome,
      data: conteudo,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: nome,
      url: uri,
      dialogTitle: `Exportar ${nome}`,
    });
    return;
  }
  downloadWeb(new Blob([conteudo], { type: mime }), nome);
}
