/**
 * Modelos de certificados (public/certificados/modelos-novos.pdf e modelos.pdf, A4 595x842pt).
 * Coordenadas medidas a partir do topo da página (y da linha de preenchimento).
 */
import { MESES } from "@/lib/data-format";

export type CampoId =
  | "nome"
  | "grupo"
  | "ramo"
  | "etapa"
  | "especialidade"
  | "nivel"
  | "itens"
  | "eixo"
  | "cargaHoraria"
  | "conhecer"
  | "fazer"
  | "compartilhar";

interface SegmentoLinha {
  y: number;
  x1: number;
  x2: number;
}

interface Linha extends SegmentoLinha {
  size: number;
  alinhar?: "centro" | "esquerda";
  continuacao?: SegmentoLinha[];
  repetir?: Linha;
}

interface Slot {
  campos: Partial<Record<CampoId, Linha>>;
  data: {
    y: number;
    local: [number, number];
    dia: [number, number];
    mes: [number, number];
    ano: [number, number];
    size: number;
  };
}

export type ArquivoModelo = "modelos.pdf" | "modelos-novos.pdf";

export interface ModeloCertificado {
  id: string;
  arquivo: ArquivoModelo;
  grupo: "novos" | "antigos";
  pagina: number;
  nome: string;
  slots: Slot[];
}

export const CAMPO_LABEL: Record<CampoId, string> = {
  nome: "Nome do jovem",
  grupo: "Grupo Escoteiro",
  ramo: "Ramo",
  etapa: "Etapa",
  especialidade: "Especialidade",
  nivel: "Nível",
  itens: "Itens completados",
  eixo: "Eixo de Progressão Pessoal (opcional)",
  cargaHoraria: "Carga horária estimada (opcional)",
  conhecer: "Etapa Conhecer (opcional)",
  fazer: "Etapa Fazer (opcional)",
  compartilhar: "Etapa Compartilhar (opcional)",
};

export const CAMPO_PLACEHOLDER: Partial<Record<CampoId, string>> = {
  eixo: "Ex.: Habilidades para a Vida, Meio Ambiente...",
  cargaHoraria: "Ex.: 30 horas",
  conhecer: "Ex.: pesquisa, entrevistas, estudos dirigidos e visitas técnicas",
  fazer: "Ex.: desenvolvimento de um plano de ação com aplicação prática do conhecimento",
  compartilhar: "Ex.: socialização dos resultados com outros jovens, comunidade ou rede escoteira",
};

export const CAMPO_MULTILINHA: ReadonlySet<CampoId> = new Set([
  "conhecer",
  "fazer",
  "compartilhar",
]);

const MEIA_ALTURA = 420.96;

const dataPadrao = (y: number, size = 12) => ({
  y,
  local: [126, 228] as [number, number],
  dia: [232, 274] as [number, number],
  mes: [298, 398] as [number, number],
  ano: [422, 472] as [number, number],
  size,
});

const simples = (
  pagina: number,
  nome: string,
  yNome: number,
  yData: number,
  extra: Slot["campos"] = {},
): ModeloCertificado => ({
  id: `p${pagina}`,
  arquivo: "modelos.pdf",
  grupo: "antigos",
  pagina,
  nome,
  slots: [
    {
      campos: { nome: { y: yNome, x1: 62, x2: 530, size: 16 }, ...extra },
      data: dataPadrao(yData),
    },
  ],
});

const progressao = (pagina: number, nome: string, x1Nome: number): ModeloCertificado => ({
  id: `p${pagina}`,
  arquivo: "modelos.pdf",
  grupo: "antigos",
  pagina,
  nome,
  slots: [0, 421].map((o) => ({
    campos: {
      nome: { y: 152 + o, x1: x1Nome, x2: 556, size: 10 },
      etapa: { y: 183 + o, x1: 236, x2: 556, size: 10 },
    },
    data: {
      y: 255 + o,
      local: [38, 142],
      dia: [148, 170],
      mes: [184, 261],
      ano: [274, 323],
      size: 9,
    },
  })),
});

