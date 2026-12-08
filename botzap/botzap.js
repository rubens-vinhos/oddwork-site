import { TETO, contarHoje, lerLista, preencher, proximos } from "./regras.js";
import { compor } from "./compor.js";

const CFG = window.ODDWORK;
const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseChave);
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...filhos) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...filhos);
  return e;
};

let leads = [], modelos = [], def = null, motor = null, previa = [];

const avisar = (texto) => { $("aviso").textContent = texto; };

async function pedir(consulta) {
  const { data, error } = await consulta;
  if (error) { avisar("Erro: " + error.message); throw new Error(error.message); }
  return data;
}

async function carregarTudo() {
  const todos = [];
  for (let de = 0; ; de += 1000) {
    const pagina = await pedir(sb.from("botzap_leads").select("*").order("id", { ascending: false }).range(de, de + 999));
    todos.push(...pagina);
    if (pagina.length < 1000) break;
  }
  leads = todos;
  [def, motor] = await Promise.all([
    pedir(sb.from("botzap_def").select("*").eq("id", 1).single()),
    pedir(sb.from("botzap_motor").select("*").eq("id", 1).maybeSingle()),
  ]);
  desenharEstado();
  desenharAviso();
  desenharProximos();
  desenharContactos();
}

async function carregarModelos() {
  modelos = await pedir(sb.from("botzap_modelos").select("*").order("id"));
  const primeiras = modelos.filter((m) => m.tipo === "primeira" && m.ativo);
  $("modelo").replaceChildren(
    el("option", { value: "auto", textContent: "Automática, adaptada a cada negócio" }),
    el("option", { value: "", textContent: "Alternar entre os modelos" }),
    ...primeiras.map((m) => el("option", { value: m.id, textContent: m.nome })));
  $("modelos").replaceChildren(...modelos.map(editorModelo));
}

// ---------- estado ----------
function desenharEstado() {
  const vivo = motor?.visto_em && Date.now() - Date.parse(motor.visto_em) < 120000;
  $("motor").textContent = vivo ? motor.estado : "Mac desligado. Liga o Mac e abre o BotZap.";
  $("painel").dataset.estado = !vivo ? "desligado" : def.ligado ? "a-enviar" : "pausa";
  $("titulo").textContent = !vivo ? "O bot está a dormir" : def.ligado ? "O bot está a trabalhar" : "O bot está em pausa";
  const h = contarHoje(leads, new Date());
  const feitos = h.novos + h.seguimentos;
  $("nfila").textContent = proximos(leads).length;
  $("nhoje").textContent = feitos;
  $("barra").max = TETO.total;
  $("barra").value = feitos;
  $("ritmo").textContent = `${def.limite_novos} contactos novos por dia, sem seguimentos. Uma mensagem a cada ${def.pausa_min} a ${def.pausa_max} minutos, em dias úteis das ${def.hora_inicio}h às ${def.hora_fim}h.`;
  $("ligar").textContent = def.ligado ? "Pausar envios" : "Ligar envios";
  $("ligar").className = def.ligado ? "fantasma" : "";
  const f = $("def");
  if (!f.contains(document.activeElement)) for (const i of f.querySelectorAll("input")) i.value = def[i.name];
}

// ---------- próximos ----------
const abertos = new Set(); // mensagens abertas, para não fecharem na atualização automática
function desenharProximos() {
  const fila = proximos(leads);
  $("vazio").hidden = !!fila.length;
  $("proximos").replaceChildren(...fila.map((l) => {
    const ver = el("details", { open: abertos.has(l.id) },
      el("summary", { textContent: "Ver mensagem" }),
      el("p", { className: "balao", textContent: preencher(l.mensagem ?? "", l, new Date()).texto }),
      el("button", { className: "fantasma pequeno", textContent: "Tirar da fila", onclick: async () => {
        // Não se apaga: a planilha voltaria a juntá-lo.
        await pedir(sb.from("botzap_leads").update({ estado: "novo", erro: "Retirado no painel" }).eq("id", l.id).eq("estado", "fila"));
        await carregarTudo();
      } }));
    ver.ontoggle = () => (ver.open ? abertos.add(l.id) : abertos.delete(l.id));
    return el("li", {},
      el("strong", { textContent: l.negocio || "+" + l.telefone }),
      el("div", { className: "nota", textContent: [l.modalidade, l.cidade, "+" + l.telefone].filter(Boolean).join(", ") }),
      ver);
  }));
}

