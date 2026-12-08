// Monta a mensagem de cada negócio por regras: sem IA, sem tokens, no browser ou no motor.
// O mesmo telefone dá sempre a mesma mensagem.

// A ordem conta: os mais específicos primeiro. Para um tipo novo, basta acrescentar uma linha.
const tipo = (chaves, quem, duvidas, marca, lembra, gente) => ({ chaves, quem, duvidas, marca, lembra, gente });
export const TIPOS = [
  tipo(["treino de caes", "adestr", "canin", "canil", "hotel para caes"], "quem tem um cão", ["horários, raças aceites e como funciona o treino", "se há vagas, que idades aceitam e o que levar", "tipos de treino, duração e primeira avaliação"], "a primeira avaliação", "cada sessão", "donos"),
  tipo(["veterinar"], "quem tem um animal", ["consultas, vacinas e urgências", "vagas para consulta e horários", "vacinação, cirurgias e como marcar"], "a consulta", "vacinas e consultas", "donos"),
  tipo(["tosquia", "pet", "banho e tosa", "groom"], "quem quer tratar do seu animal", ["vagas, duração e raças", "banhos, tosquia e horários", "quando há lugar e como marcar"], "o banho ou a tosquia", "cada marcação", "donos"),
  tipo(["conducao"], "quem quer tirar a carta", ["categorias, horários e inscrição", "aulas de código, aulas práticas e exames", "documentos, prazos e horários"], "a inscrição", "aulas e pagamentos", "alunos"),
  tipo(["natacao", "hidroginastica", "piscina", "mergulho"], "quem quer entrar na água", ["turmas, idades e horários", "se há aulas para bebés, adultos e iniciantes", "níveis, vagas e o que levar"], "a aula experimental", "as mensalidades", "alunos"),
  tipo(["padel", "tenis", "squash", "badminton"], "quem quer jogar", ["campos livres, aulas e horários", "reservas, níveis e aluguer de raquetes", "aulas para iniciantes e disponibilidade"], "a reserva ou a primeira aula", "cada reserva", "jogadores"),
  tipo(["futebol", "futsal", "basquet", "andebol", "voleib", "rugby", "hoquei"], "quem quer inscrever um filho ou treinar", ["escalões, dias de treino e inscrição", "idades, horários e equipamento", "como fazer um treino de captação"], "o treino experimental", "as mensalidades", "atletas"),
  tipo(["ginastica", "acrobat", "patinagem", "circo"], "quem quer inscrever um filho ou treinar", ["idades, turmas e horários", "se há vagas para iniciantes e o que vestir", "níveis, dias e inscrição"], "a aula experimental", "as mensalidades", "alunos"),
  tipo(["equita", "hipic", "cavalo"], "quem quer andar a cavalo", ["idades, batismos a cavalo e horários", "se é preciso experiência e o que levar", "aulas, passeios e disponibilidade"], "o batismo ou a primeira aula", "cada aula", "alunos"),
  tipo(["escalada"], "quem quer experimentar escalar", ["horários, idades e material", "se é preciso experiência e se há aulas", "grupos, festas e primeira sessão"], "a primeira sessão", "as mensalidades", "praticantes"),
  tipo(["teatro", "pintura", "desenho", "ceramica", "olaria", "costura", "atelier", "artes plasticas"], "quem quer aprender", ["turmas, materiais e horários", "se há vagas, para que idades e o que está incluído", "workshops, datas e inscrição"], "a aula ou o workshop", "as mensalidades", "alunos"),
  tipo(["ingles", "linguas", "idiomas", "frances", "alemao", "espanhol", "mandarim", "chines"], "quem quer aprender uma língua", ["níveis, turmas e horários", "teste de nível, certificados e vagas", "se há turmas para crianças e para adultos"], "o teste de nível", "as mensalidades", "alunos"),
  tipo(["explica", "centro de estudos", "apoio escolar", "atl"], "quem procura apoio para um filho", ["disciplinas, anos e horários", "vagas, transporte e preparação para exames", "como funciona e que dias há"], "a primeira sessão", "as mensalidades", "alunos"),
  tipo(["creche", "infantario", "jardim de infancia"], "quem procura lugar para um filho", ["vagas, idades e horários", "alimentação, inscrição e visitas", "documentos, prazos e horários"], "a visita", "as mensalidades", "pais"),
  tipo(["tatua", "tattoo", "piercing"], "quem quer fazer uma tatuagem", ["estilos, agenda e orçamento", "vagas, cuidados e sinal", "se fazem o desenho e quando há lugar"], "a sessão", "cada sessão", "clientes"),
  tipo(["massagem", "massoterap"], "quem precisa de uma massagem", ["tipos, duração e vagas", "horários livres e como remarcar", "vales-oferta e disponibilidade"], "a sessão", "cada sessão", "clientes"),
  tipo(["fotograf", "video"], "quem procura um fotógrafo", ["datas, pacotes e prazos de entrega", "disponibilidade e como funciona a sessão", "orçamentos para eventos e sessões"], "a reunião ou a sessão", "cada data marcada", "clientes"),
  tipo(["evento", "festa", "catering", "animacao", "casamento", "dj"], "quem está a organizar uma festa", ["datas livres, pacotes e orçamento", "disponibilidade e número de pessoas", "o que está incluído e como reservar"], "a reunião para o orçamento", "cada data marcada", "clientes"),
  tipo(["restaurante", "pizz", "sushi", "tasca", "churrasq", "hamburg"], "quem quer reservar mesa", ["reservas, ementa e opções vegetarianas", "horários, grupos e se há mesa", "ementa do dia, takeaway e reservas"], "a reserva", "cada reserva", "clientes"),
  tipo(["padaria", "pastelaria", "bolos", "cafe", "florista", "flores"], "quem quer encomendar", ["encomendas, prazos e horários", "o que há, com que antecedência e como pagar", "bolos e arranjos para datas especiais"], "a encomenda", "o levantamento", "clientes"),
  tipo(["oficina", "mecanic", "pneus", "lavagem", "stand"], "quem precisa de tratar do carro", ["orçamentos, revisões e prazos", "vagas, pneus e inspeção", "quando podem receber o carro"], "a entrada na oficina", "revisões e inspeções", "clientes"),
  tipo(["limpeza", "canaliz", "eletric", "obras", "remodel", "pintor", "jardin", "serralh", "carpint"], "quem precisa de um orçamento", ["orçamentos, zonas e disponibilidade", "quando podem passar e como funciona", "serviços, prazos e visita"], "a visita para orçamento", "cada visita", "clientes"),
  tipo(["alojamento", "hostel", "guest", "turismo rural", "campismo"], "quem quer reservar", ["datas livres, preços e check-in", "estacionamento, pequeno-almoço e reservas", "disponibilidade e como chegar"], "a reserva", "a chegada", "hóspedes"),
  tipo(["imobili"], "quem procura casa", ["imóveis disponíveis e visitas", "condições, zonas e agendamento", "avaliações e horários de visita"], "a visita", "cada visita", "clientes"),
  tipo(["otica", "loja", "boutique", "sapataria", "ourivesaria", "papelaria"], "quem quer comprar", ["o que há em loja, horários e reservas", "tamanhos, disponibilidade e trocas", "novidades, encomendas e horários"], "a reserva ou a visita", "o levantamento", "clientes"),
  { chaves: ["surf", "bodyboard", "paddle", "canoa", "vela"], quem: "quem quer experimentar o mar", duvidas: ["níveis, horários e material", "se é preciso saber nadar, o que levar e quando há aulas", "marés, horários e aulas para iniciantes"], marca: "a aula experimental", lembra: "as mensalidades", gente: "alunos" },
  { chaves: ["danca", "dance", "ballet", "ballroom", "kizomba", "salsa", "tango", "hip hop"], quem: "quem quer começar a dançar", duvidas: ["turmas, idades e horários", "se há nível de iniciação, em que dias e para que idades", "estilos, horários e se é preciso levar par"], marca: "a aula experimental", lembra: "as mensalidades", gente: "alunos" },
  { chaves: ["capoeira", "krav", "jujutsu", "karate","judo", "jiu", "bjj", "muay", "boxe", "boxing", "taekwondo", "kickbox", "marcial", "artes marciais", "mma"], quem: "quem quer começar a treinar", duvidas: ["horários, idades e graduações", "se há turma para crianças, para iniciantes e o que levar", "dias de treino, idades e equipamento"], marca: "o treino experimental", lembra: "as mensalidades", gente: "alunos" },
  { chaves: ["crossfit", "cross fit", "cross training", "box"], quem: "quem quer experimentar um treino", duvidas: ["horários das classes e se serve para iniciantes", "vagas nas aulas, planos e primeiro treino", "se é preciso experiência e a que horas há treino"], marca: "o treino experimental", lembra: "as mensalidades", gente: "atletas" },
  { chaves: ["pilates", "yoga", "ioga"], quem: "quem procura uma aula", duvidas: ["vagas, horários e tipo de turma", "se há lugar, em que horários e se é indicado para iniciantes", "turmas, horários e como é a primeira aula"], marca: "a primeira aula", lembra: "as mensalidades", gente: "alunos" },
  { chaves: ["ginasio", "fitness", "gym", "personal trainer"], quem: "quem está a pensar inscrever-se", duvidas: ["horários, aulas de grupo e planos", "como funciona a inscrição e que aulas há", "horários, modalidades e se há treino experimental"], marca: "a visita ou o treino experimental", lembra: "as mensalidades", gente: "sócios" },
  { chaves: ["musica", "piano", "guitarra", "canto", "bateria"], quem: "quem quer aprender um instrumento", duvidas: ["instrumentos, idades e horários", "se há vagas, para que idades e em que dias", "como é a primeira aula e que horários há"], marca: "a aula experimental", lembra: "as mensalidades", gente: "alunos" },
  { chaves: ["estetica", "beleza", "beauty", "cabeleireiro", "barbearia", "barber", "unhas", "nails", "spa"], quem: "quem quer marcar", duvidas: ["tratamentos, duração e vagas", "que horas há livres e como remarcar", "serviços, horários e disponibilidade"], marca: "a hora", lembra: "cada marcação", gente: "clientes" },
  { chaves: ["fisio", "osteopat", "clinica", "dentist", "nutri", "psico", "terapia"], quem: "quem precisa de uma consulta", duvidas: ["vagas, horários e acordos", "quando há disponibilidade e como remarcar", "especialidades, horários e primeira consulta"], marca: "a consulta", lembra: "cada consulta", gente: "pacientes" },
];
const GERAL = { quem: "quem tem interesse", duvidas: ["horários, serviços e como marcar", "disponibilidade e como funciona", "o que fazem, quando e como marcar"], marca: "a primeira visita", lembra: "o que está marcado", gente: "clientes" };

