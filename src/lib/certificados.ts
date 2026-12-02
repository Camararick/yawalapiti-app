/**
 * Modelos de certificados (public/certificados/modelos.pdf, A4 595x842pt).
 * Coordenadas medidas a partir do topo da página (y da linha de preenchimento).
 */
import { MESES } from "@/lib/data-format";

export type CampoId = "nome" | "grupo" | "ramo" | "etapa" | "especialidade" | "nivel" | "itens";

interface Linha {
  y: number;
  x1: number;
  x2: number;
  size: number;
}

interface Slot {
  campos: Partial<Record<CampoId, Linha>>;
  data: { y: number; local: [number, number]; dia: [number, number]; mes: [number, number]; ano: [number, number]; size: number };
}

export interface ModeloCertificado {
  id: string;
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
};

const dataPadrao = (y: number, size = 12) => ({
  y,
  local: [126, 228] as [number, number],
  dia: [232, 274] as [number, number],
  mes: [298, 398] as [number, number],
  ano: [422, 472] as [number, number],
  size,
});

const simples = (pagina: number, nome: string, yNome: number, yData: number, extra: Slot["campos"] = {}): ModeloCertificado => ({
  id: `p${pagina}`,
  pagina,
  nome,
  slots: [{ campos: { nome: { y: yNome, x1: 62, x2: 530, size: 16 }, ...extra }, data: dataPadrao(yData) }],
});

const progressao = (pagina: number, nome: string, x1Nome: number): ModeloCertificado => ({
  id: `p${pagina}`,
  pagina,
  nome,
  slots: [0, 421].map((o) => ({
    campos: {
      nome: { y: 152 + o, x1: x1Nome, x2: 556, size: 10 },
      etapa: { y: 183 + o, x1: 236, x2: 556, size: 10 },
    },
    data: { y: 255 + o, local: [38, 142], dia: [148, 170], mes: [184, 261], ano: [274, 323], size: 9 },
  })),
});

export const MODELOS: ModeloCertificado[] = [
  {
    id: "p1",
    pagina: 1,
    nome: "Promessa — Ramo Lobinho",
    slots: [{
      campos: { nome: { y: 372, x1: 48, x2: 548, size: 16 }, grupo: { y: 446, x1: 189, x2: 548, size: 12 } },
      data: { ...dataPadrao(583), local: [111, 216], dia: [226, 272], mes: [300, 401], ano: [426, 484] },
    }],
  },
  {
    id: "p2",
    pagina: 2,
    nome: "Promessa",
    slots: [{
      campos: {
        nome: { y: 347, x1: 48, x2: 549, size: 16 },
        ramo: { y: 381, x1: 303, x2: 496, size: 12 },
        grupo: { y: 418, x1: 190, x2: 548, size: 12 },
      },
      data: { ...dataPadrao(557), local: [111, 216], dia: [226, 272], mes: [300, 401], ano: [426, 484] },
    }],
  },
  progressao(3, "Progressão Pessoal — Lobinho", 291),
  progressao(4, "Progressão Pessoal — Escoteiro", 292),
  progressao(5, "Progressão Pessoal — Sênior / Guia", 294),
  progressao(6, "Progressão Pessoal — Pioneiro", 292),
  simples(7, "Insígnia da Boa Ação", 357, 520),
  simples(8, "Insígnia da Ação Comunitária", 356, 520),
  simples(9, "Insígnia do Desafio Comunitário", 357, 520),
  { ...simples(10, "Insígnia do Aprender — Lobinho", 358, 526), slots: [{ campos: { nome: { y: 358, x1: 59, x2: 521, size: 16 } }, data: { ...dataPadrao(526), local: [124, 223], dia: [232, 275], mes: [300, 400], ano: [425, 471] } }] },
  { ...simples(11, "Insígnia do Aprender — Escoteiro", 358, 526), slots: [{ campos: { nome: { y: 358, x1: 59, x2: 521, size: 16 } }, data: { ...dataPadrao(526), local: [124, 223], dia: [232, 275], mes: [300, 400], ano: [425, 471] } }] },
  { ...simples(12, "Insígnia do Aprender — Sênior", 358, 526), slots: [{ campos: { nome: { y: 358, x1: 59, x2: 521, size: 16 } }, data: { ...dataPadrao(526), local: [124, 223], dia: [232, 275], mes: [300, 400], ano: [425, 471] } }] },
  { ...simples(13, "Insígnia do Aprender — Pioneiro", 358, 526), slots: [{ campos: { nome: { y: 358, x1: 59, x2: 521, size: 16 } }, data: { ...dataPadrao(526), local: [124, 223], dia: [232, 275], mes: [300, 400], ano: [425, 471] } }] },
  simples(14, "Insígnia Cone Sul", 436, 632, { ramo: { y: 506, x1: 273, x2: 470, size: 12 } }),
  simples(15, "Insígnia da Lusofonia", 428, 624, { ramo: { y: 496, x1: 292, x2: 489, size: 12 } }),
  simples(16, "Cordão Verde e Amarelo", 357, 520),
  simples(17, "Cordão Vermelho e Branco", 357, 520),
  simples(18, "Cordão Desafio Sênior", 357, 520),
  simples(19, "Cordão Dourado", 356, 520),
  {
    id: "p20",
    pagina: 20,
    nome: "Certificado de Especialidade (2 por página)",
    slots: [0, 421].map((o) => ({
      campos: {
        nome: { y: 172 + o, x1: 192, x2: 558, size: 11 },
        especialidade: { y: 206 + o, x1: 402, x2: 558, size: 10 },
        nivel: { y: 230 + o, x1: 310, x2: 348, size: 10 },
        itens: { y: 256 + o, x1: 220, x2: 530, size: 10 },
      },
      data: { y: 306 + o, local: [256, 329], dia: [332, 356], mes: [374, 444], ano: [464, 494], size: 9 },
    })),
  },
  simples(21, "Insígnia do Explorador", 436, 598),
  simples(22, "Insígnia do Mateiro", 434, 596),
  simples(23, "Insígnia do Aviador", 436, 598),
  simples(24, "Insígnia do Aeronauta", 434, 596),
  simples(25, "Insígnia do Grumete", 436, 598),
  simples(26, "Insígnia Naval", 434, 596),
];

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

