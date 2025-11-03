import '../config/loadEnv.js';
import OpenAI from 'openai';

const DEFAULT_MODEL = process.env.OPENAI_MODEL ?? 'gpt-4o-mini';
const MAX_FILE_SNIPPETS = 30;
const MAX_SNIPPET_LENGTH = 4000;

let cachedClient = null;

function getOpenAiClient() {
  if (cachedClient) {
    return cachedClient;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return null;
  }

  cachedClient = new OpenAI({ apiKey });
  return cachedClient;
}

export async function generateTechnicalReport({
  repoUrl,
  repoName,
  technologies,
  files,
  structureSummary,
  metrics,
}) {
  const openaiClient = getOpenAiClient();
  if (!openaiClient) {
    return buildFallbackReport({ repoUrl, repoName, technologies });
  }

  const snippets = buildFileSnippets(files);

  const systemPrompt = [
    'Você é um arquiteto de software sênior responsável por auditorias técnicas completas.',
    'Sua análise deve ser profunda, crítica e orientada a ensino prático.',
    'Retorne a resposta em JSON válido seguindo o schema fornecido, usando português brasileiro claro e objetivo.',
    'Traga sempre evidências: cite arquivos, diretórios ou trechos quando apontar problemas ou acertos.',
  ].join(' ');

  const schema = {
    summary: 'string',
    architectureReview: 'string',
    securityReview: 'string',
    securityAlerts: 'string[] // lista vulnerabilidades ou suspeitas com severidade',
    codeQuality: {
      overview: 'string',
      issues: 'string[] // formato: "Tema — descrição — impacto — recomendação (arquivo: caminho:linha)"',
      bestPractices: 'string[] // pontos positivos observados',
    },
    testingAndAutomation: 'string',
    technologies: 'string[]',
    feedback: 'string[] // principais ações imediatas',
    risks: 'string[] // descreva severidade (Alta/Média/Baixa) e probabilidade',
    learningRoadmap: 'string[] // lista de estudos recomendados com materiais sugeridos',
    developerProfile: {
      summary: 'string',
      strengths: 'string[]',
      improvements: 'string[]',
      seniority: 'string',
    },
    opportunities: 'string[] // evoluções de médio prazo para o produto ou processo',
    weaknessBreakdown: [
      {
        area: 'string',
        severity: 'string // Alta, Média ou Baixa',
        percentage: 'number // soma aproximada 100, representa a fração da fragilidade',
        summary: 'string',
      },
    ],
    studyPlan: [
      {
        area: 'string',
        priority: 'string // Alta, Média ou Baixa',
        rationale: 'string',
        learningPath: [
          {
            type: 'string // curso, artigo, documentação, projeto',
            title: 'string',
            url: 'string',
            effort: 'string // ex.: 4h, 1 semana',
          },
        ],
      },
    ],
    score: 'number',
    scoreRationale: 'string // explique brevemente como chegou à nota, comparando ideal vs. atual',
    recommendation: 'string // plano de ação para 30 dias com prioridades semanais',
  };

  const userPrompt = `
Repositório: ${repoName}
URL: ${repoUrl}
Tecnologias detectadas: ${technologies.length ? technologies.join(', ') : 'não identificado'}

Resumo estrutural do projeto:
${structureSummary}

Métricas adicionais:
${JSON.stringify(metrics, null, 2)}

Arquivos relevantes:
${snippets}

Gere o relatório técnico considerando o schema JSON:
${JSON.stringify(schema, null, 2)}

Regras adicionais:
- Elabore um resumo executivo com objetivo do projeto, arquitetura, maturidade e principais alertas.
- Liste ao menos 8 itens em codeQuality.issues priorizando o que tem maior impacto.
- Aponte boas práticas reais observadas (bestPractices) para reforçar comportamentos positivos.
- Faça uma auditoria de segurança cobrindo dependências, dados sensíveis, autenticação/autorização, exposição de segredos e headers.
- Liste alertas em securityAlerts com severidade e recomendação.
- Construa weaknessBreakdown com percentuais (soma ~100) destacando áreas frágeis e a severidade de cada uma.
- Analise profundamente testes, automação, monitoramento e sugira gaps específicos.
- Em studyPlan entregue uma trilha passo-a-passo alinhada às fraquezas: cada área com prioridade (Alta/Média/Baixa), justificativa e uma lista de recursos (curso, artigo, docs, projeto prático) com links.
- Aponte riscos com severidade/probabilidade e como mitigar.
- Em learningRoadmap indique conteúdos (livros, cursos, artigos) para cobrir lacunas.
- Antes de atribuir a nota, deixe claro seu baseline: descreva como seria o estado esperado de um projeto similar em produção.
- Use esta régua: 0-39 (crítico), 40-59 (fraco), 60-74 (aceitável), 75-89 (robusto), 90-100 (excelente). Seja realista e considere os gaps levantados.
- Registre em scoreRationale como o projeto se compara ao ideal e quais fatores puxaram a nota para cima ou para baixo.
- O plano de ação deve entregar prioridades semana a semana para 30 dias.
`;

  try {
    const completion = await openaiClient.chat.completions.create({
      model: DEFAULT_MODEL,
      temperature: 0.25,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    });

    const output = completion.choices[0]?.message?.content;
    const parsed = JSON.parse(output ?? '{}');

    return {
      summary: parsed.summary,
      architectureReview: parsed.architectureReview,
      securityReview: parsed.securityReview,
      securityAlerts: parsed.securityAlerts ?? [],
      codeQuality: parsed.codeQuality,
      testingAndAutomation: parsed.testingAndAutomation,
      technologies: parsed.technologies ?? technologies,
      feedback: parsed.feedback ?? [],
      risks: parsed.risks ?? [],
      learningRoadmap: parsed.learningRoadmap ?? [],
      developerProfile: parsed.developerProfile ?? null,
      opportunities: parsed.opportunities ?? [],
      weaknessBreakdown: parsed.weaknessBreakdown ?? [],
      studyPlan: parsed.studyPlan ?? [],
      score: parsed.score ?? null,
      scoreRationale: parsed.scoreRationale ?? '',
      recommendation: parsed.recommendation ?? '',
    };
  } catch (error) {
    return buildFallbackReport({ repoUrl, repoName, technologies, error });
  }
}

