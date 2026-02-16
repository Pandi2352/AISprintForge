import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { AiDocument } from '../../schemas/ai-document.schema.js';
import { Sprint } from '../../schemas/sprint.schema.js';
import { SprintItem } from '../../schemas/sprint-item.schema.js';
import { Issue } from '../../schemas/issue.schema.js';
import { PullRequest } from '../../schemas/pull-request.schema.js';

type DocumentType = 'sprint_summary' | 'release_notes' | 'tech_notes' | 'merge_activity';

interface SprintContextContract {
  sprint: {
    id: string;
    name: string;
    status: string;
    startDate: string;
    endDate: string;
    totalItems: number;
    completedItems: number;
    carryOverItems: number;
  };
  items: {
    total: number;
    planned: number;
    done: number;
    carryover: number;
    topLabels: string[];
    samples: Array<{
      issueNumber: number;
      title: string;
      status: string;
      labels: string[];
    }>;
  };
  issues: {
    total: number;
    open: number;
    closed: number;
    topLabels: string[];
    samples: Array<{
      number: number;
      title: string;
      state: string;
      labels: string[];
    }>;
  };
  pullRequests: {
    total: number;
    open: number;
    closed: number;
    merged: number;
    topLabels: string[];
    samples: Array<{
      number: number;
      title: string;
      state: string;
      labels: string[];
      linkedIssues: number[];
    }>;
    mergeDetails?: {
      totalCommits: number;
      totalAdditions: number;
      totalDeletions: number;
      topContributors: Array<{ author: string; mergeCount: number }>;
      topReviewers: Array<{ reviewer: string; reviewCount: number }>;
      mergedPRs: Array<{
        number: number;
        title: string;
        author: string;
        mergedBy: string;
        commitCount: number;
        additions: number;
        deletions: number;
        sourceBranch: string;
        targetBranch: string;
        reviewers: string[];
        commitMessages: string[];
      }>;
    };
  };
}

interface GeneratedDocument {
  content: string;
  aiModel: string;
  tokens: number;
  latencyMs: number;
  promptVersion: string;
  generationMeta: Record<string, unknown>;
}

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
export class AiService {
  private readonly promptVersion = 'v1';

  constructor(
    @InjectModel(AiDocument.name) private readonly aiDocModel: Model<AiDocument>,
    @InjectModel(Sprint.name) private readonly sprintModel: Model<Sprint>,
    @InjectModel(SprintItem.name) private readonly sprintItemModel: Model<SprintItem>,
    @InjectModel(Issue.name) private readonly issueModel: Model<Issue>,
    @InjectModel(PullRequest.name) private readonly prModel: Model<PullRequest>,
    private readonly configService: ConfigService,
  ) {}

  async generateSprintSummary(sprintId: string, force = false) {
    return this.generateDocument(sprintId, 'sprint_summary', force);
  }

  async generateReleaseNotes(sprintId: string, force = false) {
    return this.generateDocument(sprintId, 'release_notes', force);
  }

  async generateTechNotes(sprintId: string, force = false) {
    return this.generateDocument(sprintId, 'tech_notes', force);
  }

  async generateMergeActivityReport(sprintId: string, force = false) {
    return this.generateDocument(sprintId, 'merge_activity', force);
  }

  async regenerateDocument(docId: string) {
    const existingDoc = await this.aiDocModel.findById(docId).select('sprintId type');
    if (!existingDoc) {
      throw new NotFoundException('Document not found');
    }

    return this.generateDocument(String(existingDoc.sprintId), existingDoc.type as DocumentType, true);
  }

