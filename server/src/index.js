import './config/loadEnv.js';

import express from 'express';
import cors from 'cors';

import { analyzeRepository, cleanupWorkdir, detectTechnologies } from './services/repoAnalyzer.js';
import { generateTechnicalReport, answerFollowupQuestion } from './services/aiReporter.js';

const app = express();
const port = process.env.PORT ?? 4000;

app.use(
  cors({
    origin: process.env.CORS_ALLOWED_ORIGINS?.split(',') ?? '*',
  }),
);
app.use(express.json({ limit: '2mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/analyze', async (req, res) => {
  const repoUrl = req.body?.repoUrl?.trim();

  if (!repoUrl) {
    return res.status(400).json({ message: 'O campo repoUrl é obrigatório.' });
  }

  if (!isGithubUrl(repoUrl)) {
    return res.status(400).json({ message: 'Informe uma URL pública válida do GitHub.' });
  }

  let analysis = null;

  try {
    analysis = await analyzeRepository(repoUrl);
    const technologies = await detectTechnologies(analysis.files);
    const report = await generateTechnicalReport({
      repoUrl,
      repoName: analysis.repoName,
      technologies,
      files: analysis.files,
      structureSummary: analysis.structureSummary,
      metrics: analysis.metrics,
    });

    return res.json({
      summary: report.summary,
      architectureReview: report.architectureReview,
      securityReview: report.securityReview,
      securityAlerts: report.securityAlerts,
      codeQuality: report.codeQuality,
      testingAndAutomation: report.testingAndAutomation,
      technologies: report.technologies ?? technologies,
      feedback: report.feedback,
      risks: report.risks,
      learningRoadmap: report.learningRoadmap,
      developerProfile: report.developerProfile,
      opportunities: report.opportunities,
      weaknessBreakdown: report.weaknessBreakdown,
      studyPlan: report.studyPlan,
      score: report.score,
      scoreRationale: report.scoreRationale,
      recommendation: report.recommendation,
      structureSummary: analysis.structureSummary,
      metrics: analysis.metrics,
    });
  } catch (error) {
    const status = error.message?.startsWith('Falha ao clonar') ? 400 : 500;
    return res.status(status).json({
      message: 'Não foi possível concluir a análise do repositório.',
      details: error.message,
    });
  } finally {
    await cleanupWorkdir(analysis?.workdir);
  }
});

app.post('/api/ask', async (req, res) => {
  const question = req.body?.question?.trim();
  const report = req.body?.report;
  const technologies = req.body?.technologies;

  if (!question) {
    return res.status(400).json({ message: 'O campo question é obrigatório.' });
  }

  if (!report) {
    return res.status(400).json({ message: 'O relatório atual é necessário para responder perguntas.' });
  }

  try {
    const response = await answerFollowupQuestion({ question, report, technologies });
    res.json(response);
  } catch (error) {
    res.status(500).json({
      message: 'Não foi possível responder à pergunta.',
      details: error.message,
    });
  }
});

app.listen(port, () => {
  console.log(`Repo Insight AI server listening on port ${port}`);
});

function isGithubUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname === 'github.com';
  } catch {
    return false;
  }
}
