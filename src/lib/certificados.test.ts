import { describe, expect, it } from "vitest";
import { MODELOS, partesData, posicionarTextos } from "./certificados";

describe("certificados", () => {
  it("tem os 26 modelos antigos e os 10 novos com IDs únicos", () => {
    const antigos = MODELOS.filter((m) => m.arquivo === "modelos.pdf");
    const novos = MODELOS.filter((m) => m.arquivo === "modelos-novos.pdf");
    expect(antigos.map((m) => m.pagina)).toEqual(Array.from({ length: 26 }, (_, i) => i + 1));
    expect(novos.map((m) => m.pagina)).toEqual(Array.from({ length: 10 }, (_, i) => i + 1));
    expect(new Set(MODELOS.map((m) => m.id)).size).toBe(36);
  });

  it("escreve a data como dia, mês por extenso e ano", () => {
    expect(partesData("2026-05-23")).toEqual({ dia: "23", mes: "Maio", ano: "2026" });
  });

  it("especialidade e progressão novos preenchem só o certificado informado", () => {
    for (const id of ["p20", "n1", "n5"]) {
      const m = MODELOS.find((x) => x.id === id)!;
      const t = posicionarTextos(m, [{ nome: "Ana" }, {}], () => 10);
      expect(t).toHaveLength(1);
    }
  });

  it("o nome do jovem usa fonte maior que os demais campos", () => {
    for (const id of ["p3", "n3"]) {
      const m = MODELOS.find((x) => x.id === id)!;
      const t = posicionarTextos(m, [{ nome: "Ana", etapa: "Etapa 2" }, {}], () => 5);
      const nome = t.find((x) => x.texto === "Ana")!;
      const etapa = t.find((x) => x.texto === "Etapa 2")!;
      expect(nome.size).toBeGreaterThan(etapa.size);
    }
  });

  it("especialidade Sênior e Pioneiro repete o tema na segunda metade e deixa campos extras opcionais", () => {
    const m = MODELOS.find((x) => x.id === "n7")!;
    const t = posicionarTextos(
      m,
      [{ nome: "Carlos", especialidade: "Astronomia" }],
      (s, size) => s.length * size * 0.5,
    );
    const ocorrencias = t.filter((x) => x.texto === "Astronomia");
    expect(ocorrencias).toHaveLength(2);
    // Frente (metade superior da folha) e verso/Tema (metade inferior da folha)
    expect(ocorrencias.some((x) => x.y > 421)).toBe(true);
    expect(ocorrencias.some((x) => x.y < 421)).toBe(true);
    // Apenas nome + 2x especialidade, nenhum campo opcional vazio emitido
    expect(t).toHaveLength(3);
  });

  it("quebra texto longo e quebras de linha nas etapas da especialidade Sênior/Pioneiro", () => {
    const m = MODELOS.find((x) => x.id === "n7")!;
    const medir = (s: string, size: number) => s.length * size * 0.55;
    const texto =
      "Pesquisa bibliográfica aprofundada sobre constelações;\nObservação noturna com binóculo e luneta no acampamento;\nRegistro completo em caderno de campo.";
    const t = posicionarTextos(m, [{ conhecer: texto }], medir);
    expect(t.length).toBeGreaterThanOrEqual(2);
    expect(t.length).toBeLessThanOrEqual(3);
    expect(t.every((item) => !item.texto.includes("\n"))).toBe(true);

    const textoEnorme = Array(18).fill("palavraLongaTeste").join(" ");
    const tEnorme = posicionarTextos(m, [{ conhecer: textoEnorme }], medir);
    expect(tEnorme).toHaveLength(3);
    expect(tEnorme[0]!.size).toBeLessThan(9);
  });
});

describe("assinaturas", () => {
  it("todos os 36 modelos têm linhas de chefe e diretor para todos os slots", async () => {
    const { ASSINATURAS } = await import("./certificados");
    for (const m of MODELOS) {
      const slots = ASSINATURAS[m.id];
      expect(slots).toBeDefined();
      expect(slots).toHaveLength(m.slots.length);
      for (const s of slots!) {
        expect(s.chefe).toBeDefined();
        expect(s.diretor).toBeDefined();
      }
    }
  });

  it("respeita a ordem das assinaturas nas novas insígnias", async () => {
    const { ASSINATURAS } = await import("./certificados");
    expect(ASSINATURAS.n8![0]!.diretor.x1).toBeLessThan(ASSINATURAS.n8![0]!.chefe.x1);
    expect(ASSINATURAS.n9![0]!.chefe.x1).toBeLessThan(ASSINATURAS.n9![0]!.diretor.x1);
    expect(ASSINATURAS.n10![0]!.chefe.x1).toBeLessThan(ASSINATURAS.n10![0]!.diretor.x1);
  });

  it("assinatura cabe na linha", async () => {
    const { posicionarAssinatura } = await import("./certificados");
    const r = posicionarAssinatura({ y: 600, x1: 100, x2: 200, altura: 34 }, 5);
    expect(r.width).toBeLessThanOrEqual(90);
  });
});