const simples = (s) => String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function tipoDe({ modalidade, negocio }) {
  // A modalidade manda; o nome só serve quando ela não diz nada. Palavras inteiras no início.
  for (const texto of [simples(modalidade), simples(negocio)]) {
    const tipo = TIPOS.find((t) => t.chaves.some((c) => new RegExp(`\\b${c}`).test(texto)));
    if (tipo) return tipo;
  }
  return GERAL;
}

const ARTIGOS = { porto: "no", maia: "na", "povoa de varzim": "na", "figueira da foz": "na", "costa nova": "na", "gafanha da nazare": "na", guarda: "na", montijo: "no", barreiro: "no", seixal: "no", funchal: "no" };
export const local = (cidade) => (String(cidade ?? "").trim() ? ` ${ARTIGOS[simples(cidade).trim()] ?? "em"} ${cidade.trim()}` : "");

function baralho(semente) {
  let h = 2166136261;
  for (const c of String(semente)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return (lista) => {
    h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0;
    return lista[h % lista.length];
  };
}

export function compor(lead) {
  const t = tipoDe(lead);
  const escolher = baralho(lead.telefone ?? lead.negocio);
  const nome = String(lead.negocio ?? "").trim();
  const onde = local(lead.cidade);
  const duvidas = escolher(t.duvidas);
  const obs = String(lead.observacao ?? "").trim().replace(/([^.!?])$/, "$1.");

  const de = /^(escola|academia|associação|clínica|oficina|barbearia|padaria|pastelaria|loja)\b/i.test(nome) || /\b(school|academy)$/i.test(nome) ? "da"
    : /^(clube|centro|estúdio|ginásio|instituto|restaurante)(?=\s)/i.test(nome) ? "do" : "de";
  const entrada = escolher([
    `Falo com a equipa ${de} ${nome}?`,
    `Espero não incomodar, escrevo para a equipa ${de} ${nome}.`,
    `Escrevo para a equipa ${de} ${nome}, prometo ser breve.`,
  ]);
  // A modalidade escrita pelo utilizador entra sempre, mesmo que o tipo não esteja na lista.
  const assunto = String(lead.modalidade ?? "").trim().toLowerCase()
    .replace(/^(escola|academia|estúdio|estudio|centro|clube|associação) de /, "");
  // Quando a modalidade é um sítio ou uma profissão, leva artigo ("um restaurante", "uma oficina").
  const artigo = /^(barbearia|oficina|loja|clínica|padaria|pastelaria|florista|creche|imobiliária|ótica)/.test(assunto) ? "uma "
    : /^(restaurante|ginásio|café|cabeleireiro|veterinário|infantário|canil|hostel|alojamento|fotógrafo|fisioterapeuta|dentista)/.test(assunto) ? "um " : "";
  const ensina = ["alunos", "atletas"].includes(t.gente);
  const sujeito = !assunto ? "Quem está no vosso ramo"
    : artigo ? `Quem tem ${artigo}${assunto}${onde}`
    : /^explica/.test(assunto) ? `Quem dá explicações${onde}`
    : ensina ? `Quem dá aulas de ${assunto}${onde}` : `Quem trabalha com ${assunto}${onde}`;
  const problema = escolher([
    `${sujeito} sabe como é: as mesmas perguntas vezes sem conta (${duvidas}) e nem sempre dá para responder na hora.`,
    `${sujeito} acaba por passar muito tempo ao telemóvel a responder sempre ao mesmo (${duvidas}).`,
    `${sujeito} recebe quase sempre as mesmas perguntas (${duvidas}), muitas vezes na pior altura.`,
  ]);
  const oferta = escolher([
    `Nós fazemos o vosso site e pomos o WhatsApp a tratar disso: responde, marca ${t.marca} e lembra ${t.lembra}.`,
    `O que nós fazemos é o site e um WhatsApp que responde por vocês, marca ${t.marca} e ainda lembra ${t.lembra}.`,
    `O que fazemos é simples: um site vosso e um WhatsApp que responde, marca ${t.marca} e lembra ${t.lembra}, como vocês quiserem.`,
  ]);
  const fecho = escolher([
    "Querem que vos mostre como ficava? São 20 minutos ao telefone, sem custo.",
    "Faz sentido falarmos 20 minutos esta semana? É grátis e sem compromisso.",
    "Se tiverem 20 minutos esta semana, mostro-vos sem compromisso. Que dia dá mais jeito?",
  ]);

  return [`Olá, {saudacao}! Sou o Rubens, da Oddwork. ${entrada}`, obs, problema, oferta, fecho, "Rubens, da Oddwork · theoddwork.com"]
    .filter(Boolean).join("\n\n");
}