const especialidadeEscoteiroNovo = (pagina: number, nome: string): ModeloCertificado => ({
  id: `n${pagina}`,
  arquivo: "modelos-novos.pdf",
  grupo: "novos",
  pagina,
  nome,
  slots: [0, MEIA_ALTURA].map((o) => ({
    campos: {
      nome: { y: 156.5 + o, x1: 187.7, x2: 554.2, size: 12 },
      especialidade: { y: 190.8 + o, x1: 337.2, x2: 555.6, size: 10 },
      itens: { y: 248.4 + o, x1: 216.3, x2: 528.5, size: 10 },
    },
    data: {
      y: 292.3 + o,
      local: [252.7, 324.9],
      dia: [331.4, 351.6],
      mes: [370.4, 441.5],
      ano: [458.1, 490.6],
      size: 9,
    },
  })),
});

const MODELOS_NOVOS: ModeloCertificado[] = [
  {
    id: "n1",
    arquivo: "modelos-novos.pdf",
    grupo: "novos",
    pagina: 1,
    nome: "Progressão Pessoal — Lobinho (Novo)",
    slots: [0, MEIA_ALTURA].map((o) => ({
      campos: {
        nome: { y: 136.2 + o, x1: 118.2, x2: 443.0, size: 12 },
        etapa: { y: 160.4 + o, x1: 194.3, x2: 452.1, size: 10 },
      },
      data: {
        y: 225.0 + o,
        local: [148.3, 227.0],
        dia: [232.4, 271.6],
        mes: [288.2, 366.9],
        ano: [380.7, 425.6],
        size: 10,
      },
    })),
  },
  {
    id: "n2",
    arquivo: "modelos-novos.pdf",
    grupo: "novos",
    pagina: 2,
    nome: "Progressão Pessoal — Escoteiro (Novo)",
    slots: [0, MEIA_ALTURA].map((o) => ({
      campos: {
        nome: { y: 150.2 + o, x1: 130.4, x2: 455.1, size: 12 },
        etapa: { y: 174.4 + o, x1: 206.5, x2: 464.2, size: 10 },
      },
      data: {
        y: 238.9 + o,
        local: [160.5, 239.1],
        dia: [244.6, 284.1],
        mes: [300.4, 379.0],
        ano: [392.8, 437.7],
        size: 10,
      },
    })),
  },
  {
    id: "n3",
    arquivo: "modelos-novos.pdf",
    grupo: "novos",
    pagina: 3,
    nome: "Progressão Pessoal — Sênior / Guia (Novo)",
    slots: [0, MEIA_ALTURA].map((o) => ({
      campos: {
        nome: { y: 143.8 + o, x1: 156.7, x2: 549.3, size: 12 },
        etapa: { y: 168.3 + o, x1: 248.7, x2: 560.3, size: 10 },
      },
      data: {
        y: 235.0 + o,
        local: [227.2, 306.1],
        dia: [311.5, 351.3],
        mes: [368.1, 447.0],
        ano: [461.3, 506.2],
        size: 10,
      },
    })),
  },
  {
    id: "n4",
    arquivo: "modelos-novos.pdf",
    grupo: "novos",
    pagina: 4,
    nome: "Progressão Pessoal — Pioneiro (Novo)",
    slots: [0, MEIA_ALTURA].map((o) => ({
      campos: {
        nome: { y: 154.6 + o, x1: 138.1, x2: 461.2, size: 12 },
        etapa: { y: 178.7 + o, x1: 213.8, x2: 470.2, size: 10 },
      },
      data: {
        y: 237.9 + o,
        local: [235.1, 313.0],
        dia: [318.8, 357.7],
        mes: [374.3, 452.2],
        ano: [466.2, 510.6],
        size: 10,
      },
    })),
  },
  especialidadeEscoteiroNovo(5, "Especialidade — Lobinho e Escoteiro Nível 1 (2 por página)"),
  especialidadeEscoteiroNovo(6, "Especialidade — Lobinho e Escoteiro Nível 2 (2 por página)"),
  {
    id: "n7",
    arquivo: "modelos-novos.pdf",
    grupo: "novos",
    pagina: 7,
    nome: "Especialidade — Sênior e Pioneiro",
    slots: [
      {
        campos: {
          nome: { y: 162.5, x1: 27.7, x2: 393.0, size: 13 },
          especialidade: {
            y: 198.5,
            x1: 164.8,
            x2: 383.0,
            size: 11,
            repetir: { y: 547.7, x1: 170.2, x2: 534.9, size: 9.5, alinhar: "esquerda" },
          },
          eixo: { y: 563.5, x1: 315.3, x2: 534.9, size: 9.5, alinhar: "esquerda" },
          cargaHoraria: { y: 577.9, x1: 181.4, x2: 534.9, size: 9.5, alinhar: "esquerda" },
          conhecer: {
            y: 629.4,
            x1: 287.6,
            x2: 534.9,
            size: 9,
            alinhar: "esquerda",
            continuacao: [
              { y: 642.0, x1: 40.0, x2: 534.9 },
              { y: 654.9, x1: 40.0, x2: 534.9 },
            ],
          },
          fazer: {
            y: 676.9,
            x1: 342.3,
            x2: 534.9,
            size: 9,
            alinhar: "esquerda",
            continuacao: [
              { y: 689.5, x1: 40.0, x2: 534.9 },
              { y: 702.4, x1: 40.0, x2: 534.9 },
            ],
          },
          compartilhar: {
            y: 724.4,
            x1: 365.3,
            x2: 534.9,
            size: 9,
            alinhar: "esquerda",
            continuacao: [
              { y: 737.2, x1: 40.0, x2: 534.9 },
              { y: 750.0, x1: 40.0, x2: 534.9 },
            ],
          },
        },
        data: {
          y: 255.4,
          local: [82.4, 154.4],
          dia: [161.2, 181.4],
          mes: [199.8, 271.0],
          ano: [287.6, 319.6],
          size: 9,
        },
      },
    ],
  },
  {
    id: "n8",
    arquivo: "modelos-novos.pdf",
    grupo: "novos",
    pagina: 8,
    nome: "Insígnia Campeões da Natureza",
    slots: [
      {
        campos: {
          nome: { y: 323.5, x1: 83.6, x2: 505.3, size: 16 },
          ramo: { y: 365.5, x1: 320.2, x2: 430.4, size: 12 },
        },
        data: {
          y: 440.3,
          local: [127.1, 255.7],
          dia: [263.6, 294.2],
          mes: [312.2, 398.3],
          ano: [413.8, 462.1],
          size: 11,
        },
      },
    ],
  },
  {
    id: "n9",
    arquivo: "modelos-novos.pdf",
    grupo: "novos",
    pagina: 9,
    nome: "Insígnia Escoteiros pela Energia Solar",
    slots: [
      {
        campos: {
          nome: { y: 355.6, x1: 131.1, x2: 360.1, size: 14 },
          ramo: { y: 375.2, x1: 72.4, x2: 186.9, size: 11 },
        },
        data: {
          y: 472.8,
          local: [108.4, 189.4],
          dia: [194.5, 222.2],
          mes: [239.9, 321.6],
          ano: [338.9, 381.8],
          size: 10,
        },
      },
    ],
  },
  {
    id: "n10",
    arquivo: "modelos-novos.pdf",
    grupo: "novos",
    pagina: 10,
    nome: "Insígnia Reduzir, Reciclar, Reutilizar",
    slots: [
      {
        campos: {
          nome: { y: 364.9, x1: 137.4, x2: 357.5, size: 13 },
          ramo: { y: 382.9, x1: 80.5, x2: 193.0, size: 11 },
        },
        data: {
          y: 459.1,
          local: [114.6, 193.3],
          dia: [196.5, 225.0],
          mes: [241.0, 320.1],
          ano: [334.7, 379.6],
          size: 10,
        },
      },
    ],
  },
];

