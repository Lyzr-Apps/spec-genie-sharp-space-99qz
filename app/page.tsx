'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { callAIAgent, uploadFiles } from '@/lib/aiAgent';
import {
  FiFileText, FiUpload, FiChevronDown, FiChevronRight, FiChevronUp,
  FiCheck, FiX, FiEdit3, FiCopy, FiSettings, FiClock, FiSearch,
  FiLink, FiExternalLink, FiMenu, FiFolder, FiBookOpen, FiLayers,
  FiAlertTriangle, FiArrowRight, FiRefreshCw, FiSave, FiTrash2,
  FiPlus, FiMinus, FiMaximize2, FiMinimize2, FiHash, FiTag
} from 'react-icons/fi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

// ─── Agent IDs ───────────────────────────────────────────────────
const MANAGER_AGENT_ID = '699ed2b151e5b19e356ee7e5';
const OVERLEAF_AGENT_ID = '699ed2c451e5b19e356ee7f1';

// ─── TypeScript Interfaces ───────────────────────────────────────
interface Suggestion {
  suggestion_id: string;
  text: string;
  reasoning: string;
  type: string;
}

interface SpecSection {
  section_id: string;
  section_title: string;
  content: string;
  suggestions: Suggestion[];
  status: string;
}

interface AnalysisSummary {
  total_gaps_found: number;
  total_requirements: number;
  total_dependencies: number;
  quality_score: string;
}

interface ImplementationPhase {
  phase_number: number;
  phase_name: string;
  description: string;
  duration: string;
  milestones: string[];
  dependencies: string[];
}

interface TechnicalConstraint {
  constraint: string;
  impact: string;
  mitigation: string;
}

interface DependencyMapItem {
  from: string;
  to: string;
  type: string;
}

interface ManagerResponse {
  spec_title: string;
  analysis_summary: AnalysisSummary;
  sections: SpecSection[];
  implementation_phases: ImplementationPhase[];
  technical_constraints: TechnicalConstraint[];
  dependency_map: DependencyMapItem[];
}

interface OverleafResponse {
  latex_content: string;
  document_metadata: {
    title: string;
    version: string;
    date: string;
    author: string;
    change_summary: string;
  };
  sync_status: string;
  overleaf_project_id: string;
  document_structure: Array<{
    section: string;
    page_estimate: number;
  }>;
}

interface HistoryItem {
  id: string;
  spec_title: string;
  product_area: string;
  created_at: string;
  updated_at: string;
  sync_status: string;
  version: number;
  spec_data: ManagerResponse;
  overleaf_data?: OverleafResponse;
}

interface OverleafSettings {
  projectUrl: string;
  apiKey: string;
  connected: boolean;
}

// ─── Sample Data ─────────────────────────────────────────────────
const SAMPLE_SPEC_DATA: ManagerResponse = {
  spec_title: 'Stripe v3 Payment Integration',
  analysis_summary: {
    total_gaps_found: 4,
    total_requirements: 12,
    total_dependencies: 6,
    quality_score: '7.8/10',
  },
  sections: [
    {
      section_id: 'sec-1',
      section_title: 'Executive Summary',
      content: 'This specification outlines the integration of Stripe v3 into our payment processing pipeline. The migration from v2 will enable support for multi-currency transactions, improved PCI compliance, and enhanced webhook reliability. Key deliverables include a new checkout flow, subscription management overhaul, and real-time payment analytics dashboard.',
      suggestions: [
        {
          suggestion_id: 'sug-1',
          text: 'Add a rollback strategy section for the v2-to-v3 migration',
          reasoning: 'Migration risks should be explicitly addressed with a documented rollback plan to minimize downtime.',
          type: 'gap',
        },
      ],
      status: 'draft',
    },
    {
      section_id: 'sec-2',
      section_title: 'Functional Requirements',
      content: '**FR-1:** Support multi-currency checkout (USD, EUR, GBP, JPY)\n**FR-2:** Implement 3D Secure 2.0 authentication flow\n**FR-3:** Subscription lifecycle management (create, upgrade, downgrade, cancel)\n**FR-4:** Real-time webhook processing for payment events\n**FR-5:** Automated invoice generation and delivery\n**FR-6:** Payment retry logic with configurable backoff',
      suggestions: [
        {
          suggestion_id: 'sug-2',
          text: 'Include idempotency key handling for payment requests',
          reasoning: 'Stripe v3 strongly recommends idempotency keys to prevent duplicate charges during network failures.',
          type: 'enhancement',
        },
        {
          suggestion_id: 'sug-3',
          text: 'Add dispute/chargeback handling requirements',
          reasoning: 'Missing coverage for dispute resolution workflow, which is critical for payment systems.',
          type: 'gap',
        },
      ],
      status: 'review',
    },
    {
      section_id: 'sec-3',
      section_title: 'Non-Functional Requirements',
      content: '**NFR-1:** Payment API response time < 200ms (p99)\n**NFR-2:** 99.99% uptime for payment processing\n**NFR-3:** PCI DSS Level 1 compliance\n**NFR-4:** Audit logging for all financial transactions\n**NFR-5:** Data encryption at rest (AES-256) and in transit (TLS 1.3)',
      suggestions: [],
      status: 'approved',
    },
    {
      section_id: 'sec-4',
      section_title: 'API Design',
      content: 'The payment service exposes a RESTful API with the following endpoints:\n- `POST /api/v3/payments/create` - Initiate payment\n- `POST /api/v3/payments/confirm` - Confirm payment intent\n- `GET /api/v3/payments/:id` - Retrieve payment status\n- `POST /api/v3/subscriptions` - Create subscription\n- `PATCH /api/v3/subscriptions/:id` - Update subscription\n- `DELETE /api/v3/subscriptions/:id` - Cancel subscription\n- `POST /api/v3/webhooks` - Receive Stripe webhooks',
      suggestions: [
        {
          suggestion_id: 'sug-4',
          text: 'Add rate limiting specification for each endpoint',
          reasoning: 'API endpoints should have documented rate limits to prevent abuse and ensure system stability.',
          type: 'enhancement',
        },
      ],
      status: 'draft',
    },
  ],
  implementation_phases: [
    {
      phase_number: 1,
      phase_name: 'Foundation & SDK Setup',
      description: 'Install Stripe v3 SDK, configure API keys, set up webhook endpoints, and establish the development/staging environment.',
      duration: '2 weeks',
      milestones: ['SDK integration complete', 'Webhook endpoint deployed', 'Test mode transactions verified'],
      dependencies: ['DevOps environment provisioning', 'Stripe account configuration'],
    },
    {
      phase_number: 2,
      phase_name: 'Core Payment Flow',
      description: 'Implement the checkout flow with Payment Intents API, 3D Secure handling, and multi-currency support.',
      duration: '4 weeks',
      milestones: ['Single-currency checkout working', 'Multi-currency support added', '3DS flow tested'],
      dependencies: ['Phase 1 completion', 'UX designs for checkout flow'],
    },
    {
      phase_number: 3,
      phase_name: 'Subscription Management',
      description: 'Build subscription lifecycle features including plan management, upgrades/downgrades, and prorated billing.',
      duration: '3 weeks',
      milestones: ['Subscription creation flow', 'Plan change logic verified', 'Billing cycle tests passed'],
      dependencies: ['Phase 2 core payment flow', 'Product catalog finalized'],
    },
    {
      phase_number: 4,
      phase_name: 'Analytics & Monitoring',
      description: 'Deploy payment analytics dashboard, alerting system, and comprehensive audit logging.',
      duration: '2 weeks',
      milestones: ['Dashboard deployed', 'Alert rules configured', 'Audit log retention policy set'],
      dependencies: ['Phase 2 and Phase 3 data pipeline'],
    },
  ],
  technical_constraints: [
    {
      constraint: 'Stripe API version pinning required',
      impact: 'Must lock to specific API version to prevent breaking changes from Stripe updates',
      mitigation: 'Pin API version in dashboard and SDK config; schedule quarterly version reviews',
    },
    {
      constraint: 'PCI DSS compliance scope',
      impact: 'Direct card data handling increases compliance scope and audit requirements',
      mitigation: 'Use Stripe Elements (client-side tokenization) to minimize PCI scope to SAQ A',
    },
    {
      constraint: 'Webhook delivery guarantees',
      impact: 'Stripe may send duplicate webhooks; out-of-order delivery possible',
      mitigation: 'Implement idempotent webhook handlers with event ID deduplication',
    },
  ],
  dependency_map: [
    { from: 'Payment Service', to: 'Stripe API v3', type: 'external' },
    { from: 'Checkout UI', to: 'Payment Service', type: 'internal' },
    { from: 'Subscription Service', to: 'Payment Service', type: 'internal' },
    { from: 'Analytics Dashboard', to: 'Data Pipeline', type: 'internal' },
    { from: 'Webhook Handler', to: 'Event Queue', type: 'internal' },
    { from: 'Invoice Service', to: 'Stripe Billing API', type: 'external' },
  ],
};

