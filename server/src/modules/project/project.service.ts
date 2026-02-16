import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Repo } from '../../schemas/repo.schema.js';
import { Issue } from '../../schemas/issue.schema.js';
import { PullRequest } from '../../schemas/pull-request.schema.js';
import { Milestone } from '../../schemas/milestone.schema.js';
import { User } from '../../schemas/user.schema.js';
import { decryptToken } from '../integration/token-crypto.js';

interface LangChainChatModule {
  ChatGoogleGenerativeAI: new (fields: {
    apiKey: string;
    model: string;
    temperature?: number;
    maxOutputTokens?: number;
  }) => {
    invoke: (
      input: Array<[role: 'system' | 'human' | 'ai', content: string]>,
    ) => Promise<{
      content?: unknown;
      usage_metadata?: Record<string, unknown>;
      response_metadata?: Record<string, unknown>;
    }>;
  };
}

@Injectable()
export class ProjectService {
  constructor(
    @InjectModel(Repo.name) private repoModel: Model<Repo>,
    @InjectModel(Issue.name) private issueModel: Model<Issue>,
    @InjectModel(PullRequest.name) private prModel: Model<PullRequest>,
    @InjectModel(Milestone.name) private milestoneModel: Model<Milestone>,
    @InjectModel(User.name) private userModel: Model<User>,
    private readonly configService: ConfigService,
  ) {}

  private async getRepoByFullName(fullName: string) {
    const repo = await this.repoModel.findOne({ fullName });
    if (!repo) {
      throw new NotFoundException(`Repository "${fullName}" not found`);
    }
    return repo;
  }

  async getIssuesByFullName(fullName: string, state?: string) {
    const repo = await this.getRepoByFullName(fullName);
    const filter: Record<string, unknown> = { repoId: repo._id };
    if (state && state !== 'all') {
      filter.state = state;
    }
    return this.issueModel.find(filter).sort({ githubCreatedAt: -1 }).lean();
  }

  async getPullRequestsByFullName(fullName: string, state?: string) {
    const repo = await this.getRepoByFullName(fullName);
    const filter: Record<string, unknown> = { repoId: repo._id };
    if (state && state !== 'all') {
      filter.state = state;
    }
    return this.prModel.find(filter).sort({ _id: -1 }).lean();
  }

  async getMilestonesByFullName(fullName: string, state?: string) {
    const repo = await this.getRepoByFullName(fullName);
    const filter: Record<string, unknown> = { repoId: repo._id };
    if (state && state !== 'all') {
      filter.state = state;
    }
    return this.milestoneModel.find(filter).sort({ dueOn: -1 }).lean();
  }

  async getDashboardSummaryByFullName(fullName: string) {
    const repo = await this.getRepoByFullName(fullName);
    const repoId = repo._id;

    const [
      openIssues,
      closedIssues,
      openPRs,
      mergedPRs,
      closedPRs,
      openMilestones,
      closedMilestones,
    ] = await Promise.all([
      this.issueModel.countDocuments({ repoId, state: 'open' }),
      this.issueModel.countDocuments({ repoId, state: 'closed' }),
      this.prModel.countDocuments({ repoId, state: 'open' }),
      this.prModel.countDocuments({ repoId, state: 'merged' }),
      this.prModel.countDocuments({ repoId, state: 'closed' }),
      this.milestoneModel.countDocuments({ repoId, state: 'open' }),
      this.milestoneModel.countDocuments({ repoId, state: 'closed' }),
    ]);

    return {
      repo: fullName,
      syncedAt: repo.syncedAt,
      issues: { open: openIssues, closed: closedIssues },
      pullRequests: { open: openPRs, merged: mergedPRs, closed: closedPRs },
      milestones: { open: openMilestones, closed: closedMilestones },
    };
  }

  // ── Chat Report ──────────────────────────────────────────────────────