/** Calcula textos centralizados em cada linha. `medir` retorna a largura do texto em pt. */
export function posicionarTextos(
  modelo: ModeloCertificado,
  dados: DadosSlot[],
  medir: (texto: string, size: number) => number,
): TextoPosicionado[] {
  const out: TextoPosicionado[] = [];
  const add = (texto: string | undefined, x1: number, x2: number, yTopo: number, sizeBase: number) => {
    const t = texto?.trim();
    if (!t) return;
    let size = sizeBase;
    while (size > 6 && medir(t, size) > x2 - x1) size -= 0.5;
    out.push({ texto: t, x: x1 + (x2 - x1 - medir(t, size)) / 2, y: ALTURA - yTopo + 3, size });
  };
  modelo.slots.forEach((slot, i) => {
    const d = dados[i];
    if (!d) return;
    const entradas = Object.entries(slot.campos) as [CampoId, Linha][];
    // O nome do jovem fica um pouco maior que os demais campos para dar destaque.
    const maiorOutra = Math.max(0, ...entradas.filter(([c]) => c !== "nome").map(([, l]) => l.size));
    for (const [campo, linha] of entradas) {
      const size = campo === "nome" ? Math.max(linha.size, maiorOutra + 2) : linha.size;
      add(d[campo], linha.x1, linha.x2, linha.y, size);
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
  const bytes = await fetch("./certificados/modelos.pdf").then((r) => {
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
  const linhas = ASSINATURAS[modelo.pagina] ?? [];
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

/** Linhas de assinatura (y a partir do topo) por página e por certificado da página. */
export type QuemAssina = "chefe" | "diretor";
interface LinhaAssinatura { y: number; x1: number; x2: number; altura: number }
type AssinaturasSlot = Record<QuemAssina, LinhaAssinatura>;

const ass = (d: [number, number, number], c: [number, number, number], altura = 34): AssinaturasSlot => ({
  diretor: { y: d[0], x1: d[1], x2: d[2], altura },
  chefe: { y: c[0], x1: c[1], x2: c[2], altura },
});
const dobra = (s: AssinaturasSlot): AssinaturasSlot[] => [
  s,
  { diretor: { ...s.diretor, y: s.diretor.y + 421 }, chefe: { ...s.chefe, y: s.chefe.y + 421 } },
];

export const ASSINATURAS: Record<number, AssinaturasSlot[]> = {
  1: [ass([665, 100, 244], [665, 351, 495])],
  2: [ass([639, 99, 243], [639, 350, 494])],
  ...Object.fromEntries([3, 4, 5, 6].map((p) => [p, dobra(ass([295, 39, 143], [295, 178, 283], 24))])),
  ...Object.fromEntries([7, 8, 9].map((p) => [p, [ass([634, 106, 265], [634, 329, 489])]])),
  ...Object.fromEntries([10, 11, 12, 13].map((p) => [p, [ass([646, 100, 262], [646, 323, 495])]])),
  14: [ass([756, 65, 227], [756, 359, 531])],
  15: [ass([747, 66, 227], [747, 360, 532])],
  ...Object.fromEntries([16, 17, 18, 19].map((p) => [p, [ass([678, 218, 378], [610, 329, 489], 30)]])),
  20: dobra(ass([352, 270, 381], [390, 350, 461], 22)),
  ...Object.fromEntries([21, 23, 25].map((p) => [p, [ass([705, 62, 224], [705, 272, 444])]])),
  ...Object.fromEntries([22, 24, 26].map((p) => [p, [ass([703, 63, 223], [703, 278, 438])]])),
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
  return { x: linha.x1 + (linha.x2 - linha.x1 - largura) / 2, y: ALTURA - linha.y + 1, width: largura, height: altura };
}
