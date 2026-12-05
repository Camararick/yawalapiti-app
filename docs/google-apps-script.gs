/**
 * Sincronização automática do app Tropa Yawalapiti com o Google Drive.
 * Inclui proteção contra sobrescrita por dados vazios e backups automáticos
 * na subpasta "yawalapiti-backups".
 *
 * Como configurar / atualizar:
 * 1. Acesse https://script.google.com e abra seu projeto (ou clique em "Novo projeto").
 * 2. Apague o código existente e cole TODO este arquivo.
 * 3. Altere SECRET_TOKEN abaixo para a sua senha/chave secreta.
 * 4. Para primeira implantação: "Implantar" -> "Nova implantação" -> "App da Web"
 *    ("Executar como: Eu", "Quem pode acessar: Qualquer pessoa").
 * 5. Para atualizar sem mudar a URL: "Implantar" -> "Gerenciar implantações" ->
 *    ícone de lápis -> "Versão: Nova versão" -> "Implantar".
 */

const SECRET_TOKEN = "TROQUE_POR_UMA_SENHA_SECRETA";
const FILE_NAME = "yawalapiti-dados.json";
const BACKUP_FOLDER_NAME = "yawalapiti-backups";
const MAX_BACKUPS = 30;
const MIN_BACKUP_INTERVAL_MS = 15 * 60 * 1000;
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