// Avisa quando é preciso acrescentar contactos à planilha.
function desenharAviso() {
  const naFila = leads.filter((l) => l.estado === "fila").length;
  const incompletos = leads.filter((l) => l.estado === "novo" && l.erro?.startsWith("Falta")).length;
  const porDia = Math.max(def.limite_novos, 1);
  const dias = Math.ceil(naFila / porDia);
  const ultimo = Math.max(0, ...leads.map((l) => Date.parse(l.criado_em) || 0));
  const parado = ultimo ? Math.floor((Date.now() - ultimo) / 86400000) : 0;
  const avisos = [];
  if (!naFila) avisos.push("Não há contactos na fila. Acrescentem à planilha BOTZAP LEADS.");
  else if (dias <= 2) avisos.push(`A lista está a acabar: ${naFila} na fila, dá para ${dias} ${dias === 1 ? "dia" : "dias"}. Acrescentem à planilha.`);
  if (incompletos) avisos.push(`${incompletos} contactos incompletos (ver "Com problema").`);
  if (parado >= 7) avisos.push(`Sem contactos novos há ${parado} dias.`);
  $("stock").textContent = avisos.join(" ");
  $("stock").hidden = !avisos.length;
}

$("ligar").onclick = async () => {
  await pedir(sb.from("botzap_def").update({ ligado: !def.ligado }).eq("id", 1));
  await carregarTudo();
};

$("def").onsubmit = async (e) => {
  e.preventDefault();
  const dados = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, Number(v)]));
  await pedir(sb.from("botzap_def").update(dados).eq("id", 1));
  document.activeElement.blur();
  await carregarTudo();
  avisar("Limites guardados.");
};

// ---------- adicionar ----------
const limparPrevia = () => { previa = []; $("previa").replaceChildren(); $("fila").hidden = true; };
$("lista").oninput = limparPrevia;
$("modelo").onchange = limparPrevia;

function novosDaLista() {
  const { leads: lidos, recusadas } = lerLista($("lista").value);
  const conhecidos = new Set(leads.flatMap((l) => [l.telefone, l.wa_telefone]));
  const novos = lidos.filter((l) => !conhecidos.has(l.telefone));
  const repetidos = lidos.length - novos.length;
  avisar([repetidos && `${repetidos} já estavam registados`, recusadas.length && `${recusadas.length} linhas sem telefone válido ou repetidas`]
    .filter(Boolean).join(" · "));
  return novos;
}

$("ver").onclick = async () => {
  await carregarTudo();
  const auto = $("modelo").value === "auto";
  const escolhidos = modelos.filter((m) => m.tipo === "primeira" && m.ativo && (!$("modelo").value || String(m.id) === $("modelo").value));
  if (!auto && !escolhidos.length) return avisar("Não há nenhuma abordagem ativa.");
  limparPrevia();
  const inicio = Math.floor(Math.random() * escolhidos.length);
  previa = novosDaLista().map((lead, i) => {
    const { texto, faltam } = preencher(auto ? compor(lead) : escolhidos[(inicio + i) % escolhidos.length].texto, lead);
    const area = el("textarea", { rows: 9, value: texto });
    $("previa").append(el("div", { className: "item" },
      el("strong", { textContent: `${lead.negocio} · +${lead.telefone}` }),
      faltam.length ? el("p", { className: "nota", textContent: `Falta preencher: ${faltam.join(", ")}. Corrige no texto.` }) : "",
      area));
    return { lead, area };
  });
  $("fila").hidden = !previa.length;
};

$("fila").onclick = async () => {
  const porPreencher = previa.filter(({ area }) => /\{(?!saudacao\})\w+\}/.test(area.value) || !area.value.trim());
  if (porPreencher.length) return avisar(`Ainda há ${porPreencher.length} mensagens com campos por preencher.`);
  $("fila").disabled = true;
  try {
    // ignoreDuplicates: se o sócio juntou o mesmo número entretanto, não repete.
    await pedir(sb.from("botzap_leads").upsert(
      previa.map(({ lead, area }) => ({ ...lead, mensagem: area.value.trim(), estado: "fila", origem: "bot" })),
      { onConflict: "telefone", ignoreDuplicates: true }));
    const n = previa.length;
    limparPrevia();
    $("lista").value = "";
    await carregarTudo();
    avisar(def.ligado ? `${n} na fila.` : `${n} na fila. Os envios estão em pausa: carrega em "Ligar envios".`);
  } finally { $("fila").disabled = false; }
};

$("jafeitos").onclick = async () => {
  await carregarTudo();
  const novos = novosDaLista();
  if (!novos.length || !confirm(`Registar ${novos.length} números como já contactados? O bot nunca lhes envia nada.`)) return;
  await pedir(sb.from("botzap_leads").upsert(
    novos.map((l) => ({ ...l, estado: "enviado", origem: "manual" })),
    { onConflict: "telefone", ignoreDuplicates: true }));
  $("lista").value = "";
  limparPrevia();
  await carregarTudo();
};

