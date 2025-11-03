import { useState } from 'react';
import axios from 'axios';

const CHART_COLORS = ['#6366f1', '#22d3ee', '#f472b6', '#fbbf24', '#34d399', '#60a5fa'];

const initialReport = {
  summary: null,
  architectureReview: null,
  securityReview: null,
  securityAlerts: [],
  codeQuality: {
    overview: null,
    issues: [],
    bestPractices: [],
  },
  testingAndAutomation: null,
  technologies: [],
  feedback: [],
  risks: [],
  learningRoadmap: [],
  developerProfile: null,
  opportunities: [],
  weaknessBreakdown: [],
  studyPlan: [],
  score: null,
  scoreRationale: '',
  recommendation: null,
  structureSummary: null,
  metrics: {
    totalFiles: 0,
    extensionUsage: [],
    directoryUsage: [],
  },
};

const toArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }
  return [value].filter(Boolean);
};

function normalizeReport(payload = {}) {
  return {
    summary: payload.summary ?? null,
    architectureReview: payload.architectureReview ?? null,
    securityReview: payload.securityReview ?? null,
    securityAlerts: toArray(payload.securityAlerts),
    codeQuality: {
      overview: payload.codeQuality?.overview ?? null,
      issues: toArray(payload.codeQuality?.issues),
      bestPractices: toArray(payload.codeQuality?.bestPractices),
    },
    testingAndAutomation: payload.testingAndAutomation ?? null,
    technologies: toArray(payload.technologies),
    feedback: toArray(payload.feedback),
    risks: toArray(payload.risks),
    learningRoadmap: toArray(payload.learningRoadmap),
    developerProfile: payload.developerProfile ?? null,
    opportunities: toArray(payload.opportunities),
    weaknessBreakdown: Array.isArray(payload.weaknessBreakdown)
      ? payload.weaknessBreakdown
          .map((item) => ({
            area: item?.area ?? 'Área não informada',
            severity: item?.severity ?? 'Média',
            percentage: Number(item?.percentage ?? 0),
            summary: item?.summary ?? '',
          }))
          .filter((item) => item.percentage > 0)
      : [],
    studyPlan: Array.isArray(payload.studyPlan)
      ? payload.studyPlan
          .map((item) => ({
            area: item?.area ?? 'Tópico',
            priority: item?.priority ?? 'Média',
            rationale: item?.rationale ?? '',
            learningPath: Array.isArray(item?.learningPath)
              ? item.learningPath
                  .map((resource) => ({
                    type: resource?.type ?? 'Recurso',
                    title: resource?.title ?? 'Material sugerido',
                    url: resource?.url ?? '',
                    effort: resource?.effort ?? '',
                  }))
                  .filter((resource) => resource.title)
              : [],
          }))
          .filter((item) => item.learningPath.length)
      : [],
    score: payload.score ?? null,
    scoreRationale: payload.scoreRationale ?? '',
    recommendation: payload.recommendation ?? null,
    structureSummary: payload.structureSummary ?? null,
    metrics: {
      totalFiles: payload.metrics?.totalFiles ?? 0,
      extensionUsage: toArray(payload.metrics?.extensionUsage),
      directoryUsage: toArray(payload.metrics?.directoryUsage),
    },
  };
}

