import { describe, expect, it } from "vitest";
import {
  decidirAcaoSync,
  resumoDados,
  temDadosLocais,
  validarPushManual,
  type SyncDataLike,
} from "@/lib/sync-guard";

function baseVazia(updatedAt?: string): SyncDataLike {
  return {
    updatedAt,
    patrulhas: [
      { id: "galibi", nome: "Galibi" },
      { id: "krenak", nome: "Krenak" },
      { id: "maxakali", nome: "Maxakali" },
      { id: "txucarramae", nome: "Txucarramãe" },
    ],
    jovens: [],
    atividades: [],
    chamadas: {},
    tarefas: [],
    ajustesPontuacao: [],
    assinaturas: {},
    caixaMovimentacoes: [],
  };
}

function comDados(updatedAt = "2026-12-04T18:25:57.849Z"): SyncDataLike {
  return {
    ...baseVazia(updatedAt),
    jovens: [{ id: "j1", nome: "Ana", patrulhaId: "galibi" }],
    atividades: [{ id: "a1", titulo: "Acampamento" }],
  };
}

describe("temDadosLocais e resumoDados", () => {
  it("retorna false para estado inicial padrão e true quando há qualquer dado ou patrulha alterada", () => {
    expect(temDadosLocais(baseVazia())).toBe(false);
    expect(resumoDados(baseVazia())).toBe("Sem registros");

    expect(temDadosLocais({ ...baseVazia(), jovens: [{ id: "1" }] })).toBe(true);
    expect(temDadosLocais({ ...baseVazia(), atividades: [{ id: "1" }] })).toBe(true);
    expect(temDadosLocais({ ...baseVazia(), chamadas: { "2026-12-05": { "1": true } } })).toBe(
      true,
    );
    expect(temDadosLocais({ ...baseVazia(), tarefas: [{ id: "1" }] })).toBe(true);
    expect(temDadosLocais({ ...baseVazia(), ajustesPontuacao: [{ id: "1" }] })).toBe(true);
    expect(temDadosLocais({ ...baseVazia(), caixaMovimentacoes: [{ id: "1" }] })).toBe(true);
    expect(temDadosLocais({ ...baseVazia(), assinaturas: { chefe: "data:image/png;base64,x" } })).toBe(
      true,
    );

    const patrulhasEditadas = baseVazia();
    patrulhasEditadas.patrulhas[0] = { id: "galibi", nome: "Nova Galibi" };
    expect(temDadosLocais(patrulhasEditadas)).toBe(true);

    expect(resumoDados(comDados())).toBe("1 jovem · 1 atividade");
  });
});

describe("decidirAcaoSync", () => {
  it("primeiro acesso com celular vazio e Drive com dados -> baixa do Drive (pull)", () => {
    const decision = decidirAcaoSync({
      deviceInitialized: false,
      localData: baseVazia("2026-12-05T18:00:00.000Z"),
      remoteExists: true,
      remoteData: comDados("2026-12-04T18:25:57.849Z"),
      remoteUpdatedAt: "2026-12-04T18:25:57.849Z",
      pendingSync: false,
    });

    expect(decision).toEqual({
      action: "pull",
      reason: "first_access_remote_has_data",
    });
  });

  it("primeiro acesso com celular tendo dados de teste mais recentes e Drive com dados -> conflito seguro", () => {
    const decision = decidirAcaoSync({
      deviceInitialized: false,
      localData: comDados("2026-12-05T18:00:00.000Z"),
      remoteExists: true,
      remoteData: comDados("2026-12-04T18:25:57.849Z"),
      remoteUpdatedAt: "2026-12-04T18:25:57.849Z",
      pendingSync: true,
    });

    expect(decision).toEqual({
      action: "conflict_first_access",
      reason: "first_access_both_have_data",
    });
  });

  it("primeiro acesso com Drive vazio e celular com dados -> envia para iniciar o Drive (push)", () => {
    const decision = decidirAcaoSync({
      deviceInitialized: false,
      localData: comDados("2026-12-05T18:00:00.000Z"),
      remoteExists: false,
      remoteData: null,
      remoteUpdatedAt: null,
      pendingSync: false,
    });

    expect(decision).toEqual({
      action: "push",
      reason: "first_access_init_drive",
    });
  });

  it("celular inicializado com dados e Drive acidentalmente limpo -> mantém local (não apaga o celular)", () => {
    const decision = decidirAcaoSync({
      deviceInitialized: true,
      localData: comDados("2026-12-04T18:25:57.849Z"),
      remoteExists: true,
      remoteData: baseVazia("2026-12-05T18:00:41.962Z"),
      remoteUpdatedAt: "2026-12-05T18:00:41.962Z",
      pendingSync: false,
    });

    expect(decision).toEqual({
      action: "keep_local_remote_empty",
      reason: "remote_empty_local_has_data",
    });
  });

  it("celular inicializado vazio e Drive com dados -> restaura do Drive (pull)", () => {
    const decision = decidirAcaoSync({
      deviceInitialized: true,
      localData: baseVazia("2026-12-05T18:00:41.962Z"),
      remoteExists: true,
      remoteData: comDados("2026-12-04T18:25:57.849Z"),
      remoteUpdatedAt: "2026-12-04T18:25:57.849Z",
      pendingSync: true,
    });

    expect(decision).toEqual({
      action: "pull",
      reason: "local_empty_restore_remote",
    });
  });
});

describe("validarPushManual", () => {
  it("bloqueia push quando celular está vazio e Drive tem dados mesmo com force: true", () => {
    const check = validarPushManual({
      deviceInitialized: true,
      localData: baseVazia("2026-12-05T19:00:00.000Z"),
      remoteExists: true,
      remoteData: comDados("2026-12-04T18:25:57.849Z"),
      remoteUpdatedAt: "2026-12-04T18:25:57.849Z",
      force: true,
    });

    expect(check.allowed).toBe(false);
  });

  it("bloqueia push quando Drive é mais recente sem force, e permite com force: true quando local tem dados", () => {
    const bloqueado = validarPushManual({
      deviceInitialized: true,
      localData: comDados("2026-12-04T10:00:00.000Z"),
      remoteExists: true,
      remoteData: comDados("2026-12-04T18:25:57.849Z"),
      remoteUpdatedAt: "2026-12-04T18:25:57.849Z",
      force: false,
    });
    expect(bloqueado.allowed).toBe(false);

    const permitidoComForce = validarPushManual({
      deviceInitialized: true,
      localData: comDados("2026-12-04T10:00:00.000Z"),
      remoteExists: true,
      remoteData: comDados("2026-12-04T18:25:57.849Z"),
      remoteUpdatedAt: "2026-12-04T18:25:57.849Z",
      force: true,
    });
    expect(permitidoComForce).toEqual({ allowed: true });
  });
});