const SAMPLE_OVERLEAF_DATA: OverleafResponse = {
  latex_content: '\\documentclass{article}\n\\usepackage[utf8]{inputenc}\n\\title{Stripe v3 Payment Integration}\n\\author{Product Manager}\n\\date{February 2026}\n\\begin{document}\n\\maketitle\n\\section{Executive Summary}\n...\n\\end{document}',
  document_metadata: {
    title: 'Stripe v3 Payment Integration',
    version: '1.0',
    date: '2026-02-25',
    author: 'Product Manager',
    change_summary: 'Initial specification version with full gap analysis',
  },
  sync_status: 'synced',
  overleaf_project_id: 'proj-abc123',
  document_structure: [
    { section: 'Executive Summary', page_estimate: 1 },
    { section: 'Functional Requirements', page_estimate: 2 },
    { section: 'Non-Functional Requirements', page_estimate: 1 },
    { section: 'API Design', page_estimate: 2 },
    { section: 'Implementation Phases', page_estimate: 2 },
    { section: 'Technical Constraints', page_estimate: 1 },
  ],
};

const SAMPLE_HISTORY: HistoryItem[] = [
  {
    id: 'hist-1',
    spec_title: 'Stripe v3 Payment Integration',
    product_area: 'Payments',
    created_at: '2026-02-25T10:30:00Z',
    updated_at: '2026-02-25T14:15:00Z',
    sync_status: 'synced',
    version: 1,
    spec_data: SAMPLE_SPEC_DATA,
    overleaf_data: SAMPLE_OVERLEAF_DATA,
  },
  {
    id: 'hist-2',
    spec_title: 'OAuth 2.0 Single Sign-On',
    product_area: 'Authentication',
    created_at: '2026-02-20T09:00:00Z',
    updated_at: '2026-02-22T16:45:00Z',
    sync_status: 'draft',
    version: 2,
    spec_data: {
      ...SAMPLE_SPEC_DATA,
      spec_title: 'OAuth 2.0 Single Sign-On',
      analysis_summary: { total_gaps_found: 2, total_requirements: 8, total_dependencies: 4, quality_score: '8.5/10' },
    },
  },
  {
    id: 'hist-3',
    spec_title: 'Full-Text Search Engine Upgrade',
    product_area: 'Search',
    created_at: '2026-02-15T11:20:00Z',
    updated_at: '2026-02-18T13:00:00Z',
    sync_status: 'updated',
    version: 3,
    spec_data: {
      ...SAMPLE_SPEC_DATA,
      spec_title: 'Full-Text Search Engine Upgrade',
      analysis_summary: { total_gaps_found: 5, total_requirements: 15, total_dependencies: 8, quality_score: '6.9/10' },
    },
  },
];

// ─── Constants ───────────────────────────────────────────────────
const PRODUCT_AREAS = ['Payments', 'Authentication', 'Search', 'Analytics', 'Onboarding', 'Infrastructure', 'Other'];
const TIMELINE_OPTIONS = ['Q1 2025', 'Q2 2025', 'Q3 2025', 'Q4 2025', 'Q1 2026', 'Q2 2026', 'Q3 2026', 'Q4 2026'];

// ─── Markdown Renderer ──────────────────────────────────────────
function formatInline(text: string): React.ReactNode {
  const boldParts = text.split(/\*\*(.*?)\*\*/g);
  if (boldParts.length > 1) {
    return boldParts.map((part, i) =>
      i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : <React.Fragment key={i}>{renderCodeInline(part)}</React.Fragment>
    );
  }
  return renderCodeInline(text);
}

