import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { AiDocument } from '../../schemas/ai-document.schema.js';
import { Sprint } from '../../schemas/sprint.schema.js';
import { Repo } from '../../schemas/repo.schema.js';
import { Integration } from '../../schemas/integration.schema.js';
import { IntegrationRepo } from '../../schemas/integration-repo.schema.js';
import { User } from '../../schemas/user.schema.js';
import { decryptToken } from '../integration/token-crypto.js';
import { PublishDto } from './dto/publish.dto.js';

interface GithubPublishContext {
  integration: Integration;
  token: string;
  owner: string;
  repo: string;
  repoFullName: string;
}

@Injectable()
export class PublishService {
  constructor(
    @InjectModel(AiDocument.name) private readonly aiDocumentModel: Model<AiDocument>,
    @InjectModel(Sprint.name) private readonly sprintModel: Model<Sprint>,
    @InjectModel(Repo.name) private readonly repoModel: Model<Repo>,
    @InjectModel(Integration.name) private readonly integrationModel: Model<Integration>,
    @InjectModel(IntegrationRepo.name) private readonly integrationRepoModel: Model<IntegrationRepo>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly configService: ConfigService,
  ) {}

  async publish(sprintId: string, dto: PublishDto, userId: string) {
    if (!isValidObjectId(sprintId)) {
      throw new BadRequestException('Invalid sprintId format');
    }

    const sprint = await this.sprintModel.findById(sprintId);
    if (!sprint) {
      throw new NotFoundException('Sprint not found');
    }

    const docs = await this.resolveDocuments(sprintId, dto.documentIds ?? []);
    if (docs.length === 0) {
      throw new BadRequestException('No documents found to publish for this sprint');
    }

    if (dto.target === 'telegram') {
      const repo = await this.repoModel.findById(sprint.repoId).select('fullName url');
      return this.publishToTelegram(userId, sprint, docs, repo);
    }

    const markdown = this.buildPublishMarkdown(sprint, docs);

    if (dto.target !== 'commit' && dto.target !== 'issue_comment') {
      throw new BadRequestException(
        `Publish target "${dto.target}" is not implemented yet. Use "commit", "issue_comment", or "telegram".`,
      );
    }

    const github = await this.resolveGithubContext(sprint, dto, userId);

    if (dto.target === 'issue_comment') {
      return this.publishIssueComment(github, sprintId, markdown, dto, docs.length);
    }

    return this.publishCommit(github, sprint, sprintId, markdown, dto, docs.length);
  }

  private async resolveDocuments(sprintId: string, documentIds: string[]) {
    if (documentIds.length > 0) {
      const validIds = documentIds.filter((id) => isValidObjectId(id));
      if (validIds.length === 0) {
        return [];
      }
      return this.aiDocumentModel
        .find({
          _id: { $in: validIds },
          sprintId,
        })
        .sort({ createdAt: -1 });
    }

    const docs = await this.aiDocumentModel.find({ sprintId }).sort({ createdAt: -1 });
    const latestByType = new Map<string, AiDocument>();
    for (const doc of docs) {
      if (!latestByType.has(doc.type)) {
        latestByType.set(doc.type, doc);
      }
    }

    return Array.from(latestByType.values());
  }

  private async resolveGithubContext(
    sprint: Sprint,
    dto: PublishDto,
    userId: string,
  ): Promise<GithubPublishContext> {
    const repoFullName = await this.resolveRepoFullName(sprint, dto.repoFullName);
    const [owner, repo] = repoFullName.split('/');
    if (!owner || !repo) {
      throw new BadRequestException(
        'Invalid repoFullName. Expected "owner/repo" format for GitHub publish.',
      );
    }

    const integration = await this.resolveGithubIntegration(userId, dto.integrationId, repoFullName);
    if (!integration.accessToken) {
      throw new BadRequestException('GitHub integration token is missing');
    }

    const token = decryptToken(integration.accessToken, this.getTokenEncryptionKey());
    return {
      integration,
      token,
      owner,
      repo,
      repoFullName,
    };
  }

