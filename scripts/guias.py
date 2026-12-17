#!/usr/bin/env python3
"""Gera as páginas que respondem a perguntas: preço, site que não aparece no Google e segurança.

Para mudar textos, editar aqui e correr, a partir da raiz do site:
    python3 scripts/setores.py && python3 scripts/guias.py && python3 scripts/seguranca.py
Regras: só factos que se podem confirmar, sem preços de outros nem promessas de resultados.
Em "corpo" escreve-se HTML; as perguntas são texto simples.
"""
from html import escape as e

from setores import PAGINAS, RAIZ, SITE, base

ATUALIZADO = "2026-12-17"
DIAGNOSTICO = ("/#formulario-lugar", "Fazer o diagnóstico grátis")
AVALIADOR = ("/avaliador/", "Avaliar o meu site grátis")

GUIAS = {
    "quanto-custa-um-site": {
        "nome": "Quanto custa um site",
        "titulo": "Quanto custa um site para um negócio? · Oddwork",
        "descricao": "Os nossos preços à vista, o que faz um site custar mais ou menos, as contas do primeiro ano e o que perguntar antes de aceitar uma proposta.",
        "h1": "Quanto custa um site para o seu negócio?",
        "lead": "Connosco, 900 € para começar e 100 € por mês. Aqui está o que isso inclui, quanto dá ao fim de um ano e quando não compensa.",
        "botao": DIAGNOSTICO,
        "corpo": """
      <section class="st-bloco">
        <h2>Os nossos preços</h2>
        <div class="st-tabela"><table>
          <thead><tr><th scope="col"><span class="av-sr">Pagamento</span></th><th scope="col">Fundador</th><th scope="col">Normal</th></tr></thead>
          <tbody>
            <tr><th scope="row">Para começar, uma vez</th><td>900 €</td><td>1.500 €</td></tr>
            <tr><th scope="row">Por mês</th><td>100 €</td><td>130 €</td></tr>
            <tr><th scope="row">Total do primeiro ano</th><td>2.100 €</td><td>3.060 €</td></tr>
            <tr><th scope="row">Cada ano seguinte</th><td>1.200 €</td><td>1.560 €</td></tr>
          </tbody>
        </table></div>
        <p>São valores finais, sem IVA (art. 53.º do CIVA). O preço de fundador é para os 10 primeiros clientes e mantém-se enquanto a mensalidade estiver ativa. Em troca, dá-nos a sua opinião e deixa-nos mostrar o seu caso.</p>
      </section>

      <section class="st-bloco">
        <h2>O que está incluído</h2>
        <p>Não é só um site. É o site e o sistema que trabalha por trás dele: marcação online, lembretes no WhatsApp, lista de espera, cobranças, painel do dono e relatório mensal.</p>
        <p>A mensalidade paga o WhatsApp oficial, com as mensagens incluídas, o servidor, o suporte e os ajustes ao sistema. Uma funcionalidade nova e grande é orçamentada à parte, e só avança se aceitar.</p>
      </section>

      <section class="st-bloco">
        <h2>O que faz um site custar mais ou menos</h2>
        <h3>O que o site tem de fazer</h3>
        <p>Mostrar a morada e o horário é simples. Aceitar marcações, cobrar e avisar clientes exige um sistema, e é aí que está a maior parte do trabalho.</p>
        <h3>Feito à medida ou a partir de um modelo</h3>
        <p>Um modelo pronto fica mais barato e serve a muitos negócios. Feito à medida custa mais e compensa quando as suas regras não cabem no modelo.</p>
        <h3>Quem cuida dele depois</h3>
        <p>Um site precisa de alojamento, domínio e atualizações. Se a proposta só fala do preço de entrada, pergunte quanto custa o segundo ano.</p>
        <h3>Textos e fotografias</h3>
        <p>Alguém tem de os fazer. Confirme se estão na proposta ou se ficam por sua conta.</p>
      </section>

      <section class="st-bloco">
        <h2>Cinco perguntas antes de aceitar uma proposta</h2>
        <ol>
          <li>O domínio fica registado em meu nome?</li>
          <li>Quanto pago no segundo ano, com tudo incluído?</li>
          <li>O que acontece ao site e aos dados dos meus clientes se eu sair?</li>
          <li>Qual é a data de entrega, e o que acontece se falhar?</li>
          <li>Quem atualiza e corrige o site depois de entregue?</li>
        </ol>
        <p>As nossas respostas estão por escrito nos <a href="/termos.html">termos de serviço</a>. Se falharmos a data definida na proposta, não paga a segunda metade.</p>
      </section>

      <section class="st-bloco">
        <h2>Quando não somos a melhor escolha</h2>
        <p>Se só precisa de uma página com a morada, o horário e o telefone, há opções mais baratas e servem bem. O nosso trabalho compensa a quem tem clientes que voltam e perde horas com marcações, avisos ou cobranças.</p>
      </section>""",
        "perguntas": [
            ("Pago tudo de uma vez?", "Não. A implantação é paga em duas metades: uma quando aceita a proposta e outra na entrega. A mensalidade só começa depois da entrega."),
            ("Há fidelização?", "Não. Pode cancelar a mensalidade a qualquer momento. Entregamos-lhe os dados dos seus clientes e os ficheiros do site, e o domínio é seu. As automações e o painel deixam de funcionar."),
            ("O preço pode subir a meio?", "Só se pedir um sistema maior do que o combinado na proposta, e apenas depois de aceitar o novo valor por escrito."),
        ],
    },
    "site-nao-aparece-no-google": {
        "nome": "O meu site não aparece no Google",
        "titulo": "O meu site não aparece no Google: o que fazer · Oddwork",
        "descricao": "Descubra em dois minutos se o Google conhece o seu site, as causas mais comuns para não aparecer e o que fazer em cada caso, por ordem.",
        "h1": "O meu site não aparece no Google. E agora?",
        "lead": "Primeiro, descubra se o Google não conhece o site ou se o conhece e o mostra lá para o fundo. São problemas diferentes.",
        "botao": AVALIADOR,
        "corpo": """
      <section class="st-bloco">
        <h2>O teste de um minuto</h2>
        <p>Escreva no Google <code>site:oseudominio.pt</code>, com o seu endereço e sem espaços.</p>
        <h3>Não aparece nada</h3>
        <p>O mais provável é o Google ainda não ter o seu site. Comece pelas causas da secção seguinte.</p>
        <h3>Aparecem as suas páginas</h3>
        <p>O Google conhece-o, mas mostra outros à frente. Salte para <a href="#atras">aparece, mas muito atrás</a>.</p>
      </section>

      <section class="st-bloco">
        <h2>Porque é que o Google não tem o site</h2>
        <h3>O site é novo</h3>
        <p>O Google pode levar de alguns dias a várias semanas a visitar um site recente. Registe-o na <a href="https://search.google.com/search-console/about" rel="noopener" target="_blank">Google Search Console</a>, que é grátis, envie o mapa do site e peça a indexação da página principal.</p>
        <h3>O site pede para não aparecer</h3>
        <p>Acontece quando alguém o constrói escondido e se esquece de o abrir. No WordPress, veja em Definições, Leitura, se está marcada a opção que pede aos motores de busca para não indexarem o site. Noutros casos, o bloqueio está no ficheiro <code>robots.txt</code> ou numa etiqueta <code>noindex</code>.</p>
        <h3>Não há ligações para lá</h3>
        <p>O Google descobre páginas ao seguir ligações. Ponha o endereço no Instagram, no Facebook e no Perfil da Empresa no Google.</p>
      </section>

      <section class="st-bloco" id="atras">
        <h2>Aparece, mas muito atrás</h2>
        <h3>Uma só página para tudo</h3>
        <p>Se faz cinco serviços e fala de todos na mesma página, é difícil ela ser a melhor resposta para qualquer um. Crie uma página para cada serviço importante, com texto próprio.</p>
        <h3>Títulos que não dizem nada</h3>
        <p>«Início» não ajuda ninguém. «Fisioterapia em Braga, com marcação online» diz o que faz e onde. O título é das primeiras coisas que o Google e as pessoas leem.</p>
        <h3>Falta o Perfil da Empresa</h3>
        <p>Em pesquisas como «dentista perto de mim», o mapa costuma vir antes dos sites. O <a href="https://www.google.com/intl/pt-PT_pt/business/" rel="noopener" target="_blank">Perfil da Empresa no Google</a> é grátis e é o que o põe nesse mapa.</p>
        <h3>Ninguém fala de si</h3>
        <p>Ligações de parceiros, associações e jornais locais ajudam o Google a confiar no seu site. Fuja de quem vende centenas de ligações: vai contra as regras do Google e pode prejudicá-lo.</p>
      </section>

      <section class="st-bloco">
        <h2>Por onde começar</h2>
        <ol>
          <li>Faça o teste <code>site:</code> e veja em que caso está.</li>
          <li>Passe o endereço no nosso <a href="/avaliador/">avaliador</a>: diz se o site está bloqueado e o que falta nos títulos e nas páginas.</li>
          <li>Registe-o na Search Console e envie o mapa do site.</li>
          <li>Crie ou complete o Perfil da Empresa.</li>
          <li>Escreva uma página para cada serviço. É a parte que dá mais trabalho.</li>
        </ol>
        <p>Dê-lhe tempo. Mesmo com tudo bem feito, as mudanças podem levar semanas ou meses a notar-se.</p>
      </section>""",
        "perguntas": [
            ("Posso pagar ao Google para aparecer em primeiro?", "Pode pagar anúncios, que aparecem identificados como patrocinados. Os outros resultados não se compram, e pagar anúncios não os faz subir."),
            ("Alguém me pode garantir o primeiro lugar?", "Não. O próprio Google avisa que ninguém o pode garantir. Desconfie de quem prometer."),
            ("O meu site só aparece quando escrevo o nome do negócio. É normal?", "É comum. Quer dizer que o Google o conhece, mas ainda não o associa ao que faz. As páginas por serviço e o Perfil da Empresa são o melhor começo."),
        ],
    },
    "site-seguro": {
        "nome": "O meu site é seguro?",
        "titulo": "O meu site é seguro? Como verificar · Oddwork",
        "descricao": "O que verificar na segurança do site do seu negócio, sem saber programar: cadeado, atualizações, emails falsos, palavras-passe e cópias de segurança.",
        "h1": "O meu site é seguro? Veja sem saber programar",
        "lead": "Há cinco coisas que pode confirmar hoje. Três delas o nosso avaliador ajuda a verificar por si em segundos.",
        "botao": AVALIADOR,
        "corpo": """
      <section class="st-bloco">
        <h2>O que encontrámos em 63 sites</h2>
        <p>Em dezembro de 2026 passámos pelo nosso avaliador 63 sites de escolas, estúdios, ginásios e outros espaços locais, quase todos em Portugal.</p>
        <ul class="st-numeros">
          <li><b>18 em 63</b><span>usavam programas com falhas já conhecidas e publicadas</span></li>
          <li><b>48 em 53</b><span>dos que têm email próprio não travavam emails falsos em seu nome</span></li>
          <li><b>2 em 63</b><span>nem sequer tinham ligação segura</span></li>
        </ul>
        <p>Não é uma amostra de todo o país, mas mostra onde costuma estar o problema: nas atualizações e no email, não no cadeado.</p>
      </section>

      <section class="st-bloco">
        <h2>Cinco coisas a confirmar</h2>
        <h3>1. O cadeado</h3>
        <p>Abra o site no telemóvel. O endereço deve começar por <code>https</code> e não pode aparecer «Não seguro». O cadeado protege o que se escreve no site, mas não garante que o resto está bem.</p>
        <h3>2. As atualizações</h3>
        <p>Se o site é em WordPress, entre na área de gestão e veja quantas atualizações estão à espera. As falhas das versões antigas são públicas, e há programas que percorrem a internet à procura delas. Faça uma cópia de segurança antes de atualizar.</p>
        <h3>3. Os emails em seu nome</h3>
        <p>Sem uma configuração chamada DMARC, alguém pode enviar um email que parece vir do seu endereço, por exemplo com uma fatura e outro IBAN. Quem trata do seu domínio consegue ativá-la sem custo de licença.</p>
        <h3>4. Quem tem acesso</h3>
        <p>Faça a lista de quem consegue entrar no site, no domínio e no alojamento. Retire quem já não trabalha consigo, use uma palavra-passe diferente em cada sítio e ligue a verificação em dois passos.</p>
        <h3>5. A cópia de segurança</h3>
        <p>Pergunte a quem gere o site quando foi feita a última cópia, onde está guardada e se alguém já experimentou repô-la. Uma cópia no mesmo servidor do site perde-se com ele.</p>
      </section>

      <section class="st-bloco">
        <h2>Sinais de que algo já correu mal</h2>
        <ul class="st-lista">
          <li>O site abre outras páginas ou mostra anúncios que não pôs lá.</li>
          <li>O Google ou o browser avisam que o site é perigoso.</li>
          <li>Na pesquisa aparecem páginas suas que não reconhece.</li>
          <li>Clientes recebem emails seus que não enviou.</li>
        </ul>
        <p>Se vir algum, fale já com quem gere o site e com o alojamento, e mude as palavras-passe. Se houver dados de clientes expostos, o RGPD pode obrigar a avisar a CNPD no prazo de 72 horas.</p>
      </section>

      <section class="st-bloco">
        <h2>O que o avaliador vê, e o que não vê</h2>
        <p>O <a href="/avaliador/">avaliador</a> olha para o que está à vista de qualquer visitante: a ligação segura, as versões dos programas, a proteção do email e as defesas do browser. Não tenta entrar em lado nenhum, por isso não vê palavras-passe fracas nem cópias em falta. Uma boa nota é um bom sinal, não uma garantia.</p>
      </section>""",
        "perguntas": [
            ("O meu negócio é pequeno. Alguém ia querer atacar-me?", "Muitos ataques não escolhem o alvo. São programas que procuram qualquer site com uma falha conhecida, seja de quem for."),
            ("Tenho o cadeado. Não chega?", "Não. O cadeado protege a ligação entre o visitante e o site. Não corrige programas desatualizados, palavras-passe fracas nem emails falsos."),
            ("O avaliador guarda o resultado do meu site?", "Não fica guardado em nenhuma lista. O resultado fica só uns minutos em memória, para não repetir o mesmo trabalho."),
        ],
    },
}