const MODELOS_ANTIGOS: ModeloCertificado[] = [
  {
    id: "p1",
    arquivo: "modelos.pdf",
    grupo: "antigos",
    pagina: 1,
    nome: "Promessa — Ramo Lobinho",
    slots: [
      {
        campos: {
          nome: { y: 372, x1: 48, x2: 548, size: 16 },
          grupo: { y: 446, x1: 189, x2: 548, size: 12 },
        },
        data: {
          ...dataPadrao(583),
          local: [111, 216],
          dia: [226, 272],
          mes: [300, 401],
          ano: [426, 484],
        },
      },
    ],
  },
  {
    id: "p2",
    arquivo: "modelos.pdf",
    grupo: "antigos",
    pagina: 2,
    nome: "Promessa",
    slots: [
      {
        campos: {
          nome: { y: 347, x1: 48, x2: 549, size: 16 },
          ramo: { y: 381, x1: 303, x2: 496, size: 12 },
          grupo: { y: 418, x1: 190, x2: 548, size: 12 },
        },
        data: {
          ...dataPadrao(557),
          local: [111, 216],
          dia: [226, 272],
          mes: [300, 401],
          ano: [426, 484],
        },
      },
    ],
  },
  progressao(3, "Progressão Pessoal — Lobinho", 291),
  progressao(4, "Progressão Pessoal — Escoteiro", 292),
  progressao(5, "Progressão Pessoal — Sênior / Guia", 294),
  progressao(6, "Progressão Pessoal — Pioneiro", 292),
  simples(7, "Insígnia da Boa Ação", 357, 520),
  simples(8, "Insígnia da Ação Comunitária", 356, 520),
  simples(9, "Insígnia do Desafio Comunitário", 357, 520),
  {
    ...simples(10, "Insígnia do Aprender — Lobinho", 358, 526),
    slots: [
      {
        campos: { nome: { y: 358, x1: 59, x2: 521, size: 16 } },
        data: {
          ...dataPadrao(526),
          local: [124, 223],
          dia: [232, 275],
          mes: [300, 400],
          ano: [425, 471],
        },
      },
    ],
  },
  {
    ...simples(11, "Insígnia do Aprender — Escoteiro", 358, 526),
    slots: [
      {
        campos: { nome: { y: 358, x1: 59, x2: 521, size: 16 } },
        data: {
          ...dataPadrao(526),
          local: [124, 223],
          dia: [232, 275],
          mes: [300, 400],
          ano: [425, 471],
        },
      },
    ],
  },
  {
    ...simples(12, "Insígnia do Aprender — Sênior", 358, 526),
    slots: [
      {
        campos: { nome: { y: 358, x1: 59, x2: 521, size: 16 } },
        data: {
          ...dataPadrao(526),
          local: [124, 223],
          dia: [232, 275],
          mes: [300, 400],
          ano: [425, 471],
        },
      },
    ],
  },
  {
    ...simples(13, "Insígnia do Aprender — Pioneiro", 358, 526),
    slots: [
      {
        campos: { nome: { y: 358, x1: 59, x2: 521, size: 16 } },
        data: {
          ...dataPadrao(526),
          local: [124, 223],
          dia: [232, 275],
          mes: [300, 400],
          ano: [425, 471],
        },
      },
    ],
  },
  simples(14, "Insígnia Cone Sul", 436, 632, { ramo: { y: 506, x1: 273, x2: 470, size: 12 } }),
  simples(15, "Insígnia da Lusofonia", 428, 624, { ramo: { y: 496, x1: 292, x2: 489, size: 12 } }),
  simples(16, "Cordão Verde e Amarelo", 357, 520),
  simples(17, "Cordão Vermelho e Branco", 357, 520),
  simples(18, "Cordão Desafio Sênior", 357, 520),
  simples(19, "Cordão Dourado", 356, 520),
  {
    id: "p20",
    arquivo: "modelos.pdf",
    grupo: "antigos",
    pagina: 20,
    nome: "Certificado de Especialidade (2 por página)",
    slots: [0, 421].map((o) => ({
      campos: {
        nome: { y: 172 + o, x1: 192, x2: 558, size: 11 },
        especialidade: { y: 206 + o, x1: 402, x2: 558, size: 10 },
        nivel: { y: 230 + o, x1: 310, x2: 348, size: 10 },
        itens: { y: 256 + o, x1: 220, x2: 530, size: 10 },
      },
      data: {
        y: 306 + o,
        local: [256, 329],
        dia: [332, 356],
        mes: [374, 444],
        ano: [464, 494],
        size: 9,
      },
    })),
  },
  simples(21, "Insígnia do Explorador", 436, 598),
  simples(22, "Insígnia do Mateiro", 434, 596),
  simples(23, "Insígnia do Aviador", 436, 598),
  simples(24, "Insígnia do Aeronauta", 434, 596),
  simples(25, "Insígnia do Grumete", 436, 598),
  simples(26, "Insígnia Naval", 434, 596),
];