function getBackupFolder(parentFolder) {
  const folders = parentFolder.getFoldersByName(BACKUP_FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  return parentFolder.createFolder(BACKUP_FOLDER_NAME);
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

function contarRegistros(data) {
  if (!data || typeof data !== "object") return 0;
  var total = 0;
  if (Array.isArray(data.jovens)) total += data.jovens.length;
  if (Array.isArray(data.atividades)) total += data.atividades.length;
  if (data.chamadas && typeof data.chamadas === "object") {
    total += Object.keys(data.chamadas).length;
  }
  if (Array.isArray(data.tarefas)) total += data.tarefas.length;
  if (Array.isArray(data.ajustesPontuacao)) total += data.ajustesPontuacao.length;
  if (Array.isArray(data.caixaMovimentacoes)) total += data.caixaMovimentacoes.length;
  if (data.assinaturas && typeof data.assinaturas === "object") {
    if (data.assinaturas.chefe) total += 1;
    if (data.assinaturas.diretor) total += 1;
  }
  var padraoIds = ["galibi", "krenak", "maxakali", "txucarramae"];
  var padraoNomes = ["Galibi", "Krenak", "Maxakali", "Txucarramãe"];
  if (Array.isArray(data.patrulhas)) {
    if (data.patrulhas.length !== padraoIds.length) {
      total += 1;
    } else {
      for (var i = 0; i < padraoIds.length; i++) {
        var p = data.patrulhas[i];
        if (!p || p.id !== padraoIds[i] || p.nome !== padraoNomes[i]) {
          total += 1;
          break;
        }
      }
    }
  }
  return total;
}

function listarArquivosBackupOrdenados(backupFolder) {
  var lista = [];
  var files = backupFolder.getFiles();
  while (files.hasNext()) {
    var f = files.next();
    lista.push(f);
  }
  lista.sort(function (a, b) {
    return b.getLastUpdated().getTime() - a.getLastUpdated().getTime();
  });
  return lista;
}

function criarBackupSeNecessario(parentFolder, existingText, existingData, incomingData, newJsonText) {
  if (!existingText || !existingData) return;
  var existingCount = contarRegistros(existingData);
  if (existingCount === 0) return;

  var backupFolder = getBackupFolder(parentFolder);
  var backups = listarArquivosBackupOrdenados(backupFolder);
  var incomingCount = contarRegistros(incomingData);
  var ultimoMs = backups.length > 0 ? backups[0].getLastUpdated().getTime() : 0;
  var agoraMs = new Date().getTime();

  var deveCriar =
    backups.length === 0 ||
    incomingCount < existingCount ||
    agoraMs - ultimoMs >= MIN_BACKUP_INTERVAL_MS;

  if (!deveCriar) return;

  var stamp = Utilities.formatDate(new Date(), "America/Sao_Paulo", "yyyy-MM-dd_HH-mm-ss");
  var nome = "yawalapiti-backup-" + stamp + ".json";
  backupFolder.createFile(nome, existingText, MimeType.PLAIN_TEXT);

  // Mantém no máximo MAX_BACKUPS arquivos
  var atualizados = listarArquivosBackupOrdenados(backupFolder);
  for (var i = MAX_BACKUPS; i < atualizados.length; i++) {
    atualizados[i].setTrashed(true);
  }
}

/** Baixar dados ou listar/baixar backups do Drive (GET ?token=...) */
function doGet(e) {
  var params = (e && e.parameter) || {};
  var token = params.token || "";
  if (token !== SECRET_TOKEN) {
    return jsonResponse({ ok: false, error: "Token inválido." });
  }

  try {
    var folder = getTargetFolder();
    var action = params.action || "";

    if (action === "listBackups") {
      var backupFolder = getBackupFolder(folder);
      var arquivos = listarArquivosBackupOrdenados(backupFolder);
      var out = [];
      for (var i = 0; i < arquivos.length; i++) {
        var f = arquivos[i];
        out.push({
          id: f.getId(),
          name: f.getName(),
          updatedAt: f.getLastUpdated().toISOString(),
          size: f.getSize(),
        });
      }
      return jsonResponse({ ok: true, backups: out });
    }

    if (action === "getBackup") {
      var targetId = params.id || "";
      if (!targetId) {
        return jsonResponse({ ok: false, error: "ID do backup não informado." });
      }
      var bFolder = getBackupFolder(folder);
      var bFiles = bFolder.getFiles();
      while (bFiles.hasNext()) {
        var bf = bFiles.next();
        if (bf.getId() === targetId) {
          var bText = bf.getBlob().getDataAsString("UTF-8");
          return jsonResponse({
            ok: true,
            updatedAt: bf.getLastUpdated().toISOString(),
            data: JSON.parse(bText),
          });
        }
      }
      return jsonResponse({ ok: false, error: "Backup não encontrado na pasta de backups." });
    }

    var file = findDataFile(folder);
    if (!file) {
      return jsonResponse({ ok: true, exists: false, data: null });
    }
    var content = file.getBlob().getDataAsString("UTF-8");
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

/** Enviar dados para o Drive (POST com body JSON { token, data, force, allowEmpty }) */
function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (body.token !== SECRET_TOKEN) {
      return jsonResponse({ ok: false, error: "Token inválido." });
    }
    if (!body.data || typeof body.data !== "object") {
      return jsonResponse({ ok: false, error: "Dados inválidos." });
    }

    var folder = getTargetFolder();
    var jsonText = JSON.stringify(body.data, null, 2);
    var existing = findDataFile(folder);

    if (existing) {
      var existingText = "";
      var existingData = null;
      try {
        existingText = existing.getBlob().getDataAsString("UTF-8");
        existingData = JSON.parse(existingText);
      } catch (parseErr) {
        existingData = null;
      }

      if (existingData) {
        var existingCount = contarRegistros(existingData);
        var incomingCount = contarRegistros(body.data);

        // Proteção anti-wipe: nunca permite que dados vazios apaguem registros existentes
        if (existingCount > 0 && incomingCount === 0 && body.allowEmpty !== true) {
          return jsonResponse({
            ok: false,
            code: "BLOCKED_EMPTY_OVERWRITE",
            error:
              "Envio bloqueado pelo servidor: o Google Drive já contém dados e o envio recebido está vazio. Baixe do Drive primeiro.",
          });
        }

        // Proteção por timestamp: bloqueia envio mais antigo sem force: true
        if (body.force !== true && existingData.updatedAt && body.data.updatedAt) {
          var existingMs = Date.parse(existingData.updatedAt);
          var incomingMs = Date.parse(body.data.updatedAt);
          if (!isNaN(existingMs) && !isNaN(incomingMs) && existingMs > incomingMs) {
            return jsonResponse({
              ok: false,
              code: "REMOTE_NEWER",
              error: "O Google Drive possui dados mais recentes. Sincronize antes de enviar.",
            });
          }
        }

        criarBackupSeNecessario(folder, existingText, existingData, body.data, jsonText);
      }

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