  private async generateDocument(sprintId: string, type: DocumentType, force = false) {
    const normalizedSprintId = sprintId.trim();
    if (!isValidObjectId(normalizedSprintId)) {
      throw new BadRequestException(
        'Invalid sprintId format. Expected 24-character sprint ID.',
      );
    }

    if (!force) {
      const existing = await this.aiDocModel
        .findOne({ sprintId: normalizedSprintId, type })
        .sort({ createdAt: -1 });
      if (existing) {
        return existing;
      }
    }

    const context = await this.buildSprintContext(normalizedSprintId);
    const generated = await this.generateWithLlm(type, context);

    return this.aiDocModel.create({
      sprintId: normalizedSprintId,
      type,
      content: generated.content,
      aiModel: generated.aiModel,
      tokens: generated.tokens,
      latencyMs: generated.latencyMs,
      promptVersion: generated.promptVersion,
      generationMeta: generated.generationMeta,
    });
  }

  private async buildSprintContext(sprintId: string): Promise<SprintContextContract> {
    const sprint = await this.sprintModel.findById(sprintId).lean();
    if (!sprint) {
      throw new NotFoundException('Sprint not found');
    }

    const [items, issues, prs] = await Promise.all([
      this.sprintItemModel.find({ sprintId: sprint._id }).sort({ updatedAt: -1 }).limit(500).lean(),
      this.issueModel.find({ repoId: sprint.repoId }).sort({ updatedAt: -1 }).limit(500).lean(),
      this.prModel.find({ repoId: sprint.repoId }).sort({ updatedAt: -1 }).limit(500).lean(),
    ]);

    // Compute counts from LIVE sprint items — never trust cached sprint document counters
    const itemStatus = { planned: 0, done: 0, carryover: 0 };
    for (const item of items) {
      if (item.status === 'done') {
        itemStatus.done += 1;
      } else if (item.status === 'carryover') {
        itemStatus.carryover += 1;
      } else {
        itemStatus.planned += 1;
      }
    }

    // Compute issue counts from LIVE issue documents
    const issueStatus = { open: 0, closed: 0 };
    for (const issue of issues) {
      if (issue.state === 'closed') {
        issueStatus.closed += 1;
      } else {
        issueStatus.open += 1;
      }
    }

    const prStatus = { open: 0, closed: 0, merged: 0 };
    for (const pr of prs) {
      if (pr.state === 'merged') {
        prStatus.merged += 1;
      } else if (pr.state === 'closed') {
        prStatus.closed += 1;
      } else {
        prStatus.open += 1;
      }
    }

    return {
      sprint: {
        id: String(sprint._id),
        name: sprint.name,
        status: sprint.status,
        startDate: new Date(sprint.startDate).toISOString(),
        endDate: new Date(sprint.endDate).toISOString(),
        // Use COMPUTED counts from live sprint items, not stale sprint document
        totalItems: items.length,
        completedItems: itemStatus.done,
        carryOverItems: itemStatus.carryover,
      },
      items: {
        total: items.length,
        planned: itemStatus.planned,
        done: itemStatus.done,
        carryover: itemStatus.carryover,
        topLabels: this.topLabels(items.flatMap((item) => item.labels ?? [])),
        samples: items.slice(0, 8).map((item) => ({
          issueNumber: item.issueNumber,
          title: item.title,
          status: item.status,
          labels: item.labels ?? [],
        })),
      },
      issues: {
        total: issues.length,
        open: issueStatus.open,
        closed: issueStatus.closed,
        topLabels: this.topLabels(issues.flatMap((issue) => issue.labels ?? [])),
        samples: issues.slice(0, 8).map((issue) => ({
          number: issue.number,
          title: issue.title,
          state: issue.state,
          labels: issue.labels ?? [],
        })),
      },
      pullRequests: {
        total: prs.length,
        open: prStatus.open,
        closed: prStatus.closed,
        merged: prStatus.merged,
        topLabels: this.topLabels(prs.flatMap((pr) => pr.labels ?? [])),
        samples: prs.slice(0, 8).map((pr) => ({
          number: pr.number,
          title: pr.title,
          state: pr.state,
          labels: pr.labels ?? [],
          linkedIssues: pr.linkedIssues ?? [],
        })),
        mergeDetails: this.buildMergeDetails(prs),
      },
    };
  }

