#!/usr/bin/env python3
"""Gera as páginas por tipo de negócio (clínicas, estética, academias, escolas, restaurantes, cabeleireiros).

As páginas que respondem a perguntas estão em guias.py e usam a mesma base.

Para mudar textos, editar aqui e correr, a partir da raiz do site:
    python3 scripts/setores.py && python3 scripts/seguranca.py
Só entra o que a Oddwork faz mesmo (ver termos.html). Sem números inventados.
"""
import json
from html import escape as e
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SITE = "https://theoddwork.com"

COMUNS = [
    ("Quanto custa?", "A implantação custa 900 € e a mensalidade 100 €, com o preço de fundador, para os 10 primeiros clientes. Depois passa a 1.500 € e 130 € por mês. São valores finais, sem IVA (art. 53.º do CIVA)."),
    ("Há fidelização?", "Não. A mensalidade pode ser cancelada a qualquer momento e entregamos-lhe os dados dos seus clientes num ficheiro."),
]

PAGINAS = {
    "clinicas": {
        "nome": "Clínicas",
        "titulo": "Marcações e lembretes por WhatsApp para clínicas · Oddwork",
        "descricao": "Marcação online, lembretes de consulta no WhatsApp e lista de espera automática para clínicas médicas e dentárias. Diagnóstico grátis de 20 minutos.",
        "h1": "Marcações e lembretes automáticos para clínicas",
        "lead": "O paciente marca online, recebe o lembrete no WhatsApp e confirma com uma resposta. A receção deixa de ligar a um por um.",
        "negocio": "Clínica", "info": "Uma terça-feira na clínica",
        "chat": [("eles", "Olá Ana. Lembrete: a tua consulta é amanhã, terça, às 10:30. Responde 1 para confirmar ou 2 para remarcar."), ("eu", "1"), ("eles", "Confirmado ✓ Até amanhã.")],
        "pontos": ["Marcação online a qualquer hora", "Lembrete no WhatsApp na véspera", "Quem desmarca liberta a vaga para a lista de espera"],
        "painel_titulo": "Hoje", "painel": [("09:00", "Consulta", "Confirmada", "ok"), ("10:30", "Ana", "Confirmada", "ok"), ("11:15", "Vaga libertada", "Lista avisada", "aviso")],
        "seccao": "O que muda na receção",
        "textos": [
            ("Confirmar consultas sem telefonemas", "Cada consulta tem o seu lembrete. O paciente responde 1 para confirmar ou 2 para remarcar, e a agenda fica atualizada sem ninguém escrever nada."),
            ("Uma desmarcação não tem de ser uma hora vazia", "Quando alguém desmarca, o sistema avisa quem está na lista de espera. A vaga pode voltar a ser ocupada enquanto a receção atende outra pessoa."),
            ("A agenda de cada médico ou dentista", "O painel mostra o dia por profissional: quem confirmou, quem remarcou e que horas continuam livres."),
        ],
        "perguntas": [
            ("O lembrete inclui dados de saúde?", "Não precisa de incluir. O texto é combinado consigo e basta dizer o dia e a hora. A clínica é a responsável pelos dados e a Oddwork trata-os apenas por sua conta, como prevê o art. 28.º do RGPD."),
            ("O número de WhatsApp é o da clínica?", "Sim. O sistema usa o WhatsApp oficial do negócio e o número fica sempre em nome da clínica."),
        ],
    },
    "estetica": {
        "nome": "Estética",
        "titulo": "Agenda e marcações por WhatsApp para estética · Oddwork",
        "descricao": "Agenda online para clínicas e estúdios de estética: a cliente remarca pelo WhatsApp e a lista de espera ocupa as horas livres. Diagnóstico grátis.",
        "h1": "A agenda do seu espaço de estética, sem trocas de mensagens",
        "lead": "A cliente marca, confirma e remarca pelo WhatsApp. Não precisa de parar a meio de um tratamento para responder.",
        "negocio": "Estúdio de estética", "info": "Uma sessão remarcada sozinha",
        "chat": [("eles", "Olá Rita. A tua sessão é sexta às 15:00. Responde 1 para confirmar ou 2 para remarcar."), ("eu", "2"), ("eles", "Sem problema. Tenho sábado às 11:00 ou segunda às 17:30. Qual preferes?"), ("eu", "Sábado"), ("eles", "Feito: sábado às 11:00 ✓")],
        "pontos": ["Remarcar sem telefonemas", "Horários livres preenchidos pela lista de espera", "A agenda de cada profissional no painel"],
        "painel_titulo": "Sábado", "painel": [("10:00", "Marta", "Confirmada", "ok"), ("11:00", "Rita", "Remarcada", "ok"), ("12:30", "Livre", "À espera", "livre")],
        "seccao": "Menos tempo ao telemóvel, mais tempo com clientes",
        "textos": [
            ("Remarcar numa conversa curta", "O sistema propõe as horas que estão mesmo livres. A cliente escolhe e a agenda muda no mesmo instante, sem mensagens perdidas."),
            ("Horas livres que voltam a ter cliente", "Quem ficou sem lugar entra na lista de espera e recebe o aviso quando aparece uma hora."),
            ("Vários profissionais, uma só agenda", "Cada pessoa da equipa vê o seu dia. Quem gere o espaço vê tudo no mesmo painel e recebe um relatório no fim do mês."),
        ],
        "perguntas": [
            ("E se a cliente quiser falar com uma pessoa?", "Pode. As mensagens automáticas tratam das marcações e o resto da conversa continua a ser consigo, no mesmo número."),
            ("Já uso um programa de marcações. Vale a pena mudar?", "Depende do que ele não faz. É isso que vemos no diagnóstico: se o que tem já chega, dizemos-lho."),
        ],
    },
    "academias": {
        "nome": "Academias e estúdios",
        "titulo": "Cobrança de mensalidades para ginásios e estúdios · Oddwork",
        "descricao": "Mensalidades cobradas com link de pagamento, lembretes no WhatsApp e turmas com lista de espera para ginásios, academias e estúdios. Diagnóstico grátis.",
        "h1": "Mensalidades e turmas em dia no seu ginásio ou estúdio",
        "lead": "O aluno recebe o link de pagamento no WhatsApp e, se ficar por pagar, recebe um lembrete. Ninguém da equipa precisa de andar a cobrar.",
        "negocio": "Academia", "info": "O dia das mensalidades",
        "chat": [("eles", "Olá Pedro. A mensalidade deste mês já está disponível. Podes pagar aqui: pagar.exemplo/123"), ("eu", "Pago ✓"), ("eles", "Recebemos o pagamento. Obrigado e bons treinos.")],
        "pontos": ["Cobrança da mensalidade com link de pagamento", "Lembrete automático se ficar por pagar", "No painel vê quem já pagou e quem falta"],
        "painel_titulo": "Mensalidades", "painel": [("Pedro", "Plano mensal", "Paga", "ok"), ("Inês", "Plano mensal", "Paga", "ok"), ("Tiago", "Trimestral", "Lembrete enviado", "aviso")],
        "seccao": "O trabalho de secretaria que deixa de fazer",
        "textos": [
            ("Cobrar sem conversas desconfortáveis", "A mensagem sai na data certa e o lembrete só vai para quem ainda não pagou. O estado de cada aluno fica à vista no painel."),
            ("Turmas cheias com lista de espera", "O aluno reserva a aula online. Se a turma estiver cheia, fica em espera e é avisado quando abre um lugar."),
            ("Planos à sua maneira", "Mensal, trimestral, pacote de aulas ou turmas com regras próprias: o sistema é feito para os planos que já tem."),
        ],
        "perguntas": [
            ("Como é que os alunos pagam?", "Por um link seguro, com cartão, MB WAY ou outros meios disponíveis. Nem o ginásio nem a Oddwork veem os dados do cartão."),
            ("Serve para estúdios pequenos de pilates, ioga ou dança?", "Sim. O sistema é desenhado para o número de turmas e de alunos que tem, e cresce com o estúdio."),
        ],
    },
    "escolas": {
        "nome": "Escolas e professores",
        "titulo": "Gestão de turmas e mensalidades para escolas · Oddwork",
        "descricao": "Turmas, horários, avisos a alunos e pais pelo WhatsApp e mensalidades num só sistema, para escolas, centros de estudo e professores. Diagnóstico grátis.",
        "h1": "Turmas, avisos e mensalidades da sua escola num só sítio",
        "lead": "Mudou uma aula? Alunos e pais são avisados pelo WhatsApp e confirmam. No fim do mês, as mensalidades seguem sozinhas.",
        "negocio": "Escola de línguas", "info": "Uma aula que mudou de hora",
        "chat": [("eles", "Olá Marta. A aula de inglês da Sofia passou para quinta às 18:00. Responde 1 para confirmar."), ("eu", "1"), ("eles", "Confirmado ✓ Até quinta.")],
        "pontos": ["Turmas e horários num só sítio", "Avisos de mudanças a alunos e pais pelo WhatsApp", "Mensalidades e relatório no fim do mês"],
        "painel_titulo": "Quinta", "painel": [("17:00", "Turma A1", "8 alunos", "ok"), ("18:00", "Sofia", "Aula remarcada", "ok"), ("19:00", "Turma B2", "1 lugar livre", "livre")],
        "seccao": "Para escolas de línguas, música, explicações e aulas particulares",
        "textos": [
            ("Avisar toda a turma de uma vez", "Uma mudança de horário chega a cada encarregado de educação pelo WhatsApp e o painel mostra quem já confirmou."),
            ("Lugares e listas de espera por turma", "Vê as vagas de cada turma. Quando um aluno sai, quem está à espera é avisado."),
            ("Mensalidades sem folhas de cálculo", "Cada família recebe o link de pagamento. Quem paga fica marcado no painel e quem falta recebe um lembrete."),
        ],
        "perguntas": [
            ("Os avisos vão para os pais ou para os alunos?", "Para quem a escola decidir. Em alunos menores, o contacto registado é o do encarregado de educação."),
            ("Dou aulas sozinho. Faz sentido para mim?", "Pode fazer, se tiver alunos regulares e perder tempo com horários e cobranças. O diagnóstico é grátis e serve para ver isso com números seus."),
        ],
    },
    "restaurantes": {
        "nome": "Restaurantes",
        "titulo": "Site e reservas por WhatsApp para restaurantes · Oddwork",
        "descricao": "Site para restaurante com ementa, reservas online e confirmação no WhatsApp. Menos telefonemas a meio do serviço. Diagnóstico grátis de 20 minutos.",
        "h1": "Site e reservas automáticas para o seu restaurante",
        "lead": "O cliente vê a ementa, reserva no site e confirma pelo WhatsApp. A sala sabe com quem conta sem largar o serviço para atender o telefone.",
        "negocio": "Restaurante", "info": "Uma sexta à noite com a sala cheia",
        "chat": [("eles", "Olá Paulo. A tua mesa para 4 é hoje às 20:30. Responde 1 para confirmar ou 2 para cancelar."), ("eu", "2"), ("eles", "Reserva cancelada. Obrigado por avisares."), ("eles", "Quando quiseres marcar outro dia, basta abrir o nosso site.")],
        "pontos": ["Reserva online, mesmo com o restaurante fechado", "Pedido de confirmação no WhatsApp antes do serviço", "Mesa cancelada passa para a lista de espera"],
        "painel_titulo": "Sexta, jantar", "painel": [("20:00", "Mesa para 2", "Confirmada", "ok"), ("20:30", "Mesa para 4", "Lista avisada", "aviso"), ("21:00", "Mesa para 6", "Confirmada", "ok")],
        "seccao": "O que o site de um restaurante precisa de ter",
        "textos": [
            ("A ementa em texto, não só em PDF", "No telemóvel, um PDF obriga a aproximar e a arrastar. Com a ementa escrita na página, lê-se logo e o Google percebe que pratos serve."),
            ("Morada, horário e reserva sem procurar", "É o que quase toda a gente quer saber antes de sair de casa. Fica à vista no telemóvel, com o mapa a um toque."),
            ("Confirmar a mesa antes do serviço", "Quem reservou recebe uma mensagem e responde com um número. Se cancelar, a mesa volta a ficar livre e quem está em espera é avisado."),
            ("Grupos e dias especiais", "Pedir sinal para grupos, fechar a uma segunda ou abrir um menu de Natal: as regras são as do seu restaurante e ficam definidas na proposta."),
        ],
        "perguntas": [
            ("Só preciso de uma página com a ementa. Faz sentido?", "Provavelmente não connosco. O nosso trabalho compensa quando há reservas, confirmações e clientes que voltam. Para uma página simples há soluções mais baratas, e no diagnóstico dizemos-lho."),
            ("Acabam as mesas que reservam e não aparecem?", "Não podemos prometer isso. O que o sistema faz é pedir a confirmação a tempo e dar a mesa a quem está à espera quando alguém cancela."),
        ],
    },
    "cabeleireiros": {
        "nome": "Cabeleireiros e barbearias",
        "titulo": "Site e marcações para cabeleireiros e barbearias · Oddwork",
        "descricao": "Site com marcação online para cabeleireiros e barbearias: escolha do profissional, lembrete no WhatsApp e lista de espera. Diagnóstico grátis.",
        "h1": "Marcações online para cabeleireiros e barbearias",
        "lead": "O cliente escolhe o serviço, o profissional e a hora. Recebe o lembrete no WhatsApp, e ninguém larga a tesoura para atender o telefone.",
        "negocio": "Barbearia", "info": "Um corte marcado às onze da noite",
        "chat": [("eles", "Marcação feita ✓ Corte e barba com o André, quinta às 18:00."), ("eles", "Olá Tiago. Lembrete: amanhã às 18:00 com o André. Responde 1 para confirmar ou 2 para remarcar."), ("eu", "1"), ("eles", "Confirmado ✓ Até amanhã.")],
        "pontos": ["Marcação a qualquer hora, com o profissional preferido", "Cada serviço ocupa o tempo que demora mesmo", "Horas libertadas seguem para a lista de espera"],
        "painel_titulo": "Quinta, André", "painel": [("17:15", "Corte", "Confirmada", "ok"), ("18:00", "Corte e barba", "Confirmada", "ok"), ("19:00", "Livre", "À espera", "livre")],
        "seccao": "Pensado para quem trabalha com as mãos ocupadas",
        "textos": [
            ("Uma coloração não é um corte", "Cada serviço tem a sua duração e, se precisar, o seu tempo de pausa. O site só mostra as horas em que o trabalho cabe mesmo."),
            ("O cliente fiel ao seu profissional", "Quem vem sempre à mesma pessoa vê a agenda dessa pessoa. Quem tem pressa vê a primeira hora livre de toda a equipa."),
            ("Os seus trabalhos à vista", "Fotografias dos cortes e das cores no seu próprio site, com o botão de marcar ao lado. O site e as fotografias são sempre seus."),
        ],
        "perguntas": [
            ("Recebo marcações pelo Instagram. Tenho de deixar de o usar?", "Não. Põe a ligação do site no perfil e quem a abrir marca sozinho. Continua a responder a quem preferir escrever-lhe."),
            ("E quem aparece sem marcação?", "Acrescenta-se à agenda no painel, para essa hora deixar de aparecer livre no site."),
        ],
    },
}


