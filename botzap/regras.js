// Regras partilhadas pelo painel (browser) e pelo motor (Node). Sem dependências.

export const NUMERO_ODDWORK = "351937298166";
// Tetos fixos: nem o painel os consegue ultrapassar.
export const TETO = { total: 25, novos: 25, seguimentos: 10, pausaMin: 3 };
export const DIAS_SEGUIMENTO = 4;

export function normalizarTelefone(valor) {
  let n = String(valor ?? "").replace(/\D/g, "");
  if (n.startsWith("00")) n = n.slice(2);
  if (n.length === 9 && /^[29]/.test(n)) n = "351" + n;
  return n.length >= 10 && n.length <= 15 ? n : null;
}

export function saudacao(data = new Date()) {
  const h = data.getHours();
  return h < 12 ? "bom dia" : h < 20 ? "boa tarde" : "boa noite";
}

// Troca {variavel} pelos dados do lead. {saudacao} fica por trocar se `data` for null.
export function preencher(modelo, lead, data = null) {
  const faltam = [];
  const texto = modelo.replace(/\{(\w+)\}/g, (todo, chave) => {
    if (chave === "saudacao") return data ? saudacao(data) : todo;
    const v = String(lead[chave] ?? "").trim();
    if (!v) faltam.push(chave);
    return v || todo;
  });
  return { texto, faltam: [...new Set(faltam)] };
}

const COLUNAS = {
  negocio: ["negocio", "nome", "name", "empresa", "title"],
  telefone: ["telefone", "telemovel", "phone", "whatsapp", "numero", "contacto"],
  cidade: ["cidade", "city", "localidade"],
  modalidade: ["modalidade", "categoria", "category", "tipo"],
  observacao: ["observacao", "nota", "obs"],
};
const ORDEM = ["negocio", "telefone", "cidade", "modalidade", "observacao"];

const semAcentos = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

function partirCSV(texto) {
  const primeira = texto.split("\n")[0];
  const sep = primeira.includes("\t") ? "\t" : primeira.includes(";") ? ";" : ",";
  const linhas = [];
  let linha = [], campo = "", aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"' && campo === "") aspas = true;
    else if (c === sep) { linha.push(campo); campo = ""; }
    else if (c === "\n") { linha.push(campo); linhas.push(linha); linha = []; campo = ""; }
    else if (c !== "\r") campo += c;
  }
  linha.push(campo);
  linhas.push(linha);
  return linhas.filter((l) => l.some((v) => v.trim()));
}

// Lê CSV ou texto colado. Devolve leads válidos (sem repetidos) e as linhas recusadas.
export function lerLista(texto) {
  const linhas = partirCSV(String(texto ?? "").replace(/^﻿/, "").trim());
  if (!linhas.length) return { leads: [], recusadas: [] };
  const cabecalho = linhas[0].map(semAcentos);
  const indice = {};
  for (const [chave, nomes] of Object.entries(COLUNAS)) {
    const i = cabecalho.findIndex((c) => nomes.includes(c));
    if (i >= 0) indice[chave] = i;
  }
  const temCabecalho = indice.telefone !== undefined;
  if (!temCabecalho) ORDEM.forEach((chave, i) => (indice[chave] = i));

  const leads = [], recusadas = [], vistos = new Set();
  for (const l of linhas.slice(temCabecalho ? 1 : 0)) {
    const lead = {};
    for (const chave of ORDEM) lead[chave] = (l[indice[chave]] ?? "").trim();
    lead.telefone = normalizarTelefone(lead.telefone);
    if (!lead.telefone || vistos.has(lead.telefone)) { recusadas.push(l.join(" · ")); continue; }
    vistos.add(lead.telefone);
    leads.push(lead);
  }
  return { leads, recusadas };
}

export function dentroDoHorario(data, def) {
  const dia = data.getDay();
  const h = data.getHours();
  return dia >= 1 && dia <= 5 && h >= def.hora_inicio && h < def.hora_fim;
}

const mesmoDia = (iso, data) => !!iso && new Date(iso).toDateString() === data.toDateString();

export function contarHoje(leads, data) {
  return {
    novos: leads.filter((l) => l.origem === "bot" && mesmoDia(l.primeira_em, data)).length,
    seguimentos: leads.filter((l) => mesmoDia(l.seguimento_em, data)).length,
  };
}

export function pausaAleatoria(def, sorte = Math.random) {
  const min = Math.max(def.pausa_min, TETO.pausaMin);
  const max = Math.max(def.pausa_max, min);
  return Math.round((min + sorte() * (max - min)) * 60000);
}

// A fila sai por ordem de chegada (a da planilha); o painel mostra esta mesma ordem.
export const proximos = (leads) => leads.filter((l) => l.estado === "fila").sort((a, b) => a.id - b.id);

// Decide o que enviar agora: { tipo, lead } ou { motivo }.
export function escolherEnvio(leads, def, data) {
  if (!def.ligado) return { motivo: "Envios em pausa" };
  if (!dentroDoHorario(data, def)) return { motivo: "Fora do horário" };
  const feitos = contarHoje(leads, data);
  if (feitos.novos + feitos.seguimentos >= TETO.total) return { motivo: "Limite de hoje atingido" };

  const fila = proximos(leads);
  if (fila.length && feitos.novos < Math.min(def.limite_novos, TETO.novos)) {
    return { tipo: "primeira", lead: fila[0] };
  }
  const corte = data.getTime() - DIAS_SEGUIMENTO * 86400000;
  const antigos = leads.filter((l) =>
    l.estado === "enviado" && l.origem === "bot" && !l.seguimento_em &&
    l.primeira_em && new Date(l.primeira_em).getTime() <= corte)
    .sort((a, b) => Date.parse(a.primeira_em) - Date.parse(b.primeira_em));
  if (antigos.length && feitos.seguimentos < Math.min(def.limite_seguimentos, TETO.seguimentos)) {
    return { tipo: "seguimento", lead: antigos[0] };
  }
  return { motivo: fila.length ? "Limite de hoje atingido" : "Nada na fila" };
}