  private buildMergeDetails(prs: any[]) {
    const mergedPRs = prs.filter((pr) => pr.state === 'merged');
    if (mergedPRs.length === 0) return undefined;

    let totalCommits = 0;
    let totalAdditions = 0;
    let totalDeletions = 0;
    const contributorMap = new Map<string, number>();
    const reviewerMap = new Map<string, number>();

    const mergedPRDetails = mergedPRs.slice(0, 20).map((pr) => {
      const commitCount = pr.commitCount ?? (pr.commits?.length ?? 0);
      totalCommits += commitCount;
      totalAdditions += pr.additions ?? 0;
      totalDeletions += pr.deletions ?? 0;

      const author = pr.author ?? '';
      if (author) contributorMap.set(author, (contributorMap.get(author) ?? 0) + 1);

      for (const reviewer of pr.reviewers ?? []) {
        if (reviewer) reviewerMap.set(reviewer, (reviewerMap.get(reviewer) ?? 0) + 1);
      }

      return {
        number: pr.number,
        title: pr.title,
        author,
        mergedBy: pr.mergedBy ?? '',
        commitCount,
        additions: pr.additions ?? 0,
        deletions: pr.deletions ?? 0,
        sourceBranch: pr.sourceBranch ?? '',
        targetBranch: pr.targetBranch ?? '',
        reviewers: pr.reviewers ?? [],
        commitMessages: (pr.commits ?? []).slice(0, 5).map((c: any) => c.message ?? ''),
      };
    });

    const topContributors = Array.from(contributorMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([author, mergeCount]) => ({ author, mergeCount }));

    const topReviewers = Array.from(reviewerMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([reviewer, reviewCount]) => ({ reviewer, reviewCount }));

    return {
      totalCommits,
      totalAdditions,
      totalDeletions,
      topContributors,
      topReviewers,
      mergedPRs: mergedPRDetails,
    };
  }

  private topLabels(labels: string[]) {
    const frequency = new Map<string, number>();
    for (const label of labels) {
      const normalized = label.trim().toLowerCase();
      if (!normalized) {
        continue;
      }
      frequency.set(normalized, (frequency.get(normalized) ?? 0) + 1);
    }

    return Array.from(frequency.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([name]) => name);
  }