function buildFallbackReport({ repoUrl, repoName, technologies, error }) {
  const reason = error ? `Motivo: ${error.message}` : 'A chave da API OpenAI não foi configurada.';
  return {
    summary: `Não foi possível gerar o relatório automático para ${repoName || repoUrl}. ${reason}`,
    architectureReview: null,
    securityReview: null,
    securityAlerts: [],
    codeQuality: null,
    testingAndAutomation: null,
    technologies,
    feedback: [
      'Configure a variável de ambiente OPENAI_API_KEY para habilitar a análise automática.',
      'Após configurar a chave, reinicie o servidor e tente novamente.',
    ],
    risks: [],
    learningRoadmap: [],
    opportunities: [],
    weaknessBreakdown: [],
    studyPlan: [],
    developerProfile: null,
    score: null,
    scoreRationale: '',
    recommendation: 'Assim que a integração com a OpenAI estiver ativa, execute uma nova análise.',
  };
}

function buildFileSnippets(files) {
  return files
    .slice(0, MAX_FILE_SNIPPETS)
    .map(({ path, content }) => {
      const truncated =
        content.length > MAX_SNIPPET_LENGTH
          ? `${content.slice(0, MAX_SNIPPET_LENGTH)}\n[...]`
          : content;
      return `---\nArquivo: ${path}\n${truncated}`;
    })
    .join('\n');
}

export async function answerFollowupQuestion({ question, report, technologies }) {
  const openaiClient = getOpenAiClient();
  if (!openaiClient) {
    return {
      answer:
        'A IA de suporte não está disponível porque a variável OPENAI_API_KEY não foi configurada no servidor.',
    };
  }

  const systemPrompt = [
    'Você é um mentor técnico experiente atuando como consultor pós-auditoria.',
    'Use o relatório fornecido como referência; quando faltar contexto, explique o que precisa ser verificado.',
    'A resposta deve ser objetiva, com passos práticos e indicando prioridades claras.',
  ].join(' ');

  const sanitizedReport = JSON.stringify(
    {
      summary: report?.summary,
      architectureReview: report?.architectureReview,
      securityReview: report?.securityReview,
      codeQuality: report?.codeQuality,
      testingAndAutomation: report?.testingAndAutomation,
      feedback: report?.feedback,
      risks: report?.risks,
      opportunities: report?.opportunities,
      learningRoadmap: report?.learningRoadmap,
      studyPlan: report?.studyPlan,
      weaknessBreakdown: report?.weaknessBreakdown,
      score: report?.score,
      scoreRationale: report?.scoreRationale,
    },
    null,
    2,
  );

  const userPrompt = `
Pergunta do usuário:
${question}

Tecnologias detectadas: ${technologies?.length ? technologies.join(', ') : 'não identificadas'}

Resumo do relatório:
${sanitizedReport}

Responda com sugestões práticas, cite arquivos ou áreas relevantes quando possível e feche com próximos passos priorizados.
`;

  try {
    const completion = await openaiClient.chat.completions.create({
      model: DEFAULT_MODEL,
      temperature: 0.25,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    });

    const answer = completion.choices[0]?.message?.content?.trim();
    return { answer: answer ?? 'Não foi possível gerar uma resposta neste momento.' };
  } catch (error) {
    return {
      answer: `Não consegui responder agora. Motivo: ${error.message}`,
    };
  }
}
