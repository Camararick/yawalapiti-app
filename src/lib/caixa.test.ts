import { describe, expect, it } from "vitest";
import { distribuirEntradaCaixa } from "@/lib/local-store";

describe("distribuirEntradaCaixa", () => {
  it("distribui valores exatos em 30% / 40% / 30%", () => {
    expect(distribuirEntradaCaixa(10000)).toEqual({
      escotistasCentavos: 3000,
      tropaCentavos: 4000,
      patrulhasCentavos: 3000,
    });
  });

  it("arredonda para baixo em centavos quando a divisão não é exata", () => {
    // R$ 10,03 (1003 centavos): 30% = 300.9 -> 300; 40% = 401.2 -> 401; 30% = 300.9 -> 300
    expect(distribuirEntradaCaixa(1003)).toEqual({
      escotistasCentavos: 300,
      tropaCentavos: 401,
      patrulhasCentavos: 300,
    });

    // R$ 0,03 (3 centavos): 30% = 0.9 -> 0; 40% = 1.2 -> 1; 30% = 0.9 -> 0
    expect(distribuirEntradaCaixa(3)).toEqual({
      escotistasCentavos: 0,
      tropaCentavos: 1,
      patrulhasCentavos: 0,
    });
  });

  it("retorna zeros para valores inválidos ou zero", () => {
    expect(distribuirEntradaCaixa(0)).toEqual({
      escotistasCentavos: 0,
      tropaCentavos: 0,
      patrulhasCentavos: 0,
    });
  });
});
