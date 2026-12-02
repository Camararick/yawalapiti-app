/**
 * Sincronização automática do app Tropa Yawalapiti com o Google Drive.
 *
 * Como configurar (leva ~2 minutos):
 * 1. Acesse https://script.google.com e clique em "Novo projeto".
 * 2. Apague o código inicial e cole TODO este arquivo.
 * 3. Altere SECRET_TOKEN abaixo para uma senha/chave secreta sua (ex.: "yawalapiti-2026-secreto").
 * 4. Clique em "Implantar" -> "Nova implantação".
 * 5. Em "Selecionar tipo", escolha "App da Web".
 * 6. Em "Executar como", deixe "Eu".
 * 7. Em "Quem pode acessar", escolha "Qualquer pessoa" (o acesso continua protegido pelo SECRET_TOKEN).
 * 8. Clique em "Implantar", autorize o acesso ao seu Google Drive e copie a "URL do app da Web".
 * 9. Cole a URL e o mesmo SECRET_TOKEN nas configurações de Sincronização do app Tropa Yawalapiti.
 */

const SECRET_TOKEN = "TROQUE_POR_UMA_SENHA_SECRETA";
const FILE_NAME = "yawalapiti-dados.json";
// Pasta "Escoteiro" no seu Google Drive (deixe "" para salvar na raiz do Drive):
const FOLDER_ID = "";

function getTargetFolder() {
  if (FOLDER_ID) {
    try {
      return DriveApp.getFolderById(FOLDER_ID);
    } catch (e) {
      // Se não encontrar a pasta, usa a raiz do Drive
    }
  }
  return DriveApp.getRootFolder();
}

function findDataFile(folder) {
  const files = folder.getFilesByName(FILE_NAME);
  return files.hasNext() ? files.next() : null;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/** Baixar dados do Drive (GET ?token=...) */
function doGet(e) {
  const token = (e && e.parameter && e.parameter.token) || "";
  if (token !== SECRET_TOKEN) {
    return jsonResponse({ ok: false, error: "Token inválido." });
  }

  try {
    const folder = getTargetFolder();
    const file = findDataFile(folder);
    if (!file) {
      return jsonResponse({ ok: true, exists: false, data: null });
    }
    const content = file.getBlob().getDataAsString("UTF-8");
    return jsonResponse({
      ok: true,
      exists: true,
      updatedAt: file.getLastUpdated().toISOString(),
      data: JSON.parse(content),
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

/** Enviar dados para o Drive (POST com body JSON { token, data }) */
function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (body.token !== SECRET_TOKEN) {
      return jsonResponse({ ok: false, error: "Token inválido." });
    }
    if (!body.data || typeof body.data !== "object") {
      return jsonResponse({ ok: false, error: "Dados inválidos." });
    }

    const folder = getTargetFolder();
    const jsonText = JSON.stringify(body.data, null, 2);
    const existing = findDataFile(folder);

    if (existing) {
      existing.setContent(jsonText);
    } else {
      folder.createFile(FILE_NAME, jsonText, MimeType.PLAIN_TEXT);
    }

    return jsonResponse({
      ok: true,
      savedAt: new Date().toISOString(),
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}
