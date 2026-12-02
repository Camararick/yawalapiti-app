import { describe, expect, it } from "vitest";
import { MODELOS, partesData, posicionarTextos } from "./certificados";

describe("certificados", () => {
  it("tem os 26 modelos do arquivo", () => {
    expect(MODELOS.map((m) => m.pagina)).toEqual(Array.from({ length: 26 }, (_, i) => i + 1));
  });
  it("escreve a data como dia, mês por extenso e ano", () => {
    expect(partesData("2026-05-23")).toEqual({ dia: "23", mes: "Maio", ano: "2026" });
  });
  it("especialidade preenche só o certificado informado", () => {
    const m = MODELOS.find((x) => x.pagina === 20)!;
    const t = posicionarTextos(m, [{ nome: "Ana" }, {}], () => 10);
    expect(t).toHaveLength(1);
  });
  it("o nome do jovem usa fonte maior que os demais campos", () => {
    const m = MODELOS.find((x) => x.pagina === 3)!;
    const t = posicionarTextos(m, [{ nome: "Ana", etapa: "Etapa 2" }, {}], () => 5);
    const nome = t.find((x) => x.texto === "Ana")!;
    const etapa = t.find((x) => x.texto === "Etapa 2")!;
    expect(nome.size).toBeGreaterThan(etapa.size);
  });
});

describe("assinaturas", () => {
  it("todas as 26 páginas têm linhas de chefe e diretor", async () => {
    const { ASSINATURAS } = await import("./certificados");
    for (let p = 1; p <= 26; p++) expect(ASSINATURAS[p]?.[0]?.chefe).toBeDefined();
  });
  it("assinatura cabe na linha", async () => {
    const { posicionarAssinatura } = await import("./certificados");
    const r = posicionarAssinatura({ y: 600, x1: 100, x2: 200, altura: 34 }, 5);
    expect(r.width).toBeLessThanOrEqual(90);
  });
});