  private async resolveRepoFullName(sprint: Sprint, requested?: string) {
    const trimmed = requested?.trim();
    if (trimmed) {
      return trimmed;
    }

    const repo = await this.repoModel.findById(sprint.repoId).select('fullName');
    if (!repo?.fullName) {
      throw new BadRequestException(
        'Repository context is missing. Provide repoFullName in publish request.',
      );
    }

    return repo.fullName;
  }

  private async resolveGithubIntegration(
    userId: string,
    integrationId: string | undefined,
    repoFullName: string,
  ) {
    if (integrationId?.trim()) {
      const direct = await this.integrationModel.findOne({
        _id: integrationId.trim(),
        userId,
        provider: 'github',
      });
      if (!direct) {
        throw new NotFoundException('GitHub integration not found for current user');
      }
      return direct;
    }

    const linkedRepos = await this.integrationRepoModel
      .find({ fullName: repoFullName, isActive: true })
      .select('integrationId');
    const integrationIds = linkedRepos.map((entry) => entry.integrationId);

    if (integrationIds.length === 0) {
      throw new BadRequestException(
        'No GitHub integration is linked to this repo. Provide integrationId explicitly.',
      );
    }

    const integration = await this.integrationModel.findOne({
      _id: { $in: integrationIds },
      userId,
      provider: 'github',
    });

    if (!integration) {
      throw new NotFoundException('GitHub integration not found for this selected project');
    }

    return integration;
  }

  private buildPublishMarkdown(sprint: Sprint, docs: AiDocument[]) {
    const titleByType: Record<string, string> = {
      sprint_summary: 'Sprint Summary',
      release_notes: 'Release Notes',
      tech_notes: 'Technical Notes',
      merge_activity: 'Merge Activity Report',
    };

    const docOrder = ['sprint_summary', 'release_notes', 'tech_notes', 'merge_activity'];
    const orderedDocs = [...docs].sort(
      (a, b) => docOrder.indexOf(a.type) - docOrder.indexOf(b.type),
    );

    const sections = orderedDocs.map((doc) => {
      const title = titleByType[doc.type] || doc.type;
      const createdAtValue = (doc as unknown as { createdAt?: Date }).createdAt;
      const createdAt = createdAtValue
        ? new Date(createdAtValue).toISOString()
        : new Date().toISOString();
      return [
        `## ${title}`,
        '',
        `Generated: ${createdAt}`,
        `Model: ${doc.aiModel || 'N/A'}`,
        '',
        doc.content.trim(),
      ].join('\n');
    });

    return [
      `# Sprint Publish: ${sprint.name}`,
      '',
      `Sprint ID: ${String(sprint._id)}`,
      `Status: ${sprint.status}`,
      `Window: ${new Date(sprint.startDate).toISOString().slice(0, 10)} to ${new Date(
        sprint.endDate,
      )
        .toISOString()
        .slice(0, 10)}`,
      `Published At: ${new Date().toISOString()}`,
      '',
      ...sections,
      '',
    ].join('\n');
  }

  private async publishCommit(
    github: GithubPublishContext,
    sprint: Sprint,
    sprintId: string,
    markdown: string,
    dto: PublishDto,
    documentCount: number,
  ) {
    const branch = dto.branch?.trim() || 'main';
    const path = dto.path?.trim() || `docs/sprintforge/${sprintId}.md`;
    const encodedPath = encodeURIComponent(path);

    const existing = await this.githubRequest<{ sha: string } | null>(
      `/repos/${encodeURIComponent(github.owner)}/${encodeURIComponent(github.repo)}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`,
      github.token,
      'GET',
      undefined,
      true,
    );

    const payload: Record<string, unknown> = {
      message: `docs: publish sprint ${sprint.name} (${sprintId})`,
      content: Buffer.from(markdown, 'utf8').toString('base64'),
      branch,
    };

    if (existing?.sha) {
      payload.sha = existing.sha;
    }

    const result = await this.githubRequest<{
      content?: { html_url?: string };
      commit?: { sha?: string; html_url?: string };
    }>(
      `/repos/${encodeURIComponent(github.owner)}/${encodeURIComponent(github.repo)}/contents/${encodedPath}`,
      github.token,
      'PUT',
      payload,
    );

    return {
      target: 'commit',
      status: 'published',
      url:
        result.content?.html_url ||
        result.commit?.html_url ||
        `https://github.com/${github.repoFullName}/blob/${encodeURIComponent(branch)}/${path}`,
      repoFullName: github.repoFullName,
      path,
      branch,
      commitSha: result.commit?.sha ?? '',
      integrationId: String(github.integration._id),
      documentCount,
      publishedAt: new Date().toISOString(),
    };
  }