export const MODELOS: ModeloCertificado[] = [...MODELOS_NOVOS, ...MODELOS_ANTIGOS];

export type DadosSlot = Partial<Record<CampoId, string>> & { local?: string; data?: string };

export interface TextoPosicionado {
  texto: string;
  x: number;
  y: number; // a partir de baixo (PDF)
  size: number;
}

const ALTURA = 841.92;

/** Partes da data ISO (aaaa-mm-dd) como escritas no certificado. */
export function partesData(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const mes = MESES[Number(m[2]) - 1];
  if (!mes) return null;
  return { dia: String(Number(m[3])), mes: mes[0]!.toUpperCase() + mes.slice(1), ano: m[1]! };
}

function distribuirEmSegmentos(
  bruto: string,
  segmentos: SegmentoLinha[],
  size: number,
  medir: (texto: string, size: number) => number,
) {
  const paragrafos = bruto
    .split(/\r?\n/)
    .map((p) => p.trim().replace(/\s+/g, " "))
    .filter(Boolean);
  const pad = 3;
  const linhas = segmentos.map(() => "");
  let segIdx = 0;

  for (let pIdx = 0; pIdx < paragrafos.length; pIdx++) {
    const palavras = paragrafos[pIdx]!.split(" ");
    if (pIdx > 0 && linhas[segIdx]) {
      if (segIdx + 1 < segmentos.length) {
        segIdx++;
      }
    }
    for (let wIdx = 0; wIdx < palavras.length; wIdx++) {
      const palavra = palavras[wIdx]!;
      while (segIdx < segmentos.length) {
        const seg = segmentos[segIdx]!;
        const maxW = Math.max(10, seg.x2 - seg.x1 - pad * 2);
        const atual = linhas[segIdx]!;
        const candidato = atual ? `${atual} ${palavra}` : palavra;
        if (medir(candidato, size) <= maxW) {
          linhas[segIdx] = candidato;
          break;
        }
        if (!atual && segIdx === 0 && segmentos.length > 1) {
          segIdx++;
          continue;
        }
        if (segIdx + 1 < segmentos.length) {
          segIdx++;
          continue;
        }
        const resto = [palavra, ...palavras.slice(wIdx + 1)].join(" ");
        const restantesParagrafos = paragrafos.slice(pIdx + 1).join(" ");
        linhas[segIdx] = [atual, resto, restantesParagrafos].filter(Boolean).join(" ");
        return { linhas, coubeTudo: false };
      }
    }
  }

  const coubeTudo = linhas.every(
    (txt, i) =>
      !txt || medir(txt, size) <= Math.max(10, segmentos[i]!.x2 - segmentos[i]!.x1 - pad * 2),
  );
  return { linhas, coubeTudo };
}

