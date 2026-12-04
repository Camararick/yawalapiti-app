import { describe, expect, it } from "vitest";
import { distribuirEntradaCaixa } from "@/lib/local-store";

describe("distribuirEntradaCaixa", () => {
  const patrulhas = ["galibi", "krenak", "maxakali", "txucarramae"];

  it("distribui valores exatos em 30% / 40% / 30% dividido igualmente nas 4 patrulhas", () => {
    expect(distribuirEntradaCaixa(10000, patrulhas)).toEqual({
      escotistasCentavos: 3000,
      tropaCentavos: 4000,
      porPatrulhaCentavos: 750,
      patrulhasCentavos: 3000,
      patrulhasDetalhes: {
        galibi: 750,
        krenak: 750,
        maxakali: 750,
        txucarramae: 750,
      },
    });
  });

  it("arredonda para baixo em centavos inclusive na divisão das 4 patrulhas", () => {
    // R$ 1,00 (100 centavos): 30% = 30 -> 30 / 4 = 7,5 -> 7 centavos por patrulha (total 28)
    expect(distribuirEntradaCaixa(100, patrulhas)).toEqual({
      escotistasCentavos: 30,
      tropaCentavos: 40,
      porPatrulhaCentavos: 7,
      patrulhasCentavos: 28,
      patrulhasDetalhes: {
        galibi: 7,
        krenak: 7,
        maxakali: 7,
        txucarramae: 7,
      },
    });

    // R$ 10,03 (1003 centavos): 30% = 300 -> 300 / 4 = 75 por patrulha (total 300); 40% = 401
    expect(distribuirEntradaCaixa(1003, patrulhas)).toEqual({
      escotistasCentavos: 300,
      tropaCentavos: 401,
      porPatrulhaCentavos: 75,
      patrulhasCentavos: 300,
      patrulhasDetalhes: {
        galibi: 75,
        krenak: 75,
        maxakali: 75,
        txucarramae: 75,
      },
    });
  });

  it("retorna zeros para valor zero", () => {
    expect(distribuirEntradaCaixa(0, patrulhas)).toEqual({
      escotistasCentavos: 0,
      tropaCentavos: 0,
      porPatrulhaCentavos: 0,
      patrulhasCentavos: 0,
      patrulhasDetalhes: {
        galibi: 0,
        krenak: 0,
        maxakali: 0,
        txucarramae: 0,
      },
    });
  });
});