  private async publishIssueComment(
    github: GithubPublishContext,
    sprintId: string,
    markdown: string,
    dto: PublishDto,
    documentCount: number,
  ) {
    const issueNumber = Number(dto.issueNumber ?? 0);
    if (!Number.isFinite(issueNumber) || issueNumber < 1) {
      throw new BadRequestException(
        'issueNumber is required and must be a positive integer for issue_comment target',
      );
    }

    const commentBody = [
      `Sprint publish for ${sprintId}`,
      '',
      markdown,
    ].join('\n');

    const result = await this.githubRequest<{ html_url?: string; id?: number }>(
      `/repos/${encodeURIComponent(github.owner)}/${encodeURIComponent(github.repo)}/issues/${issueNumber}/comments`,
      github.token,
      'POST',
      { body: commentBody },
    );

    return {
      target: 'issue_comment',
      status: 'published',
      url: result.html_url || `https://github.com/${github.repoFullName}/issues/${issueNumber}`,
      repoFullName: github.repoFullName,
      issueNumber,
      integrationId: String(github.integration._id),
      documentCount,
      publishedAt: new Date().toISOString(),
    };
  }

  private async publishToTelegram(
    userId: string,
    sprint: Sprint,
    docs: AiDocument[],
    repo: Repo | null,
  ) {
    const user = await this.userModel
      .findById(userId)
      .select('telegramBotToken telegramChatId');

    if (!user?.telegramBotToken || !user?.telegramChatId) {
      throw new BadRequestException(
        'Telegram bot token and chat ID must be configured in Settings before publishing.',
      );
    }

    const token = decryptToken(user.telegramBotToken, this.getTokenEncryptionKey());
    const messages = this.buildTelegramMessages(sprint, docs, repo);
    let lastMessageId: number | undefined;

    for (const html of messages) {
      const response = await fetch(
        `https://api.telegram.org/bot${token}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: user.telegramChatId,
            text: html,
            parse_mode: 'HTML',
            disable_web_page_preview: true,
          }),
        },
      );

      if (!response.ok) {
        const body = await response.text();
        throw new BadRequestException(
          `Telegram API error: ${response.status} — ${body.slice(0, 300)}`,
        );
      }

      const result = (await response.json()) as { result?: { message_id?: number } };
      lastMessageId = result.result?.message_id;
    }

    return {
      target: 'telegram' as const,
      status: 'published' as const,
      url: lastMessageId
        ? `https://t.me/c/${user.telegramChatId.replace(/^-100/, '')}/${lastMessageId}`
        : '',
      documentCount: docs.length,
      messageCount: messages.length,
      publishedAt: new Date().toISOString(),
    };
  }

  /**
   * Build Telegram-native HTML messages — one per document section,
   * preceded by a header message with sprint overview.
   */
  private buildTelegramMessages(
    sprint: Sprint,
    docs: AiDocument[],
    repo: Repo | null,
  ): string[] {
    const messages: string[] = [];
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const fmtDate = (d: Date) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    const total = sprint.totalItems || 0;
    const done = sprint.completedItems || 0;
    const carry = sprint.carryOverItems || 0;
    const open = Math.max(0, total - done - carry);
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const bar = this.progressBar(pct);

    // ── Header message ──
    const repoLine = repo?.fullName
      ? `\n<b>Repo:</b>  <a href="${esc(repo.url)}">${esc(repo.fullName)}</a>`
      : '';

    const header = [
      `<b>\u{1F680} SprintForge Report</b>`,
      ``,
      `<b>${esc(sprint.name)}</b>${repoLine}`,
      `<b>Period:</b>  ${fmtDate(sprint.startDate)}  \u{2192}  ${fmtDate(sprint.endDate)}`,
      ``,
      `${bar}  <b>${pct}%</b> complete`,
      ``,
      `\u{2705} Done: <b>${done}</b>    \u{1F7E1} Open: <b>${open}</b>    \u{1F504} Carry: <b>${carry}</b>    \u{1F4CB} Total: <b>${total}</b>`,
      ``,
      `\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}`,
    ].join('\n');

    messages.push(header);

    // ── One message per document type ──
    const docMeta: Record<string, { icon: string; title: string }> = {
      sprint_summary: { icon: '\u{1F4CA}', title: 'Sprint Summary' },
      release_notes: { icon: '\u{1F4E6}', title: 'Release Notes' },
      tech_notes: { icon: '\u{1F6E0}\u{FE0F}', title: 'Technical Notes' },
      merge_activity: { icon: '\u{1F500}', title: 'Merge Activity Report' },
    };
    const docOrder = ['sprint_summary', 'release_notes', 'tech_notes', 'merge_activity'];
    const orderedDocs = [...docs].sort(
      (a, b) => docOrder.indexOf(a.type) - docOrder.indexOf(b.type),
    );

    for (const doc of orderedDocs) {
      const meta = docMeta[doc.type] || { icon: '\u{1F4C4}', title: doc.type };
      const createdAtValue = (doc as unknown as { createdAt?: Date }).createdAt;
      const genDate = createdAtValue
        ? new Date(createdAtValue).toLocaleString('en-US', {
            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
          })
        : '';

      const content = this.contentToTelegramHtml(doc.content);
      const modelTag = doc.aiModel ? `  \u{00B7}  <i>${esc(doc.aiModel)}</i>` : '';

      const sectionHeader = `${meta.icon} <b>${meta.title}</b>\n<i>${genDate}${modelTag}</i>\n`;
      const sectionFooter = `\n\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}\u{2500}`;
      const fullSection = sectionHeader + '\n' + content + sectionFooter;

      // Split long sections into 4096-char chunks
      const chunks = this.splitTelegramMessage(fullSection, 4096);
      messages.push(...chunks);
    }

    // ── Footer ──
    const now = new Date().toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
    messages.push(
      `<i>\u{1F916} Generated by SprintForge AI  \u{00B7}  ${now}</i>`,
    );

    return messages;
  }

  /** Build a text progress bar: [=========---------] */
  private progressBar(pct: number): string {
    const filled = Math.round(pct / 5);
    const empty = 20 - filled;
    return `[${'='.repeat(filled)}${'-'.repeat(empty)}]`;
  }

  /**
   * Convert AI-generated document content (Markdown) to Telegram-safe HTML.
   * Focuses on clean readability rather than perfect fidelity.
   */
  private contentToTelegramHtml(md: string): string {
    let text = md.trim();

    // Escape HTML entities first
    text = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Code blocks: ```lang\n...\n``` → <pre>...</pre>
    text = text.replace(/```[\w]*\n([\s\S]*?)```/g, (_m, code: string) => {
      return `<pre>${code.trim()}</pre>`;
    });

    // Inline code: `code` → <code>code</code>
    text = text.replace(/`([^`\n]+)`/g, '<code>$1</code>');

    // Headers → bold with line above
    text = text.replace(/^#{1,3}\s+(.+)$/gm, '\n<b>$1</b>');
    text = text.replace(/^#{4,6}\s+(.+)$/gm, '\n<b>$1</b>');

    // Bold: **text** or __text__
    text = text.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    text = text.replace(/__(.+?)__/g, '<b>$1</b>');

    // Italic: *text* or _text_
    text = text.replace(/(?<!\w)\*([^*\n]+?)\*(?!\w)/g, '<i>$1</i>');
    text = text.replace(/(?<!\w)_([^_\n]+?)_(?!\w)/g, '<i>$1</i>');

    // Strikethrough: ~~text~~
    text = text.replace(/~~(.+?)~~/g, '<s>$1</s>');

    // Links: [text](url)
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

    // Tables: strip pipe formatting, keep content readable
    text = text.replace(/^\|[-:\s|]+\|$/gm, ''); // remove separator rows
    text = text.replace(/^\|(.+)\|$/gm, (_m, row: string) => {
      return row
        .split('|')
        .map((cell) => cell.trim())
        .filter(Boolean)
        .join('  \u{00B7}  ');
    });

    // Bullet lists: - item or * item → indented bullet
    text = text.replace(/^(\s*)[-*]\s+/gm, (_m, indent: string) => {
      const depth = Math.floor(indent.length / 2);
      return depth > 0 ? '    \u{25E6} ' : '\u{2022} ';
    });

    // Numbered lists: 1. item → keep but clean up
    text = text.replace(/^(\s*)\d+\.\s+/gm, (_m, indent: string) => {
      const depth = Math.floor(indent.length / 2);
      return depth > 0 ? '    \u{25E6} ' : '\u{2023} ';
    });

    // Blockquotes: > text → "| text" style
    text = text.replace(/^>\s?(.*)$/gm, '\u{2502} <i>$1</i>');

    // Horizontal rules → thin separator
    text = text.replace(/^[-*_]{3,}$/gm, '\u{2508}\u{2508}\u{2508}\u{2508}\u{2508}\u{2508}\u{2508}\u{2508}\u{2508}\u{2508}\u{2508}\u{2508}\u{2508}\u{2508}\u{2508}');

    // Clean up excessive blank lines
    text = text.replace(/\n{3,}/g, '\n\n');

    return text.trim();
  }

  /**
   * Split a message into chunks that fit Telegram's character limit,
   * breaking at newlines to keep formatting intact.
   */
  private splitTelegramMessage(text: string, maxLength: number): string[] {
    if (text.length <= maxLength) return [text];

    const chunks: string[] = [];
    let remaining = text;

    while (remaining.length > 0) {
      if (remaining.length <= maxLength) {
        chunks.push(remaining);
        break;
      }

      // Find a good break point (double newline, then single newline)
      let breakAt = remaining.lastIndexOf('\n\n', maxLength);
      if (breakAt < maxLength * 0.3) {
        breakAt = remaining.lastIndexOf('\n', maxLength);
      }
      if (breakAt < maxLength * 0.3) {
        breakAt = maxLength;
      }

      chunks.push(remaining.slice(0, breakAt).trim());
      remaining = remaining.slice(breakAt).trim();
    }

    return chunks;
  }

  private async githubRequest<T>(
    path: string,
    token: string,
    method: 'GET' | 'POST' | 'PUT',
    body?: Record<string, unknown>,
    allow404 = false,
  ) {
    const response = await fetch(`https://api.github.com${path}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (allow404 && response.status === 404) {
      return null as T;
    }

    if (!response.ok) {
      const errorBody = this.trimApiErrorBody(await response.text());
      throw new BadRequestException(
        `GitHub publish API error: ${response.status}${errorBody ? ` - ${errorBody}` : ''}`,
      );
    }

    if (response.status === 204) {
      return null as T;
    }

    return (await response.json()) as T;
  }

  private trimApiErrorBody(body: string) {
    const compact = body.replace(/\s+/g, ' ').trim();
    if (compact.length <= 280) {
      return compact;
    }
    return `${compact.slice(0, 277)}...`;
  }

  private getTokenEncryptionKey() {
    return this.configService.get<string>('TOKEN_ENCRYPTION_KEY', '');
  }
}