/** Calcula textos posicionados em cada linha. `medir` retorna a largura do texto em pt. */
export function posicionarTextos(
  modelo: ModeloCertificado,
  dados: DadosSlot[],
  medir: (texto: string, size: number) => number,
): TextoPosicionado[] {
  const out: TextoPosicionado[] = [];
  const add = (
    texto: string | undefined,
    x1: number,
    x2: number,
    yTopo: number,
    sizeBase: number,
    alinhar: "centro" | "esquerda" = "centro",
  ) => {
    const t = texto?.replace(/\r?\n+/g, " ").trim();
    if (!t) return;
    const pad = alinhar === "esquerda" ? 3 : 0;
    const larguraDisp = Math.max(10, x2 - x1 - pad * 2);
    let size = sizeBase;
    while (size > 6 && medir(t, size) > larguraDisp) size -= 0.5;
    const x = alinhar === "esquerda" ? x1 + pad : x1 + (x2 - x1 - medir(t, size)) / 2;
    out.push({ texto: t, x, y: ALTURA - yTopo + 3, size });
  };

  const addMulti = (texto: string | undefined, linha: Linha, sizeBase: number) => {
    const bruto = texto?.trim();
    if (!bruto) return;
    const segmentos: SegmentoLinha[] = [
      { y: linha.y, x1: linha.x1, x2: linha.x2 },
      ...(linha.continuacao ?? []),
    ];
    let sizeEscolhido = 6;
    let distribuicao = distribuirEmSegmentos(bruto, segmentos, 6, medir);
    for (let s = sizeBase; s >= 6; s -= 0.5) {
      const tentativa = distribuirEmSegmentos(bruto, segmentos, s, medir);
      if (tentativa.coubeTudo) {
        sizeEscolhido = s;
        distribuicao = tentativa;
        break;
      }
    }
    distribuicao.linhas.forEach((txt, i) => {
      if (!txt) return;
      const seg = segmentos[i]!;
      const larguraDisp = Math.max(10, seg.x2 - seg.x1 - 6);
      let lineSize = sizeEscolhido;
      while (lineSize > 4.5 && medir(txt, lineSize) > larguraDisp) lineSize -= 0.5;
      out.push({ texto: txt, x: seg.x1 + 3, y: ALTURA - seg.y + 3, size: lineSize });
    });
  };

  const renderLinha = (texto: string | undefined, linha: Linha, sizeBase: number) => {
    if (linha.continuacao?.length) {
      addMulti(texto, linha, sizeBase);
    } else {
      add(texto, linha.x1, linha.x2, linha.y, sizeBase, linha.alinhar);
    }
    if (linha.repetir) {
      renderLinha(texto, linha.repetir, linha.repetir.size);
    }
  };

  modelo.slots.forEach((slot, i) => {
    const d = dados[i];
    if (!d) return;
    const entradas = Object.entries(slot.campos) as [CampoId, Linha][];
    // O nome do jovem fica um pouco maior que os demais campos para dar destaque.
    const maiorOutra = Math.max(
      0,
      ...entradas.filter(([c]) => c !== "nome").map(([, l]) => l.size),
    );
    for (const [campo, linha] of entradas) {
      const size = campo === "nome" ? Math.max(linha.size, maiorOutra + 2) : linha.size;
      renderLinha(d[campo], linha, size);
    }
    const p = d.data ? partesData(d.data) : null;
    const dt = slot.data;
    add(d.local, dt.local[0], dt.local[1], dt.y, dt.size);
    if (p) {
      add(p.dia, dt.dia[0], dt.dia[1], dt.y, dt.size);
      add(p.mes, dt.mes[0], dt.mes[1], dt.y, dt.size);
      add(p.ano, dt.ano[0], dt.ano[1], dt.y, dt.size);
    }
  });
  return out;
}

