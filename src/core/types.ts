export type ChangeType = 'feature' | 'fix' | 'breaking' | 'docs' | 'test' | 'chore';

export interface Commit {
  hash: string;
  shortHash: string;
  author: string;
  date: string; // ISO 8601
  subject: string;
  body: string;
  files: string[];
  tags: string[];
  labels: string[];
}

export interface PullRequest {
  id: string;
  number: number;
  title: string;
  state: 'open' | 'merged' | 'closed';
  author: string;
  labels: string[];
  url?: string;
  mergedAt?: string;
  commits: string[]; // commit hashes
}

export interface Issue {
  id: string;
  number: number;
  title: string;
  state: 'open' | 'closed';
  labels: string[];
  url?: string;
  linkedCommits: string[];
}

export interface RiskFactor {
  kind: 'file-breadth' | 'breaking-label' | 'test-signal' | 'churn' | 'migration' | 'config';
  score: number; // 0-100 contribution
  detail: string;
}

export interface Risk {
  level: 'low' | 'medium' | 'high' | 'critical';
  score: number; // 0-100
  factors: RiskFactor[];
}

export interface RollbackStep {
  order: number;
  action: string;
  detail: string;
}

export interface Rollback {
  targetTag?: string;
  steps: RollbackStep[];
  notes: string[];
}

export interface ShipSheet {
  version: string;
  generatedAt: string;
  repoPath: string;
  repoName: string;
  range: { from?: string; to?: string };
  summary: {
    whyShip: string;
    userImpact: string;
    breakingChanges: string[];
  };
  changes: { type: ChangeType; items: string[] }[];
  risks: Risk;
  rollback: Rollback;
  commits: Commit[];
  pullRequests: PullRequest[];
  issues: Issue[];
}

export interface ShipSheetOptions {
  from?: string;
  to?: string;
  repoPath?: string;
  version?: string;
  repoName?: string;
}