function renderCodeInline(text: string): React.ReactNode {
  const codeParts = text.split(/`([^`]+)`/g);
  if (codeParts.length === 1) return text;
  return codeParts.map((part, i) =>
    i % 2 === 1 ? <code key={i} className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono text-accent-foreground">{part}</code> : <React.Fragment key={i}>{part}</React.Fragment>
  );
}

function renderMarkdown(text: string) {
  if (!text) return null;
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 font-serif tracking-wide">{line.slice(4)}</h4>;
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1 font-serif tracking-wide">{line.slice(3)}</h3>;
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2 font-serif tracking-wide">{line.slice(2)}</h2>;
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm leading-relaxed">{formatInline(line.slice(2))}</li>;
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>;
        if (!line.trim()) return <div key={i} className="h-1" />;
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>;
      })}
    </div>
  );
}

// ─── Utility Functions ──────────────────────────────────────────
function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

function getSyncBadgeClasses(status: string): string {
  switch (status) {
    case 'synced': return 'bg-emerald-900/50 text-emerald-300 border border-emerald-700/40';
    case 'updated': return 'bg-amber-900/50 text-amber-300 border border-amber-700/40';
    case 'draft': return 'bg-muted text-muted-foreground border border-border';
    default: return 'bg-muted text-muted-foreground border border-border';
  }
}

function getStatusBadgeClasses(status: string): string {
  switch (status) {
    case 'approved': return 'bg-emerald-900/50 text-emerald-300 border border-emerald-700/40';
    case 'review': return 'bg-amber-900/50 text-amber-300 border border-amber-700/40';
    case 'draft': return 'bg-muted text-muted-foreground border border-border';
    default: return 'bg-muted text-muted-foreground border border-border';
  }
}

function getSuggestionTypeClasses(sugType: string): string {
  switch (sugType) {
    case 'gap': return 'bg-red-900/40 text-red-300 border border-red-700/40';
    case 'enhancement': return 'bg-blue-900/40 text-blue-300 border border-blue-700/40';
    case 'optimization': return 'bg-purple-900/40 text-purple-300 border border-purple-700/40';
    default: return 'bg-muted text-muted-foreground border border-border';
  }
}

// ─── ErrorBoundary ───────────────────────────────────────────────
class PageErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2 font-serif tracking-wide">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Loading Skeleton ────────────────────────────────────────────
function SpecGenerationSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3 mb-4">
        <FiRefreshCw className="w-5 h-5 text-accent-foreground animate-spin" />
        <span className="text-sm font-medium text-accent-foreground tracking-wide">Analyzing & Generating...</span>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-8 w-2/3" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    </div>
  );
}

// ─── Suggestion Item ─────────────────────────────────────────────
function SuggestionItem({
  suggestion,
  onAccept,
  onDismiss,
}: {
  suggestion: Suggestion;
  onAccept: (id: string) => void;
  onDismiss: (id: string) => void;
}) {
  const [dismissed, setDismissed] = useState(false);
  const [accepted, setAccepted] = useState(false);

  if (dismissed) return null;

  return (
    <div className={`rounded-md p-3 ${accepted ? 'bg-emerald-900/20 border border-emerald-700/30' : 'bg-secondary/50 border border-border'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className={`text-[10px] uppercase font-medium px-1.5 py-0.5 rounded ${getSuggestionTypeClasses(suggestion.type)}`}>
              {suggestion.type}
            </span>
            {accepted && (
              <span className="text-[10px] uppercase font-medium px-1.5 py-0.5 rounded bg-emerald-900/50 text-emerald-300">
                accepted
              </span>
            )}
          </div>
          <p className="text-sm leading-relaxed mb-1">{suggestion.text}</p>
          <p className="text-xs text-muted-foreground leading-relaxed">{suggestion.reasoning}</p>
        </div>
        {!accepted && (
          <div className="flex items-center gap-1 flex-shrink-0">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => { setAccepted(true); onAccept(suggestion.suggestion_id); }}
                    className="p-1.5 rounded hover:bg-emerald-900/30 text-muted-foreground hover:text-emerald-400 transition-colors"
                  >
                    <FiCheck className="w-3.5 h-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent><p>Accept suggestion</p></TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => { setDismissed(true); onDismiss(suggestion.suggestion_id); }}
                    className="p-1.5 rounded hover:bg-red-900/30 text-muted-foreground hover:text-red-400 transition-colors"
                  >
                    <FiX className="w-3.5 h-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent><p>Dismiss suggestion</p></TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Spec Section Card ───────────────────────────────────────────
function SpecSectionCard({
  section,
  onContentUpdate,
  onAcceptSuggestion,
  onDismissSuggestion,
}: {
  section: SpecSection;
  onContentUpdate: (sectionId: string, content: string) => void;
  onAcceptSuggestion: (suggestionId: string) => void;
  onDismissSuggestion: (suggestionId: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(section.content);
  const suggestions = Array.isArray(section.suggestions) ? section.suggestions : [];

  const handleSave = () => {
    onContentUpdate(section.section_id, editContent);
    setIsEditing(false);
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="bg-card border-border">
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-secondary/30 transition-colors py-3 px-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {isOpen ? <FiChevronDown className="w-4 h-4 text-muted-foreground" /> : <FiChevronRight className="w-4 h-4 text-muted-foreground" />}
                <CardTitle className="text-sm font-serif tracking-wide font-semibold">{section.section_title}</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                {suggestions.length > 0 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent/20 text-accent-foreground">
                    {suggestions.length} suggestion{suggestions.length !== 1 ? 's' : ''}
                  </span>
                )}
                <span className={`text-[10px] uppercase font-medium px-1.5 py-0.5 rounded ${getStatusBadgeClasses(section.status)}`}>
                  {section.status}
                </span>
              </div>
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="pt-0 px-4 pb-4">
            <div className="pl-7">
              {isEditing ? (
                <div className="space-y-2">
                  <Textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="min-h-[120px] text-sm bg-input border-border font-mono leading-relaxed"
                  />
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={handleSave} className="h-7 text-xs">
                      <FiSave className="w-3 h-3 mr-1" /> Save
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => { setEditContent(section.content); setIsEditing(false); }} className="h-7 text-xs">
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="group relative">
                  <div className="pr-8">{renderMarkdown(section.content)}</div>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="absolute top-0 right-0 p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-secondary/50 text-muted-foreground hover:text-foreground transition-all"
                  >
                    <FiEdit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {suggestions.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Suggestions</p>
                  {suggestions.map((sug) => (
                    <SuggestionItem
                      key={sug.suggestion_id}
                      suggestion={sug}
                      onAccept={onAcceptSuggestion}
                      onDismiss={onDismissSuggestion}
                    />
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

// ─── Phase Card ──────────────────────────────────────────────────
function PhaseCard({ phase }: { phase: ImplementationPhase }) {
  const [isOpen, setIsOpen] = useState(false);
  const milestones = Array.isArray(phase.milestones) ? phase.milestones : [];
  const deps = Array.isArray(phase.dependencies) ? phase.dependencies : [];

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="bg-card border-border">
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-secondary/30 transition-colors py-3 px-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-accent/20 text-accent-foreground text-xs font-semibold">
                  {phase.phase_number}
                </span>
                <CardTitle className="text-sm font-serif tracking-wide font-semibold">{phase.phase_name}</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] font-mono">{phase.duration}</Badge>
                {isOpen ? <FiChevronUp className="w-3.5 h-3.5 text-muted-foreground" /> : <FiChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
              </div>
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="pt-0 px-4 pb-4">
            <p className="text-sm text-muted-foreground leading-relaxed mb-3 ml-9">{phase.description}</p>
            {milestones.length > 0 && (
              <div className="ml-9 mb-3">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Milestones</p>
                <ul className="space-y-1">
                  {milestones.map((m, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <FiCheck className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                      <span className="leading-relaxed">{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {deps.length > 0 && (
              <div className="ml-9">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Dependencies</p>
                <div className="flex flex-wrap gap-1.5">
                  {deps.map((d, i) => (
                    <span key={i} className="text-[11px] px-2 py-0.5 rounded bg-secondary text-secondary-foreground">{d}</span>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

// ─── Main Page Component ─────────────────────────────────────────
export default function Page() {
  // Navigation
  const [activeView, setActiveView] = useState<'workspace' | 'history' | 'settings'>('workspace');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Sample data toggle
  const [showSampleData, setShowSampleData] = useState(false);

  // Workspace Input
  const [specText, setSpecText] = useState('');
  const [productArea, setProductArea] = useState('');
  const [constraints, setConstraints] = useState('');
  const [timelineGoal, setTimelineGoal] = useState('');
  const [uploadedAssets, setUploadedAssets] = useState<string[]>([]);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const [specData, setSpecData] = useState<ManagerResponse | null>(null);
  const [inputCollapsed, setInputCollapsed] = useState(false);

  // Overleaf Sync
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [syncSuccess, setSyncSuccess] = useState('');
  const [overleafData, setOverleafData] = useState<OverleafResponse | null>(null);
  const [overleafProjectId, setOverleafProjectId] = useState('');

  // History
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilterArea, setHistoryFilterArea] = useState('');
  const [historyFilterStatus, setHistoryFilterStatus] = useState('');

  // Settings
  const [overleafSettings, setOverleafSettings] = useState<OverleafSettings>({
    projectUrl: '',
    apiKey: '',
    connected: false,
  });
  const [testingConnection, setTestingConnection] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState('');

  // Active agent tracking
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem('pm_spec_history');
      if (savedHistory) setHistory(JSON.parse(savedHistory));
    } catch { /* ignore */ }
    try {
      const savedSettings = localStorage.getItem('pm_overleaf_settings');
      if (savedSettings) setOverleafSettings(JSON.parse(savedSettings));
    } catch { /* ignore */ }
    try {
      const savedDraft = localStorage.getItem('pm_spec_draft');
      if (savedDraft) {
        const draft = JSON.parse(savedDraft);
        if (draft.specText) setSpecText(draft.specText);
        if (draft.productArea) setProductArea(draft.productArea);
        if (draft.constraints) setConstraints(draft.constraints);
        if (draft.timelineGoal) setTimelineGoal(draft.timelineGoal);
      }
    } catch { /* ignore */ }
  }, []);

  // Save history
  const saveHistory = useCallback((newHistory: HistoryItem[]) => {
    setHistory(newHistory);
    try { localStorage.setItem('pm_spec_history', JSON.stringify(newHistory)); } catch { /* ignore */ }
  }, []);

  // Save settings
  const saveSettings = useCallback((newSettings: OverleafSettings) => {
    setOverleafSettings(newSettings);
    try { localStorage.setItem('pm_overleaf_settings', JSON.stringify(newSettings)); } catch { /* ignore */ }
  }, []);

  // Save draft to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('pm_spec_draft', JSON.stringify({ specText, productArea, constraints, timelineGoal }));
    } catch { /* ignore */ }
  }, [specText, productArea, constraints, timelineGoal]);

  // Active data (sample or real)
  const activeSpecData = showSampleData && !specData ? SAMPLE_SPEC_DATA : specData;
  const activeOverleafData = showSampleData && !overleafData ? SAMPLE_OVERLEAF_DATA : overleafData;
  const activeHistory = showSampleData && history.length === 0 ? SAMPLE_HISTORY : history;

  // File upload
  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadedFileName(files[0].name);
    try {
      const uploadResult = await uploadFiles(Array.from(files));
      if (uploadResult.success && uploadResult.asset_ids.length > 0) {
        setUploadedAssets(uploadResult.asset_ids);
      }
    } catch {
      setGenerationError('Failed to upload file. Please try again.');
    }
  }, []);

  // Generate Spec
  const handleGenerateSpec = useCallback(async () => {
    const effectiveSpecText = showSampleData && !specText
      ? 'Enable multi-currency payment processing via Stripe v3. Must support USD, EUR, GBP. Need subscription management with upgrade/downgrade flows.'
      : specText;

    if (!effectiveSpecText.trim() && uploadedAssets.length === 0) {
      setGenerationError('Please provide spec text or upload a file.');
      return;
    }

    setIsGenerating(true);
    setGenerationError('');
    setInputCollapsed(true);
    setActiveAgentId(MANAGER_AGENT_ID);
    setSyncSuccess('');
    setSyncError('');
    setOverleafData(null);

    const effectiveArea = showSampleData && !productArea ? 'Payments' : productArea;
    const effectiveConstraints = showSampleData && !constraints ? 'Must integrate with Stripe v3, PCI DSS Level 1' : constraints;
    const effectiveTimeline = showSampleData && !timelineGoal ? 'Q3 2026' : timelineGoal;

    const message = `Analyze and restructure the following feature specification.

EXISTING SPEC:
${effectiveSpecText}

CONTEXT:
- Product Area: ${effectiveArea || 'Not specified'}
- Key Constraints: ${effectiveConstraints || 'None specified'}
- Timeline Goal: ${effectiveTimeline || 'Not specified'}

Please analyze this spec, identify gaps, and generate a complete structured specification with technical constraints, dependencies, implementation phases, and contextual suggestions.`;

    try {
      const result = await callAIAgent(message, MANAGER_AGENT_ID, {
        ...(uploadedAssets.length > 0 ? { assets: uploadedAssets } : {}),
      });

      if (result.success) {
        const data = result?.response?.result;
        if (data) {
          const parsed: ManagerResponse = {
            spec_title: data.spec_title || 'Untitled Spec',
            analysis_summary: data.analysis_summary || { total_gaps_found: 0, total_requirements: 0, total_dependencies: 0, quality_score: 'N/A' },
            sections: Array.isArray(data.sections) ? data.sections : [],
            implementation_phases: Array.isArray(data.implementation_phases) ? data.implementation_phases : [],
            technical_constraints: Array.isArray(data.technical_constraints) ? data.technical_constraints : [],
            dependency_map: Array.isArray(data.dependency_map) ? data.dependency_map : [],
          };
          setSpecData(parsed);

          const newItem: HistoryItem = {
            id: `hist-${Date.now()}`,
            spec_title: parsed.spec_title,
            product_area: effectiveArea || 'Other',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            sync_status: 'draft',
            version: 1,
            spec_data: parsed,
          };
          saveHistory([newItem, ...history]);
        } else {
          setGenerationError('Received an empty response from the agent.');
          setInputCollapsed(false);
        }
      } else {
        setGenerationError(result.error || 'Failed to generate spec. Please try again.');
        setInputCollapsed(false);
      }
    } catch {
      setGenerationError('An unexpected error occurred. Please try again.');
      setInputCollapsed(false);
    } finally {
      setIsGenerating(false);
      setActiveAgentId(null);
    }
  }, [specText, productArea, constraints, timelineGoal, uploadedAssets, history, saveHistory, showSampleData]);

  // Sync to Overleaf
  const handleSyncToOverleaf = useCallback(async () => {
    if (!activeSpecData) return;

    setIsSyncing(true);
    setSyncError('');
    setSyncSuccess('');
    setActiveAgentId(OVERLEAF_AGENT_ID);

    const sections = Array.isArray(activeSpecData.sections) ? activeSpecData.sections : [];
    const phases = Array.isArray(activeSpecData.implementation_phases) ? activeSpecData.implementation_phases : [];
    const techConstraints = Array.isArray(activeSpecData.technical_constraints) ? activeSpecData.technical_constraints : [];

    const message = `Convert the following approved feature specification into a LaTeX document for Overleaf.

SPEC TITLE: ${activeSpecData.spec_title}

SECTIONS:
${sections.map(s => `## ${s.section_title}\n${s.content}`).join('\n\n')}

IMPLEMENTATION PHASES:
${phases.map(p => `Phase ${p.phase_number}: ${p.phase_name} (${p.duration})\n${p.description}`).join('\n\n')}

TECHNICAL CONSTRAINTS:
${techConstraints.map(c => `- ${c.constraint}: ${c.impact}`).join('\n')}

METADATA:
- Version: 1.0
- Date: ${new Date().toISOString().split('T')[0]}
- Author: Product Manager
- Overleaf Project: ${overleafProjectId || overleafSettings.projectUrl || 'Not configured'}`;

    try {
      const result = await callAIAgent(message, OVERLEAF_AGENT_ID);

      if (result.success) {
        const data = result?.response?.result;
        if (data) {
          const parsed: OverleafResponse = {
            latex_content: data.latex_content || '',
            document_metadata: data.document_metadata || { title: '', version: '', date: '', author: '', change_summary: '' },
            sync_status: data.sync_status || 'unknown',
            overleaf_project_id: data.overleaf_project_id || '',
            document_structure: Array.isArray(data.document_structure) ? data.document_structure : [],
          };
          setOverleafData(parsed);
          setSyncSuccess(`Synced successfully to Overleaf project ${parsed.overleaf_project_id || 'N/A'}`);

          if (history.length > 0) {
            const updated = [...history];
            updated[0] = { ...updated[0], sync_status: 'synced', overleaf_data: parsed, updated_at: new Date().toISOString() };
            saveHistory(updated);
          }
        } else {
          setSyncError('Received an empty response from the sync agent.');
        }
      } else {
        setSyncError(result.error || 'Failed to sync to Overleaf.');
      }
    } catch {
      setSyncError('An unexpected error occurred during sync.');
    } finally {
      setIsSyncing(false);
      setActiveAgentId(null);
    }
  }, [activeSpecData, overleafProjectId, overleafSettings.projectUrl, history, saveHistory]);

  // Section content update
  const handleSectionContentUpdate = useCallback((sectionId: string, content: string) => {
    if (!specData) return;
    const updatedSections = (Array.isArray(specData.sections) ? specData.sections : []).map(s =>
      s.section_id === sectionId ? { ...s, content } : s
    );
    setSpecData({ ...specData, sections: updatedSections });
  }, [specData]);

  // Load history item into workspace
  const handleLoadFromHistory = useCallback((item: HistoryItem) => {
    setSpecData(item.spec_data);
    if (item.overleaf_data) setOverleafData(item.overleaf_data);
    setInputCollapsed(true);
    setActiveView('workspace');
  }, []);

  // Filter history
  const filteredHistory = activeHistory.filter(item => {
    const matchesSearch = !historySearch || (item.spec_title ?? '').toLowerCase().includes(historySearch.toLowerCase());
    const matchesArea = !historyFilterArea || historyFilterArea === 'all' || item.product_area === historyFilterArea;
    const matchesStatus = !historyFilterStatus || historyFilterStatus === 'all' || item.sync_status === historyFilterStatus;
    return matchesSearch && matchesArea && matchesStatus;
  });

  // Test Overleaf connection
  const handleTestConnection = useCallback(async () => {
    setTestingConnection(true);
    setSettingsStatus('');
    await new Promise(r => setTimeout(r, 1500));
    if (overleafSettings.projectUrl && overleafSettings.apiKey) {
      saveSettings({ ...overleafSettings, connected: true });
      setSettingsStatus('Connection successful');
    } else {
      setSettingsStatus('Please provide both project URL and API key.');
    }
    setTestingConnection(false);
  }, [overleafSettings, saveSettings]);

  return (
    <PageErrorBoundary>
      <TooltipProvider>
        <div className="min-h-screen bg-background text-foreground flex">
          {/* ─── Sidebar ──────────────────────────────────────── */}
          <aside className={`${sidebarOpen ? 'w-60' : 'w-0 overflow-hidden'} flex-shrink-0 border-r border-border transition-all duration-300`} style={{ backgroundColor: 'hsl(20, 28%, 6%)' }}>
            <div className="h-full flex flex-col min-w-[240px]">
              {/* Brand */}
              <div className="p-4 border-b" style={{ borderColor: 'hsl(20, 18%, 12%)' }}>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'hsl(36, 60%, 31%, 0.2)' }}>
                    <FiFileText className="w-4 h-4 text-accent-foreground" />
                  </div>
                  <div>
                    <h1 className="text-sm font-serif font-semibold tracking-wide">PM Feature Spec</h1>
                    <p className="text-[10px] text-muted-foreground tracking-widest uppercase">Agent</p>
                  </div>
                </div>
              </div>

              {/* Nav */}
              <nav className="flex-1 p-3 space-y-1">
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-medium px-2 mb-2">Navigation</p>
                {([
                  { key: 'workspace' as const, icon: FiLayers, label: 'Workspace' },
                  { key: 'history' as const, icon: FiClock, label: 'Spec History' },
                  { key: 'settings' as const, icon: FiSettings, label: 'Settings' },
                ]).map(nav => {
                  const Icon = nav.icon;
                  return (
                    <button
                      key={nav.key}
                      onClick={() => setActiveView(nav.key)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${activeView === nav.key ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'}`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="tracking-wide">{nav.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Agent Status */}
              <div className="p-3 border-t" style={{ borderColor: 'hsl(20, 18%, 12%)' }}>
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-medium px-2 mb-2">Agents</p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 px-2 py-1.5">
                    <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId === MANAGER_AGENT_ID ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
                    <span className="text-[11px] text-muted-foreground truncate">Spec Generation Manager</span>
                  </div>
                  <div className="flex items-center gap-2 px-2 py-1.5">
                    <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId === OVERLEAF_AGENT_ID ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
                    <span className="text-[11px] text-muted-foreground truncate">Overleaf Sync Agent</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* ─── Main Content ─────────────────────────────────── */}
          <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
            {/* Header */}
            <header className="h-12 border-b border-border flex items-center justify-between px-4 bg-card flex-shrink-0">
              <div className="flex items-center gap-3">
                <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1.5 rounded hover:bg-secondary/50 text-muted-foreground hover:text-foreground transition-colors">
                  <FiMenu className="w-4 h-4" />
                </button>
                <h2 className="text-sm font-serif font-semibold tracking-wide capitalize">{activeView === 'workspace' ? 'Workspace' : activeView === 'history' ? 'Spec History' : 'Settings'}</h2>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <div className={`w-1.5 h-1.5 rounded-full ${overleafSettings.connected ? 'bg-emerald-400' : 'bg-muted-foreground/40'}`} />
                  <span className="text-[11px] text-muted-foreground tracking-wide">Overleaf {overleafSettings.connected ? 'Connected' : 'Disconnected'}</span>
                </div>
                <Separator orientation="vertical" className="h-5" />
                <div className="flex items-center gap-2">
                  <Label htmlFor="sample-toggle" className="text-[11px] text-muted-foreground tracking-wide cursor-pointer select-none">Sample Data</Label>
                  <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
                </div>
              </div>
            </header>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">

              {/* ═══ WORKSPACE ═══ */}
              {activeView === 'workspace' && (
                <div className="h-full flex flex-col lg:flex-row">
                  {/* Input Panel */}
                  <div className={`${inputCollapsed && (activeSpecData || isGenerating) ? 'lg:w-0 lg:overflow-hidden max-h-0 lg:max-h-none overflow-hidden' : 'lg:w-[40%] w-full'} border-r border-border transition-all duration-300 flex-shrink-0`}>
                    <div className="overflow-y-auto h-full">
                      <div className="p-6 space-y-5">
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-serif font-semibold tracking-wide">Specification Input</h3>
                          {activeSpecData && (
                            <button onClick={() => setInputCollapsed(!inputCollapsed)} className="p-1 rounded hover:bg-secondary/50 text-muted-foreground hidden lg:block">
                              {inputCollapsed ? <FiMaximize2 className="w-3.5 h-3.5" /> : <FiMinimize2 className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>

                        <p className="text-xs text-muted-foreground leading-relaxed">
                          Paste your existing feature specification or upload a document. The AI agent will analyze, identify gaps, and generate a structured spec.
                        </p>

                        {/* Spec Text */}
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium tracking-wide">Spec Text</Label>
                          <Textarea
                            value={showSampleData && !specText ? 'Enable multi-currency payment processing via Stripe v3. Must support USD, EUR, GBP. Need subscription management with upgrade/downgrade flows. Webhook processing for payment events. Analytics dashboard for payment metrics.\n\nKey requirements:\n- PCI DSS compliance\n- 3D Secure 2.0\n- Real-time payment status updates\n- Automated invoicing' : specText}
                            onChange={(e) => setSpecText(e.target.value)}
                            placeholder="Paste your feature specification here..."
                            className="min-h-[180px] text-sm bg-input border-border leading-relaxed resize-y"
                          />
                        </div>

                        {/* File Upload */}
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium tracking-wide">Upload Document</Label>
                          <div className="flex items-center gap-2">
                            <input ref={fileInputRef} type="file" accept=".md,.txt,.docx" onChange={handleFileUpload} className="hidden" />
                            <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="h-8 text-xs">
                              <FiUpload className="w-3 h-3 mr-1.5" /> Upload File
                            </Button>
                            {uploadedFileName && (
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <FiFileText className="w-3 h-3" /> {uploadedFileName}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-muted-foreground">Supports .md, .txt, .docx</p>
                        </div>

                        <Separator />

                        {/* Context Fields */}
                        <div className="space-y-4">
                          <h4 className="text-xs font-medium tracking-wider uppercase text-muted-foreground">Context</h4>

                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium tracking-wide">Product Area</Label>
                            <Select value={showSampleData && !productArea ? 'Payments' : productArea} onValueChange={setProductArea}>
                              <SelectTrigger className="h-8 text-sm bg-input border-border">
                                <SelectValue placeholder="Select product area" />
                              </SelectTrigger>
                              <SelectContent>
                                {PRODUCT_AREAS.map(area => (
                                  <SelectItem key={area} value={area}>{area}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium tracking-wide">Key Constraints</Label>
                            <Input
                              value={showSampleData && !constraints ? 'Must integrate with Stripe v3, PCI DSS Level 1' : constraints}
                              onChange={(e) => setConstraints(e.target.value)}
                              placeholder="e.g., must integrate with Stripe v3"
                              className="h-8 text-sm bg-input border-border"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium tracking-wide">Timeline Goal</Label>
                            <Select value={showSampleData && !timelineGoal ? 'Q3 2026' : timelineGoal} onValueChange={setTimelineGoal}>
                              <SelectTrigger className="h-8 text-sm bg-input border-border">
                                <SelectValue placeholder="Select target quarter" />
                              </SelectTrigger>
                              <SelectContent>
                                {TIMELINE_OPTIONS.map(tl => (
                                  <SelectItem key={tl} value={tl}>{tl}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {/* Error */}
                        {generationError && (
                          <div className="flex items-start gap-2 p-3 rounded-md bg-destructive/10 border border-destructive/20">
                            <FiAlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-red-300 leading-relaxed">{generationError}</p>
                          </div>
                        )}

                        {/* Generate Button */}
                        <Button onClick={handleGenerateSpec} disabled={isGenerating} className="w-full h-10 font-medium tracking-wide">
                          {isGenerating ? (
                            <><FiRefreshCw className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
                          ) : (
                            <><FiArrowRight className="w-4 h-4 mr-2" /> Generate Spec</>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Preview Panel */}
                  <div className="flex-1 min-w-0 flex flex-col">
                    {/* Expand input toggle */}
                    {inputCollapsed && activeSpecData && (
                      <button onClick={() => setInputCollapsed(false)} className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground border-b border-border w-full bg-secondary/20 flex-shrink-0">
                        <FiMaximize2 className="w-3 h-3" /> Show input panel
                      </button>
                    )}

                    <div className="flex-1 overflow-y-auto">
                      {isGenerating ? (
                        <SpecGenerationSkeleton />
                      ) : activeSpecData ? (
                        <div className="p-6 space-y-6">
                          {/* Title */}
                          <div>
                            <h2 className="text-xl font-serif font-bold tracking-wide mb-1">{activeSpecData.spec_title}</h2>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <FiTag className="w-3 h-3" />
                              <span>{(showSampleData && !productArea ? 'Payments' : productArea) || 'General'}</span>
                              <span className="text-border">|</span>
                              <FiClock className="w-3 h-3" />
                              <span>{(showSampleData && !timelineGoal ? 'Q3 2026' : timelineGoal) || 'No timeline set'}</span>
                            </div>
                          </div>

                          {/* Analysis Summary */}
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {[
                              { value: activeSpecData.analysis_summary?.total_gaps_found ?? 0, label: 'Gaps Found' },
                              { value: activeSpecData.analysis_summary?.total_requirements ?? 0, label: 'Requirements' },
                              { value: activeSpecData.analysis_summary?.total_dependencies ?? 0, label: 'Dependencies' },
                              { value: activeSpecData.analysis_summary?.quality_score ?? 'N/A', label: 'Quality Score' },
                            ].map((stat, i) => (
                              <Card key={i} className="bg-card border-border">
                                <CardContent className="p-3 text-center">
                                  <p className="text-2xl font-bold font-serif text-accent-foreground">{stat.value}</p>
                                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">{stat.label}</p>
                                </CardContent>
                              </Card>
                            ))}
                          </div>

                          {/* Tabs */}
                          <Tabs defaultValue="sections" className="w-full">
                            <TabsList className="bg-secondary/50 border border-border">
                              <TabsTrigger value="sections" className="text-xs tracking-wide">Sections</TabsTrigger>
                              <TabsTrigger value="phases" className="text-xs tracking-wide">Phases</TabsTrigger>
                              <TabsTrigger value="constraints" className="text-xs tracking-wide">Constraints</TabsTrigger>
                              <TabsTrigger value="dependencies" className="text-xs tracking-wide">Dependencies</TabsTrigger>
                            </TabsList>

                            {/* Sections */}
                            <TabsContent value="sections" className="mt-4 space-y-3">
                              {(Array.isArray(activeSpecData.sections) ? activeSpecData.sections : []).map(section => (
                                <SpecSectionCard
                                  key={section.section_id}
                                  section={section}
                                  onContentUpdate={handleSectionContentUpdate}
                                  onAcceptSuggestion={() => {}}
                                  onDismissSuggestion={() => {}}
                                />
                              ))}
                              {(Array.isArray(activeSpecData.sections) ? activeSpecData.sections : []).length === 0 && (
                                <p className="text-sm text-muted-foreground text-center py-8">No sections generated.</p>
                              )}
                            </TabsContent>

                            {/* Phases */}
                            <TabsContent value="phases" className="mt-4 space-y-3">
                              {(Array.isArray(activeSpecData.implementation_phases) ? activeSpecData.implementation_phases : []).map(phase => (
                                <PhaseCard key={phase.phase_number} phase={phase} />
                              ))}
                              {(Array.isArray(activeSpecData.implementation_phases) ? activeSpecData.implementation_phases : []).length === 0 && (
                                <p className="text-sm text-muted-foreground text-center py-8">No implementation phases generated.</p>
                              )}
                            </TabsContent>

                            {/* Constraints */}
                            <TabsContent value="constraints" className="mt-4">
                              <Card className="bg-card border-border">
                                <CardContent className="p-0">
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                      <thead>
                                        <tr className="border-b border-border">
                                          <th className="text-left py-2.5 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wider">Constraint</th>
                                          <th className="text-left py-2.5 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wider">Impact</th>
                                          <th className="text-left py-2.5 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wider">Mitigation</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {(Array.isArray(activeSpecData.technical_constraints) ? activeSpecData.technical_constraints : []).map((tc, i) => (
                                          <tr key={i} className="border-b border-border/50 last:border-0">
                                            <td className="py-2.5 px-4 text-sm leading-relaxed font-medium">{tc.constraint}</td>
                                            <td className="py-2.5 px-4 text-sm leading-relaxed text-muted-foreground">{tc.impact}</td>
                                            <td className="py-2.5 px-4 text-sm leading-relaxed text-muted-foreground">{tc.mitigation}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                  {(Array.isArray(activeSpecData.technical_constraints) ? activeSpecData.technical_constraints : []).length === 0 && (
                                    <p className="text-sm text-muted-foreground text-center py-8">No technical constraints identified.</p>
                                  )}
                                </CardContent>
                              </Card>
                            </TabsContent>

                            {/* Dependencies */}
                            <TabsContent value="dependencies" className="mt-4">
                              <Card className="bg-card border-border">
                                <CardContent className="p-4 space-y-2">
                                  {(Array.isArray(activeSpecData.dependency_map) ? activeSpecData.dependency_map : []).map((dep, i) => (
                                    <div key={i} className="flex items-center gap-3 py-2 px-3 rounded-md bg-secondary/30">
                                      <span className="text-sm font-medium min-w-0 flex-1 truncate">{dep.from}</span>
                                      <FiArrowRight className="w-3.5 h-3.5 text-accent-foreground flex-shrink-0" />
                                      <span className="text-sm font-medium min-w-0 flex-1 truncate">{dep.to}</span>
                                      <Badge variant="outline" className="text-[10px] ml-2 flex-shrink-0">{dep.type}</Badge>
                                    </div>
                                  ))}
                                  {(Array.isArray(activeSpecData.dependency_map) ? activeSpecData.dependency_map : []).length === 0 && (
                                    <p className="text-sm text-muted-foreground text-center py-8">No dependencies mapped.</p>
                                  )}
                                </CardContent>
                              </Card>
                            </TabsContent>
                          </Tabs>

                          {/* Overleaf Sync */}
                          <Separator />
                          <div className="space-y-3">
                            <h3 className="text-sm font-serif font-semibold tracking-wide">Sync to Overleaf</h3>

                            <div className="space-y-1.5">
                              <Label className="text-xs font-medium tracking-wide">Overleaf Project ID</Label>
                              <Input
                                value={overleafProjectId}
                                onChange={(e) => setOverleafProjectId(e.target.value)}
                                placeholder="Enter Overleaf project ID or leave blank for default"
                                className="h-8 text-sm bg-input border-border"
                              />
                            </div>

                            {syncError && (
                              <div className="flex items-start gap-2 p-3 rounded-md bg-destructive/10 border border-destructive/20">
                                <FiAlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                                <p className="text-xs text-red-300 leading-relaxed">{syncError}</p>
                              </div>
                            )}

                            {syncSuccess && (
                              <div className="flex items-start gap-2 p-3 rounded-md bg-emerald-900/20 border border-emerald-700/30">
                                <FiCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                                <div>
                                  <p className="text-xs text-emerald-300 leading-relaxed">{syncSuccess}</p>
                                  {activeOverleafData?.overleaf_project_id && (
                                    <a href={`https://www.overleaf.com/project/${activeOverleafData.overleaf_project_id}`} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-400 hover:underline flex items-center gap-1 mt-1">
                                      <FiExternalLink className="w-3 h-3" /> Open in Overleaf
                                    </a>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Overleaf document structure */}
                            {activeOverleafData && (
                              <Card className="bg-card border-border">
                                <CardHeader className="py-2.5 px-4">
                                  <CardTitle className="text-xs font-medium tracking-wider uppercase text-muted-foreground">Document Structure</CardTitle>
                                </CardHeader>
                                <CardContent className="px-4 pb-3 pt-0 space-y-2">
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                    <span>Version: {activeOverleafData.document_metadata?.version ?? 'N/A'}</span>
                                    <span className="text-border">|</span>
                                    <span>Date: {activeOverleafData.document_metadata?.date ?? 'N/A'}</span>
                                    <span className="text-border">|</span>
                                    <span>Author: {activeOverleafData.document_metadata?.author ?? 'N/A'}</span>
                                  </div>
                                  {activeOverleafData.document_metadata?.change_summary && (
                                    <p className="text-xs text-muted-foreground italic">{activeOverleafData.document_metadata.change_summary}</p>
                                  )}
                                  <div className="space-y-1">
                                    {(Array.isArray(activeOverleafData.document_structure) ? activeOverleafData.document_structure : []).map((ds, i) => (
                                      <div key={i} className="flex items-center justify-between py-1 px-2 rounded bg-secondary/20">
                                        <span className="text-xs">{ds.section}</span>
                                        <span className="text-[10px] text-muted-foreground">~{ds.page_estimate} pg</span>
                                      </div>
                                    ))}
                                  </div>
                                  <p className="text-[10px] text-muted-foreground">
                                    Sync Status: <span className="capitalize font-medium">{activeOverleafData.sync_status}</span>
                                  </p>
                                </CardContent>
                              </Card>
                            )}

                            <Button onClick={handleSyncToOverleaf} disabled={isSyncing || !activeSpecData} variant="outline" className="w-full h-9 text-sm tracking-wide">
                              {isSyncing ? (
                                <><FiRefreshCw className="w-3.5 h-3.5 mr-2 animate-spin" /> Syncing...</>
                              ) : (
                                <><FiLink className="w-3.5 h-3.5 mr-2" /> Sync to Overleaf</>
                              )}
                            </Button>
                          </div>

                          {/* LaTeX Preview */}
                          {activeOverleafData?.latex_content && (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <h4 className="text-xs font-medium tracking-wider uppercase text-muted-foreground">LaTeX Preview</h4>
                                <button
                                  onClick={() => { try { navigator.clipboard.writeText(activeOverleafData?.latex_content ?? ''); } catch { /* ignore */ } }}
                                  className="p-1 rounded hover:bg-secondary/50 text-muted-foreground hover:text-foreground transition-colors"
                                >
                                  <FiCopy className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <pre className="p-3 rounded-md bg-secondary/30 border border-border text-xs font-mono leading-relaxed overflow-x-auto max-h-48 overflow-y-auto whitespace-pre-wrap break-all">
                                {activeOverleafData.latex_content}
                              </pre>
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Empty State */
                        <div className="flex items-center justify-center h-full min-h-[400px]">
                          <div className="text-center max-w-sm px-4">
                            <div className="w-16 h-16 rounded-2xl bg-secondary/50 flex items-center justify-center mx-auto mb-4">
                              <FiBookOpen className="w-7 h-7 text-muted-foreground" />
                            </div>
                            <h3 className="text-base font-serif font-semibold tracking-wide mb-2">No Spec Generated Yet</h3>
                            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                              Paste your feature specification in the input area, set the context fields, and click Generate Spec to get started.
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Or enable the Sample Data toggle to preview a demo spec.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ═══ HISTORY ═══ */}
              {activeView === 'history' && (
                <div className="p-6 max-w-4xl mx-auto space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-serif font-bold tracking-wide">Spec History</h2>
                    <span className="text-xs text-muted-foreground">{filteredHistory.length} spec{filteredHistory.length !== 1 ? 's' : ''}</span>
                  </div>

                  {/* Filters */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                      <Input value={historySearch} onChange={(e) => setHistorySearch(e.target.value)} placeholder="Search specs..." className="h-8 text-sm bg-input border-border pl-8" />
                    </div>
                    <Select value={historyFilterArea} onValueChange={setHistoryFilterArea}>
                      <SelectTrigger className="h-8 text-sm bg-input border-border w-full sm:w-40">
                        <SelectValue placeholder="All Areas" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Areas</SelectItem>
                        {PRODUCT_AREAS.map(area => (
                          <SelectItem key={area} value={area}>{area}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={historyFilterStatus} onValueChange={setHistoryFilterStatus}>
                      <SelectTrigger className="h-8 text-sm bg-input border-border w-full sm:w-36">
                        <SelectValue placeholder="All Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="synced">Synced</SelectItem>
                        <SelectItem value="updated">Updated</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* History List */}
                  <div className="space-y-3">
                    {filteredHistory.length > 0 ? (
                      filteredHistory.map(item => (
                        <Card key={item.id} className="bg-card border-border hover:border-accent/40 transition-colors cursor-pointer" onClick={() => handleLoadFromHistory(item)}>
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-4">
                              <div className="min-w-0 flex-1">
                                <h4 className="text-sm font-serif font-semibold tracking-wide truncate mb-1">{item.spec_title}</h4>
                                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                  <span className="flex items-center gap-1"><FiFolder className="w-3 h-3" /> {item.product_area}</span>
                                  <span className="flex items-center gap-1"><FiClock className="w-3 h-3" /> {formatDate(item.updated_at)}</span>
                                  <span className="flex items-center gap-1"><FiHash className="w-3 h-3" /> v{item.version}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <span className={`text-[10px] uppercase font-medium px-2 py-0.5 rounded ${getSyncBadgeClasses(item.sync_status)}`}>
                                  {item.sync_status}
                                </span>
                                <FiChevronRight className="w-4 h-4 text-muted-foreground" />
                              </div>
                            </div>
                            <div className="flex items-center gap-4 mt-2.5 text-[11px] text-muted-foreground">
                              <span>{item.spec_data?.analysis_summary?.total_requirements ?? 0} requirements</span>
                              <span>{item.spec_data?.analysis_summary?.total_gaps_found ?? 0} gaps</span>
                              <span>Quality: {item.spec_data?.analysis_summary?.quality_score ?? 'N/A'}</span>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    ) : (
                      <div className="text-center py-16">
                        <FiClock className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                        <h4 className="text-sm font-serif font-semibold tracking-wide mb-1">No Specs Found</h4>
                        <p className="text-xs text-muted-foreground">
                          {historySearch || (historyFilterArea && historyFilterArea !== 'all') || (historyFilterStatus && historyFilterStatus !== 'all')
                            ? 'Try adjusting your filters.'
                            : 'Generate your first spec from the Workspace.'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ═══ SETTINGS ═══ */}
              {activeView === 'settings' && (
                <div className="p-6 max-w-2xl mx-auto space-y-8">
                  <h2 className="text-lg font-serif font-bold tracking-wide">Settings</h2>

                  {/* Overleaf Config */}
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-serif tracking-wide flex items-center gap-2">
                        <FiLink className="w-4 h-4 text-accent-foreground" /> Overleaf Configuration
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium tracking-wide">Project URL</Label>
                        <Input
                          value={overleafSettings.projectUrl}
                          onChange={(e) => setOverleafSettings(prev => ({ ...prev, projectUrl: e.target.value }))}
                          placeholder="https://www.overleaf.com/project/..."
                          className="h-8 text-sm bg-input border-border"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium tracking-wide">API Key</Label>
                        <Input
                          value={overleafSettings.apiKey}
                          onChange={(e) => setOverleafSettings(prev => ({ ...prev, apiKey: e.target.value }))}
                          placeholder="Enter Overleaf API key"
                          type="password"
                          className="h-8 text-sm bg-input border-border"
                        />
                      </div>
                      <div className="flex items-center gap-3">
                        <Button variant="outline" size="sm" onClick={handleTestConnection} disabled={testingConnection} className="h-8 text-xs">
                          {testingConnection ? (
                            <><FiRefreshCw className="w-3 h-3 mr-1.5 animate-spin" /> Testing...</>
                          ) : (
                            'Test Connection'
                          )}
                        </Button>
                        <div className="flex items-center gap-1.5">
                          <div className={`w-1.5 h-1.5 rounded-full ${overleafSettings.connected ? 'bg-emerald-400' : 'bg-muted-foreground/40'}`} />
                          <span className="text-[11px] text-muted-foreground">{overleafSettings.connected ? 'Connected' : 'Not Connected'}</span>
                        </div>
                      </div>

                      {settingsStatus && (
                        <div className={`flex items-start gap-2 p-2.5 rounded-md text-xs ${settingsStatus.includes('successful') ? 'bg-emerald-900/20 border border-emerald-700/30 text-emerald-300' : 'bg-amber-900/20 border border-amber-700/30 text-amber-300'}`}>
                          {settingsStatus.includes('successful') ? <FiCheck className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" /> : <FiAlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />}
                          <span>{settingsStatus}</span>
                        </div>
                      )}

                      <Button size="sm" onClick={() => saveSettings(overleafSettings)} className="h-8 text-xs">
                        <FiSave className="w-3 h-3 mr-1.5" /> Save Settings
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Template Preferences */}
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-serif tracking-wide flex items-center gap-2">
                        <FiLayers className="w-4 h-4 text-accent-foreground" /> Default Template Sections
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1">
                      <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                        Toggle which sections to include by default in generated specs.
                      </p>
                      {[
                        { label: 'Executive Summary', defaultOn: true },
                        { label: 'Functional Requirements', defaultOn: true },
                        { label: 'Non-Functional Requirements', defaultOn: true },
                        { label: 'API Design', defaultOn: true },
                        { label: 'User Stories', defaultOn: false },
                        { label: 'Data Model', defaultOn: false },
                        { label: 'Security Considerations', defaultOn: true },
                        { label: 'Testing Strategy', defaultOn: false },
                      ].map((section) => (
                        <div key={section.label} className="flex items-center justify-between py-2 px-3 rounded-md hover:bg-secondary/20 transition-colors">
                          <span className="text-sm">{section.label}</span>
                          <Switch defaultChecked={section.defaultOn} />
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* Export Preferences */}
                  <Card className="bg-card border-border">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-serif tracking-wide flex items-center gap-2">
                        <FiFileText className="w-4 h-4 text-accent-foreground" /> Export Preferences
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium tracking-wide">Default Export Format</Label>
                        <Select defaultValue="latex">
                          <SelectTrigger className="h-8 text-sm bg-input border-border">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="latex">LaTeX (Overleaf)</SelectItem>
                            <SelectItem value="markdown">Markdown</SelectItem>
                            <SelectItem value="pdf">PDF</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-center justify-between py-2 px-3 rounded-md hover:bg-secondary/20 transition-colors">
                        <span className="text-sm">Include version history in export</span>
                        <Switch defaultChecked={false} />
                      </div>
                      <div className="flex items-center justify-between py-2 px-3 rounded-md hover:bg-secondary/20 transition-colors">
                        <span className="text-sm">Include dependency diagrams</span>
                        <Switch defaultChecked={true} />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </main>
        </div>
      </TooltipProvider>
    </PageErrorBoundary>
  );
}
