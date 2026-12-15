// theodd radar · entrega os dados do TrustMRR só à equipa.
// Publicada no projeto "theodd-news" (onde está a tabela radar_trust, privada). Verify JWT desligado:
// o login é do projeto PRINCIPAL (o do painel), por isso a função confirma lá a sessão e a equipa.
const ORIGENS = ["https://theoddwork.com"];
const PRINCIPAL = "https://ydikcvrdpziwtgjabhnx.supabase.co";
const PRINCIPAL_PUBLICA = "sb_publishable_rvZ6gfqLDjxiCOJSiIJIkg_Vo-W5U5T"; // chave "publishable", pública por natureza (está em /config.js)

Deno.serve(async (req) => {
  const origem = req.headers.get("origin") ?? "";
  const h = {
    "Access-Control-Allow-Origin": ORIGENS.includes(origem) ? origem : ORIGENS[0],
    "Access-Control-Allow-Headers": "authorization, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    Vary: "Origin",
  };
  const resposta = (corpo: unknown, estado = 200) => new Response(JSON.stringify(corpo), { status: estado, headers: h });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
  if (req.method !== "POST" || !ORIGENS.includes(origem)) return resposta({ erro: "indisponível" }, 403);

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return resposta({ erro: "Sem sessão." }, 401);
  // O projeto principal valida o token e diz se a pessoa está na equipa.
  const equipa = await fetch(`${PRINCIPAL}/rest/v1/rpc/e_equipa`, {
    method: "POST",
    headers: { apikey: PRINCIPAL_PUBLICA, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: "{}",
    signal: AbortSignal.timeout(10_000),
  }).then((r) => (r.ok ? r.json() : false)).catch(() => false);
  if (equipa !== true) return resposta({ erro: "Esta conta não tem acesso." }, 403);

  const url = Deno.env.get("SUPABASE_URL"), servico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !servico) return resposta({ erro: "indisponível" }, 503);
  const r = await fetch(`${url}/rest/v1/radar_trust?select=slug,lista,detalhe,atualizado&limit=300`, {
    headers: { apikey: servico, Authorization: `Bearer ${servico}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) return resposta({ erro: "Ainda não há dados: falta correr o SQL no theodd-news." }, 503);
  return resposta({ dados: await r.json() });
});