def bloco_json(d):
    return json.dumps(d, ensure_ascii=False, indent=2).replace("<", "\\u003c")


def partes(nome):
    """Aproveita da página de exemplos o que é igual em todas (símbolo)."""
    s = (RAIZ / "exemplos/index.html").read_text()
    i = s.index('<svg width="0" height="0"')
    return s[i:s.index("</svg>", s.index("</defs>", i)) + 6]


def base(chave, titulo, descricao, h1, dados, conteudo):
    """O que é igual em todas as páginas: cabeça, topo e rodapé."""
    url = f"{SITE}/{chave}/"
    return f"""<!doctype html>
<html lang="pt-PT" data-mercado="pt">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>{e(titulo)}</title>
  <meta name="description" content="{e(descricao)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Oddwork">
  <meta property="og:url" content="{url}">
  <meta property="og:title" content="{e(h1)}">
  <meta property="og:description" content="{e(descricao)}">
  <meta property="og:image" content="{SITE}/assets/partilha.png">
  <meta property="og:locale" content="pt_PT">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#131A2B">
  <link rel="canonical" href="{url}">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/assets/simbolo-icone.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
  <script type="application/ld+json">
{bloco_json(dados)}
  </script>
  <link rel="preload" href="/assets/fontes/plus-jakarta-sans.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/site.css?v=20261202b">
  <link rel="stylesheet" href="/diagnostico/lp.css?v=20261202b">
  <link rel="stylesheet" href="/exemplos/exemplos.css?v=2">
  <link rel="stylesheet" href="/assets/setor.css?v=2">
</head>
<body class="lp lp-exemplos lp-setor">
  {partes(chave)}

  <a class="saltar" href="#conteudo">Saltar para o conteúdo</a>

  <div class="noite ex-noite">
    <header class="topo">
      <a class="marca" href="/" aria-label="theoddwork, página inicial"><svg viewBox="-420 -420 840 840" fill="currentColor" aria-hidden="true"><use href="#simbolo"/></svg><span>the<em>odd</em>work</span></a>
    </header>

    <main class="ex" id="conteudo">
{conteudo}
    </main>
  </div>

  <footer class="rodape lp-rodape">
    <nav class="rodape__links" aria-label="Rodapé">
      <a href="/exemplos/">Exemplos</a>
      <a href="/avaliador/">Avaliador de sites</a>
      <a href="/quanto-custa-um-site/">Quanto custa um site</a>
      <a href="/privacidade.html">Privacidade</a>
      <a href="/termos.html">Termos</a>
    </nav>
    <p class="rodape__legal">© 2026 Oddwork · Rubens Bayard de Mello Silveiro · NIF 320510832 · Porto, Portugal</p>
  </footer>

  <script src="/assets/consentimento.js?v=1"></script>
  <script src="/config.js"></script>
  <script src="/anuncios.js"></script>
  <script src="/rastreio.js"></script>
</body>
</html>
"""


