#!/usr/bin/env python3
"""Escreve em cada página a política de segurança (CSP): que código pode correr e com quem a página fala.

O GitHub Pages não deixa definir cabeçalhos, por isso a política vai numa etiqueta <meta>.
Os scripts escritos na própria página são autorizados pela sua impressão digital (hash):
    MUDOU UM <script> DENTRO DE UM .html?  Correr: python3 scripts/seguranca.py
    Só verificar, sem escrever:            python3 scripts/seguranca.py --verificar
"""
import base64
import hashlib
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
EQUIPA = "https://ydikcvrdpziwtgjabhnx.supabase.co"
NEWS = "https://xywgqvwuhlgfuzeypbqd.supabase.co"
DADOS = "https://raw.githubusercontent.com"
CDN = "https://cdn.jsdelivr.net/npm/@supabase/"

# página: (ligações extra, imagens extra, scripts extra)
PAGINAS = {
    "index.html": ("", "", ""),
    "404.html": ("", "", ""),
    "privacidade.html": ("", "", ""),
    "termos.html": ("", "", ""),
    "obrigado.html": ("", "", ""),
    "p/index.html": ("", "", ""),
    "exemplos/index.html": ("", "", ""),
    "guarno/index.html": ("", "", ""),
    "clinicas/index.html": ("", "", ""),
    "estetica/index.html": ("", "", ""),
    "academias/index.html": ("", "", ""),
    "escolas/index.html": ("", "", ""),
    "restaurantes/index.html": ("", "", ""),
    "cabeleireiros/index.html": ("", "", ""),
    "quanto-custa-um-site/index.html": ("", "", ""),
    "site-nao-aparece-no-google/index.html": ("", "", ""),
    "site-seguro/index.html": ("", "", ""),
    "diagnostico/index.html": ("", "", ""),
    "diagnostico/obrigado/index.html": ("", "", ""),
    "avaliador/index.html": (f"{NEWS} https://api.microlink.io", "https:", ""),
    "noticias/index.html": (f"{NEWS} {DADOS}", "", ""),
    "painel.html": ("", "", CDN),
    "botzap/index.html": ("", "", CDN),
    "radar/index.html": (f"{NEWS} {DADOS}", "", CDN),
}

# Demonstrações: não falam com a base da Oddwork, só com o tempo/mar e os tipos de letra.
MAR = "https://api.open-meteo.com https://marine-api.open-meteo.com"
DEMOS = {
    "linhadeonda/index.html": (MAR, ""),
    "linhadeonda/marcar.html": ("", ""),
    "linhadeondapainel/index.html": ("", ""),
    "motiro/index.html": (MAR, "https://www.google.com"),
    "motiropainel/index.html": ("", ""),
}
MOLDURA = '<script src="/assets/moldura.js?v=2"></script>'

config = (RAIZ / "config.js").read_text()
def ligado(nome):
    return bool(re.search(nome + r':\s*"[^"]+"', config))

# Só abre a porta às ferramentas de anúncios quando tiverem conta em config.js.
ANUNCIOS_S, ANUNCIOS_L, ANUNCIOS_I = [], [], []
if ligado("ga4") or ligado("googleAds"):
    ANUNCIOS_S += ["https://www.googletagmanager.com", "https://www.googleadservices.com"]
    ANUNCIOS_L += ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://www.googletagmanager.com", "https://*.google.com", "https://*.doubleclick.net"]
    ANUNCIOS_I += ["https://*.google-analytics.com", "https://www.googletagmanager.com", "https://*.google.com", "https://*.doubleclick.net"]
if ligado("metaPixel"):
    ANUNCIOS_S += ["https://connect.facebook.net"]
    ANUNCIOS_L += ["https://www.facebook.com"]
    ANUNCIOS_I += ["https://www.facebook.com"]

SCRIPT = re.compile(r"<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script>", re.S)
ETIQUETA = re.compile(r'\n  <!-- segurança: [^\n]*\n  <meta http-equiv="Content-Security-Policy"[^\n]*')


def politica(html, extra, demo=False):
    if demo:
        liga, moldura = extra
        img = scr = ""
    else:
        liga, img, scr = extra
        moldura = ""
    hashes = []
    for atributos, corpo in SCRIPT.findall(html):
        if "ld+json" in atributos:
            continue
        h = "'sha256-" + base64.b64encode(hashlib.sha256(corpo.encode()).digest()).decode() + "'"
        if h not in hashes:
            hashes.append(h)
    junta = lambda *p: " ".join(x for x in p if x)
    anuncios = 'src="/anuncios.js' in html or 'src="anuncios.js' in html
    return "; ".join([
        "default-src 'none'",
        junta("script-src 'self'", *hashes, scr, *(ANUNCIOS_S if anuncios else [])),
        "style-src 'self' 'unsafe-inline'" + (" https://fonts.googleapis.com" if demo else ""),
        junta("img-src 'self' data: blob:", img, *(ANUNCIOS_I if anuncios else [])),
        "font-src 'self'" + (" https://fonts.gstatic.com" if demo else ""),
        "media-src 'self'",
        "manifest-src 'self'",
        junta("frame-src", moldura or "'none'"),
        junta("connect-src 'self'", "" if demo else EQUIPA, liga, *(ANUNCIOS_L if anuncios else [])),
        "form-action 'self'",
        "base-uri 'self'" if "<base " in html else "base-uri 'none'",
    ])


def main():
    verificar, erros = "--verificar" in sys.argv, 0
    for nome, extra in [*PAGINAS.items(), *DEMOS.items()]:
        f = RAIZ / nome
        html = f.read_text()
        limpo = ETIQUETA.sub("", html)
        # nenhuma página abre dentro de outro site (o GitHub Pages não deixa enviar X-Frame-Options)
        limpo = re.sub(r'\n  <script src="/assets/moldura\.js[^\n]*', "", limpo)
        assert limpo.count("</title>") == 1, nome
        limpo = limpo.replace("</title>", "</title>\n  " + MOLDURA)
        marca = '<meta charset="utf-8">'
        assert limpo.count(marca) == 1, nome
        novo = limpo.replace(marca, marca + "\n  <!-- segurança: gerado por scripts/seguranca.py; voltar a correr se mudar um script desta página -->"
                             + f'\n  <meta http-equiv="Content-Security-Policy" content="{politica(limpo, extra, nome in DEMOS)}">')
        if 'name="referrer"' not in novo:
            novo = novo.replace('<meta name="viewport"', '<meta name="referrer" content="strict-origin-when-cross-origin">\n  <meta name="viewport"', 1)
        if novo != html:
            erros += 1
            print(("DESATUALIZADA " if verificar else "escrita ") + nome)
            if not verificar:
                f.write_text(novo)
    if verificar and erros:
        sys.exit(1)


main()
