/**
 * Formatação de datas independente do locale do dispositivo.
 * Alguns navegadores/aparelhos ignoram "pt-BR" e caem no formato americano
 * (mm/dd), então montamos as strings manualmente.
 */

export const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export const MESES_ABREV = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

export const DIAS_ABREV = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];

const p2 = (n: number) => String(n).padStart(2, "0");
const FUSO_BRASILIA = "America/Sao_Paulo";

const toDate = (v: Date | string) => (v instanceof Date ? v : new Date(v));

function partesBrasilia(v: Date | string) {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO_BRASILIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(toDate(v));
  const valor = (tipo: Intl.DateTimeFormatPartTypes) =>
    partes.find((parte) => parte.type === tipo)?.value ?? "";
  return {
    ano: Number(valor("year")),
    mes: Number(valor("month")),
    dia: Number(valor("day")),
    hora: Number(valor("hour")),
    minuto: Number(valor("minute")),
  };
}

export function dataISOEmBrasilia(v: Date | string = new Date()) {
  const { ano, mes, dia } = partesBrasilia(v);
  return `${ano}-${p2(mes)}-${p2(dia)}`;
}

export function dataHoraInputParaISO(data: string, hora: string) {
  return new Date(`${data}T${hora}:00-03:00`).toISOString();
}

/** dd/mm/aaaa */
export function fmtData(v: Date | string) {
  const { ano, mes, dia } = partesBrasilia(v);
  return `${p2(dia)}/${p2(mes)}/${ano}`;
}

/** HH:MM */
export function fmtHora(v: Date | string) {
  const { hora, minuto } = partesBrasilia(v);
  return `${p2(hora)}:${p2(minuto)}`;
}

/** dd/mm/aaaa HH:MM */
export function fmtDataHora(v: Date | string) {
  return `${fmtData(v)} ${fmtHora(v)}`;
}

/** dd de mês */
export function fmtDiaMes(v: Date | string) {
  const { mes, dia } = partesBrasilia(v);
  return `${p2(dia)} de ${MESES[mes - 1]}`;
}

/** mês de aaaa */
export function fmtMesAno(v: Date | string) {
  const { ano, mes } = partesBrasilia(v);
  return `${MESES[mes - 1]} de ${ano}`;
}

/** abreviação do mês (jan, fev, ...) */
export function fmtMesAbrev(v: Date | string) {
  return MESES_ABREV[partesBrasilia(v).mes - 1]!;
}

/** abreviação do dia da semana (dom, seg, ...) */
export function fmtDiaSemana(v: Date | string) {
  const { ano, mes, dia } = partesBrasilia(v);
  return DIAS_ABREV[new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()]!;
}

/** Converte "2026-08-08" em Date local (sem deslocamento de fuso). */
export function dataLocal(iso: string) {
  return new Date(`${iso.slice(0, 10)}T12:00:00.000Z`);
}

/**
 * Atividades sem horário representam um dia do calendário, não um instante.
 * Ignora o fuso nesses casos para preservar o dia cadastrado em qualquer local.
 */
export function dataAtividade(iso: string, temHorario?: boolean) {
  return temHorario === false ? dataLocal(iso) : new Date(iso);
}