def pagina(chave, p):
    url = f"{SITE}/{chave}/"
    perguntas = p["perguntas"] + COMUNS
    dados = [
        {"@context": "https://schema.org", "@type": "Service", "name": p["h1"], "serviceType": "Automação de marcações, avisos e cobranças", "description": p["descricao"], "url": url, "areaServed": ["PT", "BR"],
         "provider": {"@id": f"{SITE}/#oddwork"}, "audience": {"@type": "BusinessAudience", "name": p["nome"]}},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Oddwork", "item": f"{SITE}/"}, {"@type": "ListItem", "position": 2, "name": p["nome"], "item": url}]},
        {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": r}} for q, r in perguntas]},
    ]
    chat = "\n".join(f'            <li class="ex-msg ex-msg--{q}">{e(t)}</li>' for q, t in p["chat"])
    pontos = "\n".join(f"            <li>{e(t)}</li>" for t in p["pontos"])
    painel = "\n".join(f'              <li class="ex-linha ex-linha--{c}"><b>{e(a)}</b><span>{e(b)}</span><em>{e(d)}</em></li>' for a, b, d, c in p["painel"])
    textos = "\n".join(f"        <h3>{e(a)}</h3>\n        <p>{e(b)}</p>" for a, b in p["textos"])
    faq = "\n".join(f"          <details><summary>{e(a)}</summary><p>{e(b)}</p></details>" for a, b in perguntas)
    outros = "\n".join(f'          <a href="/{k}/">{e(o["nome"])}</a>' for k, o in PAGINAS.items() if k != chave)
    conteudo = f"""      <header class="st-topo">
        <h1>{e(p["h1"])}</h1>
        <p>{e(p["lead"])}</p>
        <a class="botao" href="/#formulario-lugar" data-rastrear="{chave}-cta-topo">Fazer o diagnóstico grátis</a>
      </header>

      <section class="ex-palco" aria-labelledby="exemplo-titulo">
        <div class="ex-tel">
          <div class="ex-tel__topo"><span class="ex-tel__foto" aria-hidden="true"><svg viewBox="-420 -420 840 840" fill="currentColor"><use href="#simbolo"/></svg></span><span><b>{e(p["negocio"])}</b><small>WhatsApp oficial</small></span></div>
          <ol class="ex-chat" aria-label="Exemplo de conversa no WhatsApp">
{chat}
          </ol>
        </div>
        <div class="ex-info">
          <h2 id="exemplo-titulo">{e(p["info"])}</h2>
          <ul class="ex-pontos">
{pontos}
          </ul>
          <div class="ex-painel">
            <div class="ex-painel__cabeca"><span>{e(p["painel_titulo"])}</span><small>Painel do dono</small></div>
            <ul>
{painel}
            </ul>
          </div>
        </div>
      </section>
      <p class="ex-nota">Exemplo ilustrativo, com nomes e horários fictícios.</p>

      <section class="st-bloco">
        <h2>{e(p["seccao"])}</h2>
{textos}
      </section>

      <section class="st-bloco">
        <h2>Do diagnóstico ao sistema a funcionar</h2>
        <ol>
          <li>Conversa de 20 minutos por videochamada, grátis, para ver onde se perde tempo.</li>
          <li>Proposta em 48 horas, com o que vamos construir, a data de entrega e o preço.</li>
          <li>Entrega na data prevista. Se falharmos a data definida na proposta, não paga a segunda metade.</li>
        </ol>
        <p><a href="/termos.html#garantias">Ver as condições das garantias</a></p>
      </section>

      <section class="st-bloco">
        <h2>Perguntas</h2>
        <div class="perguntas">
{faq}
        </div>
      </section>

      <div class="ex-fim">
        <a class="botao" href="/#formulario-lugar" data-rastrear="{chave}-cta-fim">Fazer o diagnóstico grátis</a>
      </div>

      <nav class="st-bloco" aria-label="Outros tipos de negócio">
        <h2>Outros negócios</h2>
        <div class="st-outros">
{outros}
        </div>
      </nav>"""
    return base(chave, p["titulo"], p["descricao"], p["h1"], dados, conteudo)


if __name__ == "__main__":
    for chave, p in PAGINAS.items():
        assert len(p["titulo"]) <= 62 and 120 <= len(p["descricao"]) <= 160, (chave, len(p["titulo"]), len(p["descricao"]))
        (RAIZ / chave).mkdir(exist_ok=True)
        (RAIZ / chave / "index.html").write_text(pagina(chave, p))
        print(f"/{chave}/")