// ---------- contactos ----------
const NOMES = { novo: "Por enviar", fila: "Na fila", a_enviar: "A enviar (confirmar no telemóvel)", enviado: "Enviado", respondeu: "Respondeu", falhou: "Falhou (confirmar no telemóvel)", sem_whatsapp: "Sem WhatsApp" };
const PROBLEMA = ["novo", "a_enviar", "falhou", "sem_whatsapp"];

function desenharContactos() {
  const f = $("filtro").value;
  const lista = leads.filter((l) => !f || (f === "problema" ? PROBLEMA.includes(l.estado) : l.estado === f)).slice(0, 100);
  $("contactos").replaceChildren(...lista.map((l) => {
    const li = el("li", { className: "item" },
      el("strong", { textContent: l.negocio || "+" + l.telefone }),
      el("div", { className: "nota", textContent: [
        "+" + l.telefone, NOMES[l.estado],
        l.origem === "manual" ? "à mão" : "",
        l.seguimento_em ? "com seguimento" : "",
        l.erro,
      ].filter(Boolean).join(" · ") }));
    if (l.estado === "enviado" && l.origem === "bot" && !l.seguimento_em) {
      li.append(el("button", { className: "fantasma", textContent: "Já respondeu", onclick: async () => {
        await pedir(sb.from("botzap_leads").update({ estado: "respondeu" }).eq("id", l.id));
        await carregarTudo();
      } }));
    }
    return li;
  }));
}
$("filtro").onchange = desenharContactos;

// ---------- abordagens ----------
function editorModelo(m) {
  const nome = el("input", { value: m.nome });
  const tipo = el("select", {},
    el("option", { value: "primeira", textContent: "1.ª mensagem" }),
    el("option", { value: "seguimento", textContent: "Seguimento" }));
  tipo.value = m.tipo;
  const texto = el("textarea", { rows: 8, value: m.texto });
  const ativo = el("input", { type: "checkbox", checked: m.ativo });
  const guardar = el("button", { textContent: "Guardar", onclick: async () => {
    const dados = { nome: nome.value.trim() || "Sem nome", tipo: tipo.value, texto: texto.value.trim(), ativo: ativo.checked };
    if (!dados.texto) return avisar("A mensagem está vazia.");
    await pedir(m.id ? sb.from("botzap_modelos").update(dados).eq("id", m.id) : sb.from("botzap_modelos").insert(dados));
    await carregarModelos();
    avisar("Abordagem guardada.");
  } });
  return el("div", { className: "item" }, nome, tipo, texto, el("label", {}, ativo, "Ativa"), guardar);
}
$("novomodelo").onclick = () => $("modelos").append(editorModelo({ nome: "", tipo: "primeira", texto: "", ativo: true }));

// ---------- entrada ----------
let dentro = false;
async function entrarNoPainel() {
  if (dentro) return;
  const { data: equipa } = await sb.rpc("e_equipa");
  if (!equipa) { await sb.auth.signOut(); $("entrar").hidden = false; return avisar("Esta conta não tem acesso."); }
  dentro = true;
  await carregarModelos();
  await carregarTudo();
  $("entrar").hidden = true;
  $("app").hidden = false;
  $("sair").hidden = false;
  setInterval(() => { if (!document.hidden) carregarTudo().catch(() => {}); }, 30000);
}

$("entrar").onsubmit = async (e) => {
  e.preventDefault();
  avisar("");
  // 5 tentativas erradas bloqueiam este browser durante 15 minutos.
  let t = JSON.parse(localStorage.getItem("botzap_tentativas") ?? '{"n":0,"ate":0}');
  if (Date.now() < t.ate) return avisar(`Demasiadas tentativas. Tenta daqui a ${Math.ceil((t.ate - Date.now()) / 60000)} minutos.`);
  const { error } = await sb.auth.signInWithPassword({ email: e.target.email.value, password: e.target.senha.value });
  e.target.senha.value = "";
  if (error) {
    t = { n: t.n + 1, ate: 0 };
    if (t.n >= 5) t = { n: 0, ate: Date.now() + 15 * 60000 };
    localStorage.setItem("botzap_tentativas", JSON.stringify(t));
    return avisar(t.ate ? "5 tentativas erradas. Bloqueado 15 minutos." : `Email ou senha errados. Restam ${5 - t.n} tentativas.`);
  }
  localStorage.removeItem("botzap_tentativas");
  await entrarNoPainel();
};
$("sair").onclick = async () => { await sb.auth.signOut(); location.reload(); };

const { data } = await sb.auth.getSession();
if (data.session) entrarNoPainel().catch(() => {});
else $("entrar").hidden = false;