def guia(chave, g):
    url = f"{SITE}/{chave}/"
    dados = [
        {"@context": "https://schema.org", "@type": "Article", "headline": g["h1"], "description": g["descricao"], "url": url, "inLanguage": "pt-PT",
         "datePublished": "2026-12-17", "dateModified": ATUALIZADO, "image": f"{SITE}/assets/partilha.png", "author": {"@id": f"{SITE}/#oddwork"}, "publisher": {"@id": f"{SITE}/#oddwork"}},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Oddwork", "item": f"{SITE}/"}, {"@type": "ListItem", "position": 2, "name": g["nome"], "item": url}]},
        {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": r}} for q, r in g["perguntas"]]},
    ]
    destino, texto = g["botao"]
    faq = "\n".join(f"          <details><summary>{e(a)}</summary><p>{e(b)}</p></details>" for a, b in g["perguntas"])
    outros = "\n".join(f'          <a href="/{k}/">{e(o["nome"])}</a>' for k, o in [*GUIAS.items(), *PAGINAS.items()] if k != chave)
    conteudo = f"""      <header class="st-topo">
        <h1>{e(g["h1"])}</h1>
        <p>{e(g["lead"])}</p>
        <a class="botao" href="{destino}" data-rastrear="{chave}-cta-topo">{texto}</a>
      </header>
{g["corpo"]}

      <section class="st-bloco">
        <h2>Perguntas</h2>
        <div class="perguntas">
{faq}
        </div>
      </section>

      <div class="ex-fim">
        <a class="botao" href="{destino}" data-rastrear="{chave}-cta-fim">{texto}</a>
      </div>

      <nav class="st-bloco" aria-label="Outras páginas">
        <h2>Ver também</h2>
        <div class="st-outros">
{outros}
        </div>
      </nav>"""
    return base(chave, g["titulo"], g["descricao"], g["h1"], dados, conteudo)


if __name__ == "__main__":
    for chave, g in GUIAS.items():
        assert len(g["titulo"]) <= 62 and 120 <= len(g["descricao"]) <= 160, (chave, len(g["titulo"]), len(g["descricao"]))
        (RAIZ / chave).mkdir(exist_ok=True)
        (RAIZ / chave / "index.html").write_text(guia(chave, g))
        print(f"/{chave}/")