export async function gerarCertificadoPdf(
  modelo: ModeloCertificado,
  dados: DadosSlot[],
  assinaturas: Partial<Record<QuemAssina, ArrayBuffer>> = {},
) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const bytes = await fetch(`./certificados/${modelo.arquivo}`).then((r) => {
    if (!r.ok) throw new Error("Não foi possível carregar o modelo.");
    return r.arrayBuffer();
  });
  const origem = await PDFDocument.load(bytes);
  const doc = await PDFDocument.create();
  const [pagina] = await doc.copyPages(origem, [modelo.pagina - 1]);
  doc.addPage(pagina);
  const fonte = await doc.embedFont(StandardFonts.Helvetica);
  for (const t of posicionarTextos(modelo, dados, (s, size) => fonte.widthOfTextAtSize(s, size))) {
    pagina!.drawText(t.texto, { x: t.x, y: t.y, size: t.size, font: fonte, color: rgb(0, 0, 0) });
  }
  const linhas = ASSINATURAS[modelo.id] ?? [];
  for (const quem of ["chefe", "diretor"] as QuemAssina[]) {
    const png = assinaturas[quem];
    if (!png) continue;
    const img = await doc.embedPng(png);
    linhas.forEach((slot, i) => {
      if (i > 0 && !dados[i]?.nome?.trim()) return;
      pagina!.drawImage(img, posicionarAssinatura(slot[quem], img.width / img.height));
    });
  }
  return new Blob([(await doc.save()).slice().buffer as ArrayBuffer], { type: "application/pdf" });
}

