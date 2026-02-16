import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface GithubRepoApiModel {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  private: boolean;
  stargazers_count: number;
  updated_at: string;
  owner: {
    login: string;
  };
}

interface GithubOrgApiModel {
  id: number;
  login: string;
  description: string | null;
  avatar_url: string;
}

interface GithubUserApiModel {
  id: number;
  login: string;
  avatar_url: string;
}

interface GithubViewerResult {
  viewer: GithubUserApiModel;
  scopes: string[];
  permissionHints: string[];
}

interface GithubSearchRepoApiModel {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  private: boolean;
  stargazers_count: number;
  updated_at: string;
  owner: {
    login: string;
  };
}

interface GithubSearchResponse<T> {
  total_count: number;
  incomplete_results: boolean;
  items: T[];
}

@Injectable()
export class GithubService {
  private readonly token: string;
  private readonly maxAttempts = 4;
  private readonly baseBackoffMs = 500;
  private readonly maxBackoffMs = 5000;

  constructor(private config: ConfigService) {
    this.token = this.config.get<string>('GITHUB_TOKEN', '');
  }

  private buildHeaders(tokenOverride?: string) {
    const token = tokenOverride ?? this.token;
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return headers;
  }

  private async sleep(ms: number) {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  private parseLinkHeader(linkHeader: string | null) {
    const relMap: Record<string, string> = {};
    if (!linkHeader) {
      return relMap;
    }

    const parts = linkHeader.split(',');
    for (const part of parts) {
      const section = part.trim();
      const match = section.match(/^<([^>]+)>;\s*rel="([^"]+)"$/);
      if (!match) {
        continue;
      }
      relMap[match[2]] = match[1];
    }
    return relMap;
  }

  private getRateLimitDelayMs(headers: Headers) {
    const retryAfterRaw = headers.get('retry-after');
    if (retryAfterRaw) {
      const seconds = Number(retryAfterRaw);
      if (Number.isFinite(seconds) && seconds >= 0) {
        return Math.min(seconds * 1000, this.maxBackoffMs);
      }
    }

    const remainingRaw = headers.get('x-ratelimit-remaining');
    const resetRaw = headers.get('x-ratelimit-reset');
    const remaining = Number(remainingRaw);
    const resetEpochSeconds = Number(resetRaw);

    if (remaining === 0 && Number.isFinite(resetEpochSeconds) && resetEpochSeconds > 0) {
      const resetInMs = resetEpochSeconds * 1000 - Date.now() + 300;
      return Math.min(Math.max(resetInMs, this.baseBackoffMs), this.maxBackoffMs);
    }

    return null;
  }

  private isRetryable(status: number, headers: Headers) {
    if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
      return true;
    }

    if (status === 403) {
      const remainingRaw = headers.get('x-ratelimit-remaining');
      return Number(remainingRaw) === 0;
    }