function useRepoAnalyzer() {
  const [repoUrl, setRepoUrl] = useState('');
  const [report, setReport] = useState(initialReport);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const analyze = async () => {
    if (!repoUrl.trim()) {
      setErrorMessage('Informe a URL pública do repositório GitHub.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setReport(initialReport);

    try {
      const response = await axios.post('/api/analyze', { repoUrl });
      setReport(normalizeReport(response.data));
    } catch (error) {
      const fallbackMessage =
        error?.response?.data?.message || 'Não foi possível analisar o repositório. Tente novamente.';
      setErrorMessage(fallbackMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    state: {
      repoUrl,
      report,
      isLoading,
      errorMessage,
    },
    setRepoUrl,
    analyze,
  };
}

export default function App() {
  const {
    state: { repoUrl, report, isLoading, errorMessage },
    setRepoUrl,
    analyze,
  } = useRepoAnalyzer();

  const [qaQuestion, setQaQuestion] = useState('');
  const [qaHistory, setQaHistory] = useState([]);
  const [qaLoading, setQaLoading] = useState(false);
  const [qaError, setQaError] = useState('');

  const handleSubmit = (event) => {
    event?.preventDefault();
    if (!isLoading) {
      analyze();
    }
  };

  const handleAskQuestion = async () => {
    if (!qaQuestion.trim() || !report.summary) {
      setQaError('Envie uma pergunta e gere um relatório antes de consultar a IA.');
      return;
    }

    setQaLoading(true);
    setQaError('');

    try {
      const response = await axios.post('/api/ask', {
        question: qaQuestion,
        report,
        technologies: report.technologies,
      });

      const answer = response.data?.answer ?? 'Não foi possível gerar uma resposta.';
      setQaHistory((prev) => [...prev, { question: qaQuestion.trim(), answer }]);
      setQaQuestion('');
    } catch (error) {
      const fallback =
        error?.response?.data?.message || 'Não foi possível obter a resposta agora. Tente novamente.';
      setQaError(fallback);
    } finally {
      setQaLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" />
      <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-indigo-500/20 via-transparent to-transparent blur-3xl" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-12 sm:px-10">
        <header className="pb-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-xs uppercase tracking-[0.25em] text-indigo-200">
            <span>Repo Insight AI</span>
          </div>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight text-slate-100 sm:text-5xl">
            Auditoria técnica com feedbacks úteis de verdade.
          </h1>
          <p className="mt-4 max-w-3xl text-base text-slate-300 sm:text-lg">
            Cole a URL pública de um repositório GitHub para receber uma avaliação completa: arquitetura, qualidade do
            código, riscos de produção, plano de evolução profissional e trilha de estudos recomendada.
          </p>
        </header>

        <main className="flex-1 space-y-10">
          <section className="rounded-3xl border border-slate-800/60 bg-slate-900/70 p-6 shadow-xl shadow-slate-950/50 sm:p-8">
            <h2 className="text-xl font-medium text-slate-100">Analisar novo repositório</h2>
            <p className="mt-2 text-sm text-slate-400">
              Informe a URL e clique em &ldquo;Analisar projeto&rdquo; para iniciar a avaliação.
            </p>
            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
              <label className="sr-only" htmlFor="repoUrl">
                URL do repositório GitHub
              </label>
              <input
                id="repoUrl"
                type="url"
                value={repoUrl}
                onChange={(event) => setRepoUrl(event.target.value)}
                placeholder="https://github.com/usuario/projeto"
                className="w-full flex-1 rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-200 placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                required
              />
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:scale-[1.01] focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 focus:ring-offset-slate-950 disabled:cursor-not-allowed disabled:opacity-65"
              >
                {isLoading ? 'Analisando...' : 'Analisar projeto'}
              </button>
            </form>
            {errorMessage ? <p className="mt-3 text-sm text-rose-400">{errorMessage}</p> : null}
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <HighlightCard
                icon="🧩"
                title="Arquitetura"
                description="Identifica padrões, modularização e dívidas estruturais."
              />
              <HighlightCard
                icon="🚨"
                title="Riscos em produção"
                description="Classifica severidade e probabilidade com plano de mitigação."
              />
              <HighlightCard
                icon="📚"
                title="Trilha de estudos"
                description="Entrega materiais recomendados alinhados às lacunas detectadas."
              />
            </div>
          </section>

          <section className="flex-1 rounded-3xl border border-slate-800/60 bg-slate-900/60 p-6 shadow-inner shadow-slate-950/40 sm:p-8">
            <header className="mb-6 flex flex-wrap items-center justify-between gap-6">
              <div>
                <h2 className="text-xl font-medium text-slate-100">Relatório técnico</h2>
                <p className="mt-2 text-sm text-slate-400">
                  Feedback rigoroso baseado em boas práticas de engenharia de software.
                </p>
              </div>
              {report.score != null ? <RadialScore score={report.score} /> : null}
            </header>

            {isLoading ? (
              <LoadingState />
            ) : report.summary ? (
              <ReportView report={report} />
            ) : (
              <EmptyState />
            )}
          </section>

          {report.summary ? (
            <section className="rounded-3xl border border-slate-800/60 bg-slate-900/60 p-6 shadow-inner shadow-slate-950/40 sm:p-8">
              <header className="mb-6">
                <h2 className="text-xl font-medium text-slate-100">Central de perguntas</h2>
                <p className="mt-2 text-sm text-slate-400">
                  Tire dúvidas sobre o relatório e receba orientações personalizadas da IA mentor.
                </p>
              </header>
              <div className="space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label className="sr-only" htmlFor="qaQuestion">
                    Pergunta para a IA
                  </label>
                  <textarea
                    id="qaQuestion"
                    value={qaQuestion}
                    onChange={(event) => setQaQuestion(event.target.value)}
                    placeholder="Ex.: Como priorizar a refatoração do front-end nas próximas semanas?"
                    className="min-h-[120px] w-full flex-1 rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-200 placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                  <button
                    type="button"
                    onClick={handleAskQuestion}
                    disabled={qaLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-blue-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-500/30 transition hover:scale-[1.01] focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-slate-950 disabled:cursor-not-allowed disabled:opacity-65"
                  >
                    {qaLoading ? 'Consultando...' : 'Perguntar à IA'}
                  </button>
                </div>
                {qaError ? <p className="text-sm text-rose-400">{qaError}</p> : null}
                {qaHistory.length ? (
                  <div className="space-y-4">
                    {qaHistory
                      .slice()
                      .reverse()
                      .map((item, index) => (
                        <div
                          key={`${item.question}-${index}`}
                          className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5 shadow-[0_12px_30px_rgba(15,23,42,0.45)]"
                        >
                          <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Você perguntou</p>
                          <p className="mt-2 text-sm text-slate-200">{item.question}</p>
                          <p className="mt-4 text-xs uppercase tracking-[0.3em] text-indigo-300">Resposta da IA</p>
                          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-300">
                            {item.answer}
                          </p>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    Assim que enviar uma pergunta, a IA mentor registrará as respostas aqui.
                  </p>
                )}
              </div>
            </section>
          ) : null}
        </main>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center gap-3 text-slate-400">
      <span className="h-3 w-3 animate-ping rounded-full bg-indigo-400" />
      <span>Preparando avaliação técnica, aguarde...</span>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-slate-400">
      <p className="text-base font-medium text-slate-200">Nenhum relatório gerado ainda.</p>
      <p className="mt-2 text-sm">
        Envie a URL de um repositório para começar a análise técnica detalhada.
      </p>
    </div>
  );
}

function ReportView({ report }) {
  const techStack = report.technologies ?? [];
  const codeQuality = report.codeQuality ?? { overview: null, issues: [], bestPractices: [] };
  const metrics = report.metrics ?? { totalFiles: 0, extensionUsage: [], directoryUsage: [] };
  const weaknessBreakdown = report.weaknessBreakdown ?? [];
  const studyPlan = report.studyPlan ?? [];

  const profile = report.developerProfile;
  const strengths = profile?.strengths ?? [];
  const improvements = profile?.improvements ?? [];
  const learningRoadmap = report.learningRoadmap ?? [];

  return (
    <div className="space-y-8">
      <ReportSection
        title="Resumo executivo"
        description="Panorama do produto, arquitetura e alertas prioritários."
      >
        <p className="text-slate-200 whitespace-pre-line leading-relaxed">{report.summary}</p>
        {report.structureSummary ? (
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs font-mono text-slate-400">
            <pre className="whitespace-pre-wrap leading-relaxed">{report.structureSummary}</pre>
          </div>
        ) : null}
        {techStack.length ? (
          <div className="mt-4">
            <h3 className="text-xs uppercase tracking-wide text-slate-400">Tecnologias detectadas</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {techStack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-indigo-400/40 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-100"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </ReportSection>

      {report.architectureReview ? (
        <ReportSection
          title="Arquitetura & design"
          description="Análise das camadas, padrões e adequação às necessidades do produto."
        >
          <p className="text-slate-200 whitespace-pre-line leading-relaxed">{report.architectureReview}</p>
        </ReportSection>
      ) : null}

      {report.securityReview || report.securityAlerts?.length ? (
        <ReportSection
          title="Segurança"
          description="Vulnerabilidades, exposição de dados e recomendações de hardening."
        >
          {report.securityReview ? (
            <p className="text-slate-200 whitespace-pre-line leading-relaxed">{report.securityReview}</p>
          ) : null}
          {report.securityAlerts?.length ? (
            <div className="mt-4 space-y-3">
              <h4 className="text-sm font-semibold text-rose-300">Alertas de segurança</h4>
              <BulletList items={report.securityAlerts} />
            </div>
          ) : null}
        </ReportSection>
      ) : null}

      {(codeQuality.overview || codeQuality.issues?.length || codeQuality.bestPractices?.length) && (
        <ReportSection
          title="Saúde do código"
          description="Problemas críticos, causas-raiz e boas práticas observadas."
        >
          {codeQuality.overview ? (
            <p className="text-slate-200 whitespace-pre-line leading-relaxed">{codeQuality.overview}</p>
          ) : null}
          {codeQuality.issues?.length ? (
            <div className="mt-4 space-y-3">
              <h4 className="text-sm font-semibold text-amber-300">Questões prioritárias</h4>
              <BulletList items={codeQuality.issues} />
            </div>
          ) : null}
          {codeQuality.bestPractices?.length ? (
            <div className="mt-4 space-y-2">
              <h4 className="text-sm font-semibold text-emerald-300">Boas práticas identificadas</h4>
              <BulletList items={codeQuality.bestPractices} />
            </div>
          ) : null}
        </ReportSection>
      )}

      {report.testingAndAutomation ? (
        <ReportSection
          title="Testes e automação"
          description="Cobertura, pipelines de CI/CD e observabilidade."
        >
          <p className="text-slate-200 whitespace-pre-line leading-relaxed">{report.testingAndAutomation}</p>
        </ReportSection>
      ) : null}

      <ReportSection
        title="Feedbacks técnicos prioritários"
        description="Ações imediatas que reduzem riscos e melhoram a qualidade."
      >
        <BulletList items={report.feedback} />
      </ReportSection>

      <ReportSection
        title="Riscos em produção"
        description="Severidade, probabilidade e mitigação sugerida."
      >
        <BulletList items={report.risks} />
      </ReportSection>

      {profile ? (
        <ReportSection
          title="Diagnóstico do desenvolvedor"
          description="Olhando para pontos fortes, lacunas e nível estimado."
        >
          <p className="text-slate-200 whitespace-pre-line leading-relaxed">{profile.summary}</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {strengths.length ? (
              <ProfileCard title="Forças identificadas" type="positive" items={strengths} />
            ) : null}
            {improvements.length ? (
              <ProfileCard title="Áreas para evolução" type="attention" items={improvements} />
            ) : null}
          </div>
          {learningRoadmap.length ? (
            <div className="mt-4 space-y-2">
              <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                Trilha de estudos sugerida
              </h4>
              <BulletList items={learningRoadmap} />
            </div>
          ) : null}
          {profile.seniority ? (
            <p className="mt-4 text-sm text-indigo-300">Classificação estimada: {profile.seniority}</p>
          ) : null}
        </ReportSection>
      ) : null}

      {report.opportunities?.length ? (
        <ReportSection
          title="Oportunidades estratégicas"
          description="Melhorias de médio prazo para produto, processo ou equipe."
        >
          <BulletList items={report.opportunities} />
        </ReportSection>
      ) : null}

      {weaknessBreakdown.length ? (
        <ReportSection
          title="Mapa de fraquezas"
          description="Distribuição das áreas mais frágeis com foco na severidade dos problemas."
        >
          <div className="grid gap-6 md:grid-cols-2">
            <DonutChart title="Fragilidades por área" data={weaknessBreakdown} />
            <div className="space-y-3 text-sm text-slate-300">
              {weaknessBreakdown.map((item, index) => (
                <div
                  key={`${item.area}-${index}`}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 shadow-[0_10px_30px_rgba(15,23,42,0.45)]"
                >
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em] text-slate-500">
                    <span>{item.area}</span>
                    <PriorityBadge level={item.severity} />
                  </div>
                  <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                    {item.summary || 'Sem detalhes adicionais.'}
                  </p>
                  <div className="mt-3 text-xs text-indigo-300">Impacto estimado: {item.percentage}%</div>
                </div>
              ))}
            </div>
          </div>
        </ReportSection>
      ) : null}

      {studyPlan.length ? (
        <ReportSection
          title="Trilha personalizada de estudos"
          description="Plano de evolução priorizado com recursos recomendados."
        >
          <div className="space-y-4">
            {studyPlan.map((item, index) => (
              <StudyCard key={`${item.area}-${index}`} item={item} />
            ))}
          </div>
        </ReportSection>
      ) : null}

      {(metrics.extensionUsage?.length || metrics.directoryUsage?.length) && (
        <ReportSection
          title="Mapa do código"
          description="Entenda onde o esforço está concentrado."
        >
          <div className="grid gap-6 md:grid-cols-2">
            {metrics.extensionUsage?.length ? (
              <ChartCard
                title="Distribuição por extensão"
                total={metrics.totalFiles}
                data={metrics.extensionUsage}
              />
            ) : null}
            {metrics.directoryUsage?.length ? (
              <ChartCard
                title="Arquivos por diretório"
                total={metrics.totalFiles}
                data={metrics.directoryUsage}
              />
            ) : null}
          </div>
        </ReportSection>
      )}

      <ReportSection title="Pontuação e plano de 30 dias" description="Como a nota foi calculada e próximos passos.">
        <div className="space-y-4">
          {report.scoreRationale ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-sm text-slate-300">
              <h4 className="text-xs uppercase tracking-[0.3em] text-slate-500">Justificativa do score</h4>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-200">{report.scoreRationale}</p>
            </div>
          ) : null}
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-5 text-indigo-100">
            <p className="text-slate-100 whitespace-pre-line text-sm">
              {report.recommendation || 'Sem plano de ação retornado pela IA.'}
            </p>
          </div>
        </div>
      </ReportSection>
    </div>
  );
}

function ReportSection({ title, description, children }) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-lg font-semibold text-slate-100">{title}</h3>
        {description ? <p className="mt-1 text-sm text-slate-400">{description}</p> : null}
      </div>
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-5 shadow-inner">{children}</div>
    </section>
  );
}

function HighlightCard({ title, description, icon }) {
  return (
    <div className="rounded-2xl border border-slate-800/70 bg-slate-950/70 p-5 text-sm text-slate-300 shadow-[0_12px_32px_rgba(15,23,42,0.45)]">
      <div className="flex items-center gap-3 text-slate-100">
        {icon ? <span className="text-lg">{icon}</span> : null}
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      <p className="mt-3 text-xs text-slate-400 leading-relaxed">{description}</p>
    </div>
  );
}

function PriorityBadge({ level }) {
  const normalized = String(level ?? '').toLowerCase();
  const map = {
    alta: { label: 'Alta', className: 'bg-rose-500/15 text-rose-200 border border-rose-400/30' },
    média: { label: 'Média', className: 'bg-amber-500/15 text-amber-200 border border-amber-400/30' },
    baixa: { label: 'Baixa', className: 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/30' },
  };
  const style = map[normalized] ?? map.baixa;
  return (
    <span className={`rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.35em] ${style.className}`}>
      {style.label}
    </span>
  );
}

function DonutChart({ title, data = [] }) {
  if (!data.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/70 p-6 text-sm text-slate-400">
        {title}: sem dados suficientes.
      </div>
    );
  }

  const total = data.reduce((sum, entry) => sum + entry.percentage, 0) || 1;
  let current = 0;
  const segments = data
    .map((entry, index) => {
      const start = current;
      const slice = (entry.percentage / total) * 360;
      current += slice;
      const color = CHART_COLORS[index % CHART_COLORS.length];
      return `${color} ${start}deg ${start + slice}deg`;
    })
    .join(', ');

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
      <h4 className="text-sm font-semibold text-slate-100">{title}</h4>
      <div className="relative h-40 w-40">
        <div
          className="h-full w-full rounded-full"
          style={{
            background: `conic-gradient(${segments})`,
            boxShadow: '0 20px 45px rgba(59,130,246,0.35)',
          }}
        />
        <div className="absolute inset-6 flex flex-col items-center justify-center rounded-full bg-slate-950/90 px-4 text-center text-xs text-slate-300">
          <span className="text-[10px] uppercase tracking-[0.3em] text-slate-500">Total</span>
          <span className="mt-1 text-lg font-semibold text-indigo-200">{Math.round(total)}%</span>
        </div>
      </div>
      <ul className="w-full space-y-2 text-xs text-slate-300">
        {data.map((entry, index) => (
          <li key={`${entry.area}-${index}`} className="flex items-center justify-between">
            <span className="flex items-center gap-2 truncate">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
              />
              {entry.area}
            </span>
            <span>{entry.percentage}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StudyCard({ item }) {
  const priority = String(item.priority ?? '').toLowerCase();
  const icons = {
    alta: '🔥',
    média: '⚙️',
    baixa: '🌱',
  };
  const icon = icons[priority] ?? '🌱';

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5 shadow-[0_12px_36px_rgba(15,23,42,0.55)]">
      <div className="flex flex-wrap items-center justify-between gap-3 text-slate-100">
        <div className="flex items-center gap-3">
          <span className="text-xl">{icon}</span>
          <h4 className="text-base font-semibold">{item.area}</h4>
        </div>
        <PriorityBadge level={item.priority} />
      </div>
      {item.rationale ? (
        <p className="mt-3 text-sm text-slate-300 leading-relaxed">{item.rationale}</p>
      ) : null}
      <div className="mt-4 space-y-3">
        {item.learningPath.map((resource, index) => (
          <div
            key={`${resource.title}-${index}`}
            className="rounded-xl border border-slate-800/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-200"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-indigo-200">{resource.title}</span>
              {resource.effort ? (
                <span className="text-xs uppercase tracking-[0.3em] text-slate-500">{resource.effort}</span>
              ) : null}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="rounded-full border border-slate-700 px-2 py-0.5 uppercase tracking-[0.2em]">
                {resource.type}
              </span>
              {resource.url ? (
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-indigo-300 underline decoration-dotted hover:text-indigo-200"
                >
                  Acessar recurso
                </a>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RadialScore({ score }) {
  const value = Math.min(100, Math.max(0, Number(score ?? 0)));
  const angle = (value / 100) * 360;
  const trackColor = 'rgba(79, 70, 229, 0.15)';
  const gradient = `conic-gradient(#38bdf8 ${angle}deg, ${trackColor} ${angle}deg 360deg)`;

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 shadow-[0_10px_30px_rgba(59,130,246,0.35)]">
      <div
        className="relative h-16 w-16 rounded-full"
        style={{ background: gradient, boxShadow: '0 15px 40px rgba(14,165,233,0.35)' }}
      >
        <div className="absolute inset-2 flex flex-col items-center justify-center rounded-full bg-slate-950 text-indigo-100">
          <span className="text-lg font-semibold">{Math.round(value)}</span>
          <span className="text-[10px] uppercase tracking-[0.3em] text-indigo-200/70">Score</span>
        </div>
      </div>
      <p className="text-xs text-indigo-100/80 leading-tight">
        Avaliação consolidada da base de código. Quanto mais próximo de 100, maior a maturidade.
      </p>
    </div>
  );
}

function ChartCard({ title, total, data = [] }) {
  if (!data.length) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-sm text-slate-400">
        {title}: Sem dados suficientes.
      </div>
    );
  }

  const totalValue = data.reduce((sum, item) => sum + item.value, 0);
  const maxValue = Math.max(...data.map((item) => item.value));

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <h4 className="text-sm font-semibold text-slate-100">{title}</h4>
        <span>Total: {total ?? totalValue}</span>
      </div>
      <div className="mt-5 space-y-4">
        {data.map(({ label, value }, index) => {
          const relativePercent = maxValue ? Math.round((value / maxValue) * 100) : 0;
          const contribution = totalValue ? Math.round((value / totalValue) * 100) : 0;
          const color = CHART_COLORS[index % CHART_COLORS.length];
          return (
            <div key={`${label}-${value}`}>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="truncate pr-2 text-slate-300">{label}</span>
                <span className="text-slate-500">{value} • {contribution}%</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.max(10, relativePercent)}%`,
                    backgroundImage: `linear-gradient(90deg, ${color}, ${color}d9)`,
                    boxShadow: `0 0 12px ${color}66`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BulletList({ items = [] }) {
  const safeItems = Array.isArray(items) ? items.filter(Boolean) : [items].filter(Boolean);

  if (!safeItems.length) {
    return <p className="text-slate-500">Nenhum item disponível.</p>;
  }

  return (
    <ul className="space-y-3 text-slate-200">
      {safeItems.map((item, index) => (
        <li key={`${item}-${index}`} className="flex gap-3">
          <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-indigo-400" />
          <span className="whitespace-pre-line text-slate-300">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function ProfileCard({ title, items = [], type = 'neutral' }) {
  const typeStyles = {
    positive: 'border-emerald-500/30 bg-emerald-500/5 text-emerald-100',
    attention: 'border-amber-500/30 bg-amber-500/5 text-amber-100',
    neutral: 'border-slate-700 bg-slate-900 text-slate-200',
  };

  const safeItems = Array.isArray(items) ? items.filter(Boolean) : [items].filter(Boolean);

  return (
    <div className={`rounded-xl border p-4 shadow-sm ${typeStyles[type] ?? typeStyles.neutral}`}>
      <h4 className="text-sm font-semibold uppercase tracking-wide">{title}</h4>
      <ul className="mt-3 space-y-2 text-sm">
        {safeItems.length ? safeItems.map((item, index) => <li key={`${item}-${index}`}>{item}</li>) : 'Sem dados suficientes.'}
      </ul>
    </div>
  );
}