/** Linhas de assinatura (y a partir do topo) por modelo e por certificado da página. */
export type QuemAssina = "chefe" | "diretor";
interface LinhaAssinatura {
  y: number;
  x1: number;
  x2: number;
  altura: number;
}
type AssinaturasSlot = Record<QuemAssina, LinhaAssinatura>;

const ass = (
  d: [number, number, number],
  c: [number, number, number],
  altura = 34,
): AssinaturasSlot => ({
  diretor: { y: d[0], x1: d[1], x2: d[2], altura },
  chefe: { y: c[0], x1: c[1], x2: c[2], altura },
});
const dobra = (s: AssinaturasSlot): AssinaturasSlot[] => [
  s,
  { diretor: { ...s.diretor, y: s.diretor.y + 421 }, chefe: { ...s.chefe, y: s.chefe.y + 421 } },
];
const dobraNovo = (s: AssinaturasSlot): AssinaturasSlot[] => [
  s,
  {
    diretor: { ...s.diretor, y: s.diretor.y + MEIA_ALTURA },
    chefe: { ...s.chefe, y: s.chefe.y + MEIA_ALTURA },
  },
];

export const ASSINATURAS: Record<string, AssinaturasSlot[]> = {
  n1: dobraNovo(ass([271.0, 236.4, 379.2], [271.0, 403.9, 546.7], 28)),
  n2: dobraNovo(ass([287.3, 164.9, 307.6], [287.3, 331.9, 474.7], 28)),
  n3: dobraNovo(ass([311.6, 227.2, 371.1], [311.6, 395.9, 539.8], 28)),
  n4: dobraNovo(ass([307.7, 219.2, 361.3], [307.7, 385.8, 527.5], 28)),
  n5: dobraNovo(ass([339.0, 317.7, 428.9], [376.0, 376.2, 487.0], 22)),
  n6: dobraNovo(ass([339.0, 317.7, 428.9], [376.0, 376.2, 487.0], 22)),
  n7: [ass([319.8, 146.5, 257.3], [361.9, 208.8, 313.5], 24)],
  n8: [ass([500.4, 253.5, 382.1], [500.6, 428.2, 557.1], 32)],
  n9: [ass([520.7, 301.1, 441.5], [520.9, 86.1, 226.5], 32)],
  n10: [ass([525.6, 299.8, 435.1], [523.9, 92.9, 228.2], 32)],
  p1: [ass([665, 100, 244], [665, 351, 495])],
  p2: [ass([639, 99, 243], [639, 350, 494])],
  ...Object.fromEntries(
    [3, 4, 5, 6].map((p) => [`p${p}`, dobra(ass([295, 39, 143], [295, 178, 283], 24))]),
  ),
  ...Object.fromEntries([7, 8, 9].map((p) => [`p${p}`, [ass([634, 106, 265], [634, 329, 489])]])),
  ...Object.fromEntries(
    [10, 11, 12, 13].map((p) => [`p${p}`, [ass([646, 100, 262], [646, 323, 495])]]),
  ),
  p14: [ass([756, 65, 227], [756, 359, 531])],
  p15: [ass([747, 66, 227], [747, 360, 532])],
  ...Object.fromEntries(
    [16, 17, 18, 19].map((p) => [`p${p}`, [ass([678, 218, 378], [610, 329, 489], 30)]]),
  ),
  p20: dobra(ass([352, 270, 381], [390, 350, 461], 22)),
  ...Object.fromEntries([21, 23, 25].map((p) => [`p${p}`, [ass([705, 62, 224], [705, 272, 444])]])),
  ...Object.fromEntries([22, 24, 26].map((p) => [`p${p}`, [ass([703, 63, 223], [703, 278, 438])]])),
};

/** Retângulo (coordenadas PDF) onde a assinatura é desenhada, mantendo a proporção da imagem. */
export function posicionarAssinatura(linha: LinhaAssinatura, proporcao: number) {
  const larguraMax = (linha.x2 - linha.x1) * 0.9;
  let altura = linha.altura;
  let largura = altura * proporcao;
  if (largura > larguraMax) {
    largura = larguraMax;
    altura = largura / proporcao;
  }
  return {
    x: linha.x1 + (linha.x2 - linha.x1 - largura) / 2,
    y: ALTURA - linha.y + 1,
    width: largura,
    height: altura,
  };
}