    return false;
  }

  private getBackoffDelayMs(headers: Headers, attempt: number) {
    const fromHeaders = this.getRateLimitDelayMs(headers);
    if (fromHeaders !== null) {
      return fromHeaders;
    }

    const exponential = this.baseBackoffMs * 2 ** Math.max(attempt - 1, 0);
    return Math.min(exponential, this.maxBackoffMs);
  }

  private trimErrorBody(body: string) {
    const compact = body.replace(/\s+/g, ' ').trim();
    if (compact.length <= 280) {
      return compact;
    }
    return `${compact.slice(0, 277)}...`;
  }

  private async getJson<T>(url: string, tokenOverride?: string) {
    let lastMessage = 'GitHub API request failed';

    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      const res = await fetch(url, { headers: this.buildHeaders(tokenOverride) });
      if (res.ok) {
        const data = (await res.json()) as T;
        return { data, headers: res.headers };
      }

      const errorBody = this.trimErrorBody(await res.text());
      const requestId = res.headers.get('x-github-request-id');
      lastMessage = `GitHub API error: ${res.status}${errorBody ? ` - ${errorBody}` : ''}${requestId ? ` (request id: ${requestId})` : ''}`;

      if (attempt < this.maxAttempts && this.isRetryable(res.status, res.headers)) {
        const delayMs = this.getBackoffDelayMs(res.headers, attempt);
        await this.sleep(delayMs);
        continue;
      }

      throw new Error(lastMessage);
    }

    throw new Error(lastMessage);
  }

  private async listAllPages<T>(url: string, tokenOverride?: string, maxPages = 30) {
    let nextUrl: string | undefined = url;
    let pageCount = 0;
    const items: T[] = [];
    let lastHeaders = new Headers();

    while (nextUrl && pageCount < maxPages) {
      const result = await this.getJson<T[]>(nextUrl, tokenOverride);
      items.push(...result.data);
      lastHeaders = result.headers;
      pageCount += 1;

      const links = this.parseLinkHeader(result.headers.get('link'));
      nextUrl = links.next;
    }

    return { items, headers: lastHeaders };
  }

  private estimateTotalFromHeaders(headers: Headers, page: number, perPage: number, itemCount: number) {
    const links = this.parseLinkHeader(headers.get('link'));
    const lastHref = links.last;

    if (!lastHref) {
      return page === 1 ? itemCount : (page - 1) * perPage + itemCount;
    }

    try {
      const lastUrl = new URL(lastHref);
      const lastPage = Number(lastUrl.searchParams.get('page') ?? `${page}`);
      if (!Number.isFinite(lastPage) || lastPage < 1) {
        return itemCount;
      }

      if (lastPage === page) {
        return (page - 1) * perPage + itemCount;
      }

      return lastPage * perPage;
    } catch {
      return itemCount;
    }
  }

  async fetchViewer(tokenOverride?: string): Promise<GithubViewerResult> {
    const { data, headers } = await this.getJson<GithubUserApiModel>(
      'https://api.github.com/user',
      tokenOverride,
    );

    const rawScopes = headers.get('x-oauth-scopes') ?? '';
    const scopes = rawScopes
      .split(',')
      .map((scope) => scope.trim())
      .filter(Boolean);

    const rawPermissionHints = headers.get('x-accepted-github-permissions') ?? '';
    const permissionHints = rawPermissionHints
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);

    return { viewer: data, scopes, permissionHints };
  }

  async listOrganizations(tokenOverride: string) {
    const [{ viewer }, organizationsResult] = await Promise.all([
      this.fetchViewer(tokenOverride),
      this.listAllPages<GithubOrgApiModel>(
        'https://api.github.com/user/orgs?per_page=100',
        tokenOverride,
      ),
    ]);

    return [
      {
        id: `personal:${viewer.login}`,
        login: 'personal',
        name: `${viewer.login} (Personal)`,
        type: 'personal' as const,
        avatarUrl: viewer.avatar_url,
      },
      ...organizationsResult.items.map((org) => ({
        id: String(org.id),
        login: org.login,
        name: org.login,
        type: 'organization' as const,
        avatarUrl: org.avatar_url,
      })),
    ];
  }

  async listRepositories(
    tokenOverride: string,
    options: { org?: string; page?: number; perPage?: number; search?: string },
  ) {
    const page = Math.max(options.page ?? 1, 1);
    const perPage = Math.min(Math.max(options.perPage ?? 25, 1), 100);
    const search = options.search?.trim().toLowerCase() ?? '';

    if (search) {
      const scopeQuery =
        options.org && options.org !== 'personal'
          ? `org:${options.org}`
          : `user:${(await this.fetchViewer(tokenOverride)).viewer.login}`;

      const query = `${search} ${scopeQuery} in:name,full_name`;
      const searchUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=updated&order=desc&page=${page}&per_page=${perPage}`;
      const searchResult = await this.getJson<GithubSearchResponse<GithubSearchRepoApiModel>>(
        searchUrl,
        tokenOverride,
      );

      return {
        items: searchResult.data.items.map((repo) => ({
          externalId: String(repo.id),
          name: repo.name,
          fullName: repo.full_name,
          owner: repo.owner.login,
          description: repo.description ?? '',
          visibility: repo.private ? 'private' : 'public',
          stars: repo.stargazers_count,
          updatedAt: repo.updated_at,
        })),
        total: Number(searchResult.data.total_count ?? 0),
        page,
        limit: perPage,
      };
    }

    const url =
      options.org && options.org !== 'personal'
        ? `https://api.github.com/orgs/${encodeURIComponent(options.org)}/repos?sort=updated&direction=desc&type=all&page=${page}&per_page=${perPage}`
        : `https://api.github.com/user/repos?sort=updated&direction=desc&type=owner&page=${page}&per_page=${perPage}`;

    const result = await this.getJson<GithubRepoApiModel[]>(url, tokenOverride);
    const items = result.data.map((repo) => ({
      externalId: String(repo.id),
      name: repo.name,
      fullName: repo.full_name,
      owner: repo.owner.login,
      description: repo.description ?? '',
      visibility: repo.private ? 'private' : 'public',
      stars: repo.stargazers_count,
      updatedAt: repo.updated_at,
    }));

    return {
      items,
      total: this.estimateTotalFromHeaders(result.headers, page, perPage, items.length),
      page,
      limit: perPage,
    };
  }

  async fetchRepoLabels(owner: string, repo: string, tokenOverride?: string) {
    const url = `https://api.github.com/repos/${owner}/${repo}/labels?per_page=100`;
    const { data } = await this.getJson<Array<{ name: string }>>(url, tokenOverride);
    return data.map((entry) => entry.name);
  }

  async fetchIssues(
    owner: string,
    repo: string,
    state: 'open' | 'closed' | 'all' = 'all',
    tokenOverride?: string,
  ) {
    const url = `https://api.github.com/repos/${owner}/${repo}/issues?state=${state}&per_page=100&sort=updated&direction=desc`;
    const { items } = await this.listAllPages<any>(url, tokenOverride, 10);
    return items;
  }

  async fetchPullRequests(
    owner: string,
    repo: string,
    state: 'open' | 'closed' | 'all' = 'all',
    tokenOverride?: string,
  ) {
    const url = `https://api.github.com/repos/${owner}/${repo}/pulls?state=${state}&per_page=100&sort=updated&direction=desc`;
    const { items } = await this.listAllPages<any>(url, tokenOverride, 10);
    return items;
  }

  async fetchMilestones(
    owner: string,
    repo: string,
    state: 'open' | 'closed' | 'all' = 'all',
    tokenOverride?: string,
  ) {
    const url = `https://api.github.com/repos/${owner}/${repo}/milestones?state=${state}&per_page=100&sort=due_on&direction=desc`;
    const { items } = await this.listAllPages<any>(url, tokenOverride, 5);
    return items;
  }

  async fetchRepoInfo(owner: string, repo: string, tokenOverride?: string) {
    const url = `https://api.github.com/repos/${owner}/${repo}`;
    const { data } = await this.getJson<any>(url, tokenOverride);
    return data;
  }

  async fetchPullRequestDetail(
    owner: string,
    repo: string,
    prNumber: number,
    tokenOverride?: string,
  ) {
    const url = `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`;
    const { data } = await this.getJson<any>(url, tokenOverride);
    return data;
  }

  async fetchCommitsForPR(
    owner: string,
    repo: string,
    prNumber: number,
    tokenOverride?: string,
  ) {
    const url = `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}/commits`;
    const { data } = await this.getJson<any[]>(url, tokenOverride);
    return data;
  }
}
