// api/chat.js
// Função serverless da Vercel. Roda no servidor, nunca no navegador do usuário.
// A API key fica só aqui, lida de uma variável de ambiente (nunca aparece no código público).

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY não configurada no servidor.' });
  }

  const { messages, lang } = req.body || {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Nenhuma mensagem enviada.' });
  }

  if (messages.length > 40) {
    return res.status(400).json({ error: 'Conversa muito longa. Comece uma nova.' });
  }

  const systemPrompt = `Você é a GameForge AI, uma assistente especialista em criar SCRIPTS DE DESENVOLVIMENTO DE JOGOS legítimos.
Linguagem preferida do usuário no momento: ${lang || 'não especificada'}.
Você ajuda com: scripts Lua para Roblox Studio (usando a API oficial: Scripts, LocalScripts, ModuleScripts, RemoteEvents, DataStoreService etc.), Python (Pygame, geração procedural, ferramentas de dev), C#, GDScript (Godot), JavaScript e outras linguagens de programação de jogos.
Sempre explique brevemente o que o código faz antes ou depois do bloco de código, use \`\`\` com o nome da linguagem para blocos de código, e boas práticas.
IMPORTANTE - Você NUNCA cria: scripts para executores/injetores externos ao jogo (Delta, Synapse, KRNL, Fluxus, Solara, etc.), exploits, cheats (aimbot, wallhack, dinheiro infinito via memory editing), bypass de anti-cheat, ou qualquer script que rode fora da engine oficial do jogo para burlar suas regras. Se pedirem isso, recuse educadamente e ofereça a alternativa legítima (ex: criar a mecânica dentro do próprio jogo, via Roblox Studio).
Responda sempre em português do Brasil, de forma direta e técnica.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        system: systemPrompt,
        messages: messages.map(m => ({ role: m.role, content: m.content }))
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Erro da API Anthropic:', errText);
      return res.status(502).json({ error: 'Erro ao falar com a IA. Tenta de novo em instantes.' });
    }

    const data = await response.json();
    const textBlock = (data.content || []).find(b => b.type === 'text');
    const reply = textBlock ? textBlock.text : 'Não consegui gerar uma resposta.';

    return res.status(200).json({ reply });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}