  async generateChatReport(fullName: string, query: string) {
    const repo = await this.getRepoByFullName(fullName);
    const repoId = repo._id;

    const [issues, prs, milestones] = await Promise.all([
      this.issueModel.find({ repoId }).sort({ updatedAt: -1 }).limit(50).lean(),
      this.prModel.find({ repoId }).sort({ updatedAt: -1 }).limit(50).lean(),
      this.milestoneModel.find({ repoId }).sort({ dueOn: -1 }).limit(20).lean(),
    ]);

    const issueStatus = { open: 0, closed: 0 };
    for (const issue of issues) {
      if (issue.state === 'closed') issueStatus.closed++;
      else issueStatus.open++;
    }

    const prStatus = { open: 0, closed: 0, merged: 0 };
    for (const pr of prs) {
      if (pr.state === 'merged') prStatus.merged++;
      else if (pr.state === 'closed') prStatus.closed++;
      else prStatus.open++;
    }

    const context = {
      repo: fullName,
      summary: {
        issues: { total: issues.length, ...issueStatus },
        pullRequests: { total: prs.length, ...prStatus },
        milestones: milestones.length,
      },
      issues: issues.map((i) => ({
        number: i.number,
        title: i.title,
        state: i.state,
        labels: i.labels ?? [],
        createdAt: i.githubCreatedAt ? new Date(i.githubCreatedAt).toISOString() : null,
        closedAt: i.closedAt ? new Date(i.closedAt).toISOString() : null,
      })),
      pullRequests: prs.map((pr) => ({
        number: pr.number,
        title: pr.title,
        state: pr.state,
        author: pr.author ?? '',
        labels: pr.labels ?? [],
        mergedAt: pr.mergedAt ? new Date(pr.mergedAt).toISOString() : null,
      })),
      milestones: milestones.map((m) => ({
        title: m.title,
        state: m.state,
        dueOn: m.dueOn ? new Date(m.dueOn).toISOString() : null,
        openIssues: m.openIssues ?? 0,
        closedIssues: m.closedIssues ?? 0,
      })),
    };

    const today = new Date().toISOString().slice(0, 10);
    const systemPrompt = `You are SprintForge AI. Answer the user's query using only the provided project data. Today's date is ${today}. Output your response as well-structured markdown. Do not invent data not present in the input.`;
    const userPrompt = `User query: ${query}\n\nProject data:\n${JSON.stringify(context, null, 2)}`;

    const configuredGeminiKey = this.configService.get<string>('GEMINI_API_KEY', '').trim();
    const configuredGoogleKey = this.configService.get<string>('GOOGLE_API_KEY', '').trim();
    const apiKey = configuredGeminiKey || configuredGoogleKey;
    const model = 'gemini-2.5-flash';

    if (!apiKey) {
      return this.buildFallbackChatReport(query, context);
    }

    const startedAt = Date.now();
    try {
      const moduleName = '@langchain/google-genai';
      const mod = (await import(moduleName)) as unknown as LangChainChatModule;
      const llm = new mod.ChatGoogleGenerativeAI({
        apiKey,
        model,
        temperature: 0.2,
        maxOutputTokens: 4096,
      });

      const result = await llm.invoke([
        ['system', systemPrompt],
        ['human', userPrompt],
      ]);

      const content = this.extractLangChainContent(result.content).trim();
      if (!content) {
        throw new Error('Gemini response returned empty content');
      }

      const latencyMs = Date.now() - startedAt;
      const tokens = this.extractGeminiTokens(result) ?? this.estimateTokens(content);

      return {
        report: content,
        title: this.inferReportTitle(query),
        generatedAt: new Date().toISOString(),
        model,
        tokens,
        latencyMs,
      };
    } catch {
      return this.buildFallbackChatReport(query, context);
    }
  }

  async sendReportToTelegram(userId: string, content: string, title: string) {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.telegramBotToken || !user.telegramChatId) {
      throw new NotFoundException('Telegram not configured. Set bot token and chat ID in Settings.');
    }

    const encryptionKey = this.configService.get<string>('TOKEN_ENCRYPTION_KEY', '');
    const botToken = decryptToken(user.telegramBotToken, encryptionKey);
    const chatId = user.telegramChatId;

    const html = this.markdownToTelegramHtml(content, title);
    const chunks = this.splitTelegramMessage(html, 4096);