  private async generateWithLlm(
    type: DocumentType,
    context: SprintContextContract,
  ): Promise<GeneratedDocument> {
    const configuredGeminiKey = this.configService.get<string>('GEMINI_API_KEY', '').trim();
    const configuredGoogleKey = this.configService.get<string>('GOOGLE_API_KEY', '').trim();
    const apiKey = configuredGeminiKey || configuredGoogleKey;
    const model = 'gemini-2.5-flash';

    if (!apiKey) {
      return this.generateFallbackDocument(
        type,
        context,
        'GEMINI_API_KEY is not configured',
      );
    }

    const startedAt = Date.now();
    try {
      const moduleName = '@langchain/google-genai';
      const module = (await import(moduleName)) as unknown as LangChainChatModule;
      const llm = new module.ChatGoogleGenerativeAI({
        apiKey,
        model,
        temperature: 0.2,
        maxOutputTokens: 4096,
      });

      const result = await llm.invoke([
        ['system', this.systemPromptForType(type)],
        ['human', this.userPromptForType(type, context)],
      ]);

      const content = this.extractLangChainContent(result.content).trim();
      if (!content) {
        throw new Error('Gemini response returned empty content');
      }

      const latencyMs = Date.now() - startedAt;
      return {
        content,
        aiModel: model,
        tokens: this.extractGeminiTokens(result) ?? this.estimateTokens(content),
        latencyMs,
        promptVersion: this.promptVersion,
        generationMeta: {
          provider: 'gemini-langchain',
          fallback: false,
          generatedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'LLM generation failed';
      return this.generateFallbackDocument(type, context, reason);
    }
  }

  private systemPromptForType(type: DocumentType) {
    const baseRules =
      'You are SprintForge AI. Generate concise, factual markdown. Do not invent metrics not present in input. Mention risks and blockers explicitly.';

    if (type === 'sprint_summary') {
      return `${baseRules}\nUse sections: Overview, Delivery Metrics, Risks, Next Actions.`;
    }
    if (type === 'release_notes') {
      return `${baseRules}\nUse sections: Highlights, Fixes, Improvements, Known Issues, Rollout Notes.`;
    }
    if (type === 'merge_activity') {
      return `${baseRules}\nUse sections: Merge Overview, Key Changes, Contributor Summary, Code Review Quality, Notable Commits, Recommendations.`;
    }
    return `${baseRules}\nUse sections: Technical Changes, Quality Signals, Operational Notes, Follow-ups.`;
  }

  private userPromptForType(type: DocumentType, context: SprintContextContract) {
    return [
      `Prompt version: ${this.promptVersion}`,
      `Document type: ${type}`,
      'Input contract JSON:',
      JSON.stringify(context, null, 2),
      'Return only markdown content.',
    ].join('\n\n');
  }

  private extractLangChainContent(content: unknown): string {
    if (typeof content === 'string') {
      return content;
    }

    if (Array.isArray(content)) {
      return content
        .map((chunk) => {
          if (typeof chunk === 'string') {
            return chunk;
          }
          if (
            chunk &&
            typeof chunk === 'object' &&
            'text' in chunk &&
            typeof (chunk as { text?: unknown }).text === 'string'
          ) {
            return (chunk as { text: string }).text;
          }
          return '';
        })
        .join('\n')
        .trim();
    }

    return '';
  }

  private estimateTokens(content: string) {
    const chars = content.trim().length;
    if (chars === 0) {
      return 0;
    }
    return Math.ceil(chars / 4);
  }

  private extractGeminiTokens(result: {
    usage_metadata?: Record<string, unknown>;
    response_metadata?: Record<string, unknown>;
  }) {
    const usage = result.usage_metadata ?? {};
    const usageTotal = usage.total_tokens;
    if (typeof usageTotal === 'number' && Number.isFinite(usageTotal)) {
      return usageTotal;
    }

    const responseMetadata = result.response_metadata ?? {};
    const tokenUsage = responseMetadata.tokenUsage as
      | { totalTokens?: unknown }
      | undefined;
    if (tokenUsage && typeof tokenUsage.totalTokens === 'number') {
      return tokenUsage.totalTokens;
    }

    return null;
  }

  private generateFallbackDocument(
    type: DocumentType,
    context: SprintContextContract,
    reason: string,
  ): GeneratedDocument {
    const header = this.documentTitle(type);
    const overview = [
      `# ${header}`,
      '',
      `Generated using deterministic fallback (${reason}).`,
      '',
      `Sprint: **${context.sprint.name}** (${context.sprint.status})`,
      `Window: ${context.sprint.startDate.slice(0, 10)} to ${context.sprint.endDate.slice(0, 10)}`,
      '',
    ];

    const contentByType: Record<DocumentType, string[]> = {
      sprint_summary: [
        '## Overview',
        `- Total sprint items: ${context.items.total}`,
        `- Done: ${context.items.done}, Planned: ${context.items.planned}, Carryover: ${context.items.carryover}`,
        '',
        '## Delivery Metrics',
        `- Issues: ${context.issues.total} (open ${context.issues.open}, closed ${context.issues.closed})`,
        `- Pull requests: ${context.pullRequests.total} (open ${context.pullRequests.open}, closed ${context.pullRequests.closed}, merged ${context.pullRequests.merged})`,
        '',
        '## Risks',
        `- Carryover count is ${context.items.carryover}.`,
        `- Open issue load is ${context.issues.open}.`,
        '',
        '## Next Actions',
        '- Prioritize carryover and blocked work in next sprint planning.',
        '- Validate issue-to-PR linkage for release readiness.',
      ],
      release_notes: [
        '## Highlights',
        `- Completed sprint items: ${context.items.done}`,
        `- Merged pull requests: ${context.pullRequests.merged}`,
        '',
        '## Fixes',
        `- Closed issues: ${context.issues.closed}`,
        '',
        '## Improvements',
        `- Top engineering focus labels: ${context.items.topLabels.join(', ') || 'N/A'}`,
        '',
        '## Known Issues',
        `- Open issues remaining: ${context.issues.open}`,
        '',
        '## Rollout Notes',
        '- Monitor post-release issue intake and regression trend.',
      ],
      tech_notes: [
        '## Technical Changes',
        `- PR volume: ${context.pullRequests.total}, merged: ${context.pullRequests.merged}`,
        `- Item sample size tracked: ${context.items.samples.length}`,
        '',
        '## Quality Signals',
        `- Open/closed issue ratio: ${context.issues.open}/${context.issues.closed}`,
        `- Carryover indicator: ${context.items.carryover}`,
        '',
        '## Operational Notes',
        `- Dominant labels: ${context.pullRequests.topLabels.join(', ') || 'N/A'}`,
        '',
        '## Follow-ups',
        '- Review long-running open issues and missing linkage metadata.',
      ],
      merge_activity: this.buildMergeActivityFallback(context),
    };

    const content = [...overview, ...contentByType[type]].join('\n');
    return {
      content,
      aiModel: 'deterministic-fallback-v1',
      tokens: this.estimateTokens(content),
      latencyMs: 0,
      promptVersion: this.promptVersion,
      generationMeta: {
        provider: 'fallback',
        fallback: true,
        fallbackReason: reason,
        generatedAt: new Date().toISOString(),
      },
    };
  }

  private buildMergeActivityFallback(context: SprintContextContract): string[] {
    const md = context.pullRequests.mergeDetails;
    if (!md) {
      return [
        '## Merge Overview',
        `- Merged PRs: ${context.pullRequests.merged}`,
        `- No detailed merge data available.`,
        '',
        '## Recommendations',
        '- Sync with enhanced merge tracking to get detailed commit and contributor data.',
      ];
    }

    const lines: string[] = [
      '## Merge Overview',
      `- Total merged PRs: ${md.mergedPRs.length}`,
      `- Total commits: ${md.totalCommits}`,
      `- Lines added: ${md.totalAdditions}, Lines deleted: ${md.totalDeletions}`,
      '',
      '## Key Changes',
      ...md.mergedPRs.slice(0, 5).map(
        (pr) => `- **#${pr.number}** ${pr.title} (by ${pr.author}, +${pr.additions}/-${pr.deletions})`,
      ),
      '',
      '## Contributor Summary',
      ...md.topContributors.map((c) => `- ${c.author}: ${c.mergeCount} merged PRs`),
      '',
      '## Code Review Quality',
      `- Active reviewers: ${md.topReviewers.length}`,
      ...md.topReviewers.map((r) => `- ${r.reviewer}: ${r.reviewCount} reviews`),
      '',
      '## Notable Commits',
      ...md.mergedPRs
        .flatMap((pr) => pr.commitMessages.slice(0, 2).map((msg) => `- ${msg.split('\n')[0]}`))
        .slice(0, 8),
      '',
      '## Recommendations',
      '- Ensure all PRs have at least one reviewer for code quality.',
      '- Monitor large PRs (high line count) for review thoroughness.',
    ];

    return lines;
  }

  private documentTitle(type: DocumentType) {
    if (type === 'sprint_summary') {
      return 'Sprint Summary';
    }
    if (type === 'release_notes') {
      return 'Release Notes';
    }
    if (type === 'merge_activity') {
      return 'Merge Activity Report';
    }
    return 'Technical Notes';
  }
}