    let firstMessageId: number | undefined;
    for (const chunk of chunks) {
      const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: chunk,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`Telegram API error: ${response.status} — ${body}`);
      }

      if (!firstMessageId) {
        const json = (await response.json()) as { result?: { message_id?: number } };
        firstMessageId = json.result?.message_id;
      }
    }

    return {
      url: `https://t.me/c/${chatId}`,
      messageCount: chunks.length,
    };
  }

  // ── Private helpers ──────────────────────────────────────────────────

  private inferReportTitle(query: string): string {
    const q = query.toLowerCase();
    if (q.includes('issue')) return 'Issue Report';
    if (q.includes('pull') || q.includes('merge') || q.includes('pr')) return 'Merge Request Report';
    if (q.includes('milestone')) return 'Milestone Report';
    if (q.includes('summary') || q.includes('overview')) return 'Project Summary';
    return 'AI Chat Report';
  }

  private buildFallbackChatReport(query: string, context: Record<string, unknown>) {
    const s = context.summary as {
      issues: { total: number; open: number; closed: number };
      pullRequests: { total: number; open: number; closed: number; merged: number };
      milestones: number;
    };

    const report = [
      `# ${this.inferReportTitle(query)}`,
      '',
      `> Query: "${query}"`,
      '',
      '*Generated using deterministic fallback (GEMINI_API_KEY is not configured).*',
      '',
      '## Summary',
      `- **Issues:** ${s.issues.total} total (${s.issues.open} open, ${s.issues.closed} closed)`,
      `- **Pull Requests:** ${s.pullRequests.total} total (${s.pullRequests.open} open, ${s.pullRequests.merged} merged, ${s.pullRequests.closed} closed)`,
      `- **Milestones:** ${s.milestones}`,
    ].join('\n');

    return {
      report,
      title: this.inferReportTitle(query),
      generatedAt: new Date().toISOString(),
      model: 'deterministic-fallback',
      tokens: this.estimateTokens(report),
      latencyMs: 0,
    };
  }

  private markdownToTelegramHtml(markdown: string, title: string): string {
    let html = `<b>${this.escapeHtml(title)}</b>\n\n`;

    const lines = markdown.split('\n');
    for (const line of lines) {
      let processed = line;

      // Headers
      const headerMatch = processed.match(/^(#{1,6})\s+(.+)/);
      if (headerMatch) {
        processed = `<b>${this.escapeHtml(headerMatch[2])}</b>`;
        html += processed + '\n';
        continue;
      }

      // Bold
      processed = processed.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      // Italic
      processed = processed.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<i>$1</i>');
      // Inline code
      processed = processed.replace(/`([^`]+)`/g, '<code>$1</code>');

      html += processed + '\n';
    }

    return html.trim();
  }

  private splitTelegramMessage(text: string, maxLength: number): string[] {
    if (text.length <= maxLength) return [text];

    const chunks: string[] = [];
    let remaining = text;

    while (remaining.length > 0) {
      if (remaining.length <= maxLength) {
        chunks.push(remaining);
        break;
      }

      let splitIndex = remaining.lastIndexOf('\n', maxLength);
      if (splitIndex <= 0) {
        splitIndex = maxLength;
      }

      chunks.push(remaining.slice(0, splitIndex));
      remaining = remaining.slice(splitIndex).replace(/^\n/, '');
    }

    return chunks;
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  private extractLangChainContent(content: unknown): string {
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
      return content
        .map((chunk) => {
          if (typeof chunk === 'string') return chunk;
          if (chunk && typeof chunk === 'object' && 'text' in chunk && typeof (chunk as { text?: unknown }).text === 'string') {
            return (chunk as { text: string }).text;
          }
          return '';
        })
        .join('\n')
        .trim();
    }
    return '';
  }

  private estimateTokens(content: string): number {
    const chars = content.trim().length;
    return chars === 0 ? 0 : Math.ceil(chars / 4);
  }

  private extractGeminiTokens(result: {
    usage_metadata?: Record<string, unknown>;
    response_metadata?: Record<string, unknown>;
  }): number | null {
    const usage = result.usage_metadata ?? {};
    const usageTotal = usage.total_tokens;
    if (typeof usageTotal === 'number' && Number.isFinite(usageTotal)) return usageTotal;

    const responseMetadata = result.response_metadata ?? {};
    const tokenUsage = responseMetadata.tokenUsage as { totalTokens?: unknown } | undefined;
    if (tokenUsage && typeof tokenUsage.totalTokens === 'number') return tokenUsage.totalTokens;

    return null;
  }
}
