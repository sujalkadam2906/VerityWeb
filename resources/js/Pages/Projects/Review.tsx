import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Icon from '@/Components/Icon';
import Badge from '@/Components/Badge';
import { WEBSITE_THEMES, WebsiteThemeId, getThemeTokens, normalizeThemeId } from '@/types/theme';

interface FactItem {
    id: number;
    type: string;
    key: string;
    value: string;
    source: string;
    status: string; // 'confirmed' | 'needs_review' | 'conflicting' | 'unverified' | 'rejected'
    confidence: number | null;
    conflict_with_id: number | null;
    conflict_explanation: string | null;
    user_confirmed: boolean;
}

interface EvidenceItem {
    id: number;
    file_name: string;
    file_type: string;
    source_url: string | null;
    status: string;
    metadata: any;
    has_text: boolean;
}

interface Project {
    id: number;
    name: string;
    city: string;
    category: string;
    address: string | null;
    phone: string | null;
    description: string | null;
    links: string[] | null;
    status: string;
    theme_settings?: {
        theme?: string;
        color?: string;
        font?: string;
        spacing?: number;
    } | null;
}

interface MissingField {
    key: string;
    label: string;
    importance: 'essential' | 'recommended' | 'optional';
    reason: string;
    step: number;
}

interface MissingAnalysis {
    missing_fields: MissingField[];
    missing_count: number;
    has_essential_missing: boolean;
    conflicts: any[];
    conflict_count: number;
    has_conflicts: boolean;
}

interface ReviewProps {
    project: Project;
    facts?: FactItem[];
    evidences?: EvidenceItem[];
    hasConflicts?: boolean;
    onboardingMode?: 'upload_first' | 'guided_first' | 'hybrid' | string;
    profileData?: Record<string, any>;
    missingAnalysis?: MissingAnalysis;
}

export default function Review({
    project,
    facts = [],
    evidences = [],
    hasConflicts = false,
    onboardingMode = 'hybrid',
    profileData = {},
    missingAnalysis,
}: ReviewProps) {
    const [tab, setTab] = useState('All facts');
    const [selectedHours, setSelectedHours] = useState('');
    const [customHours, setCustomHours] = useState('');
    const [isConfirmed, setIsConfirmed] = useState(false);
    const [resolvingFactId, setResolvingFactId] = useState<number | null>(null);
    const [editedValue, setEditedValue] = useState<string>('');

    // Active Website Theme State
    const [selectedTheme, setSelectedTheme] = useState<WebsiteThemeId>(() => {
        return normalizeThemeId(project.theme_settings?.theme || 'elegant-premium');
    });

    // Fallback facts if none stored yet
    const displayFacts = facts.length > 0 ? facts : [
        { id: 1, type: 'identity', key: 'name', value: project.name, source: 'Owner Intake Profile', status: 'confirmed', confidence: 1.0, conflict_with_id: null, conflict_explanation: null, user_confirmed: true },
        { id: 2, type: 'identity', key: 'category', value: project.category || 'Not specified', source: project.category ? 'Owner Intake Profile' : 'Not provided', status: project.category ? 'confirmed' : 'needs_review', confidence: project.category ? 1.0 : 0.0, conflict_with_id: null, conflict_explanation: null, user_confirmed: Boolean(project.category) },
        { id: 3, type: 'location', key: 'city', value: project.address ? `${project.address}, ${project.city}` : project.city, source: project.address ? 'Address Intake' : 'City Intake', status: 'confirmed', confidence: 1.0, conflict_with_id: null, conflict_explanation: null, user_confirmed: true },
        { id: 4, type: 'contact', key: 'phone', value: project.phone || 'Not provided', source: 'Phone Intake', status: project.phone ? 'confirmed' : 'needs_review', confidence: 1.0, conflict_with_id: null, conflict_explanation: null, user_confirmed: Boolean(project.phone) },
        { id: 5, type: 'description', key: 'description', value: project.description || 'Not provided', source: 'Description Intake', status: project.description ? 'confirmed' : 'needs_review', confidence: 1.0, conflict_with_id: null, conflict_explanation: null, user_confirmed: Boolean(project.description) },
    ];

    // Real grounded sources from evidences or fallback
    const displaySources = evidences.length > 0 ? evidences.map((e) => ({
        id: e.id,
        name: e.source_url || e.file_name,
        type: e.file_type === 'url' ? 'Web source' : 'Uploaded document',
        detail: e.status === 'processed' ? (e.has_text ? 'Text extracted' : 'Metadata verified') : (e.status === 'scanned_needs_ocr' ? 'Scanned document' : 'Failed to fetch'),
        status: e.status === 'processed' ? 'Verified' : (e.status === 'scanned_needs_ocr' ? 'Needs review' : 'Unavailable'),
        kind: e.file_type === 'url' ? 'web' : 'doc',
        isUploaded: e.file_type !== 'url',
    })) : [
        {
            id: null,
            name: 'Direct Business Intake',
            type: 'Owner submission',
            detail: `${project.name} · Verified profile`,
            status: 'Verified',
            kind: 'web',
            isUploaded: false,
        },
        ...(project.links || []).filter(Boolean).map((link) => ({
            id: null,
            name: link,
            type: 'Online Presence Link',
            detail: 'Cross-referenced link',
            status: 'Verified',
            kind: 'web',
            isUploaded: false,
        })),
    ];

    const conflictingFacts = displayFacts.filter((f) => f.status === 'conflicting');
    const reviewFacts = displayFacts.filter((f) => f.status === 'needs_review');

    const handleConfirmSchedule = () => {
        if (selectedHours) {
            setIsConfirmed(true);
        }
    };

    const handleProceedToGeneration = () => {
        const finalHours = isConfirmed ? (selectedHours === 'custom' ? customHours : selectedHours) : null;
        router.post(route('projects.confirm-facts', project.id), {
            phone: project.phone,
            operating_hours: finalHours,
            theme: selectedTheme,
        });
    };

    const handleResolveConflict = (factId: number, action: 'confirm' | 'reject', customVal?: string) => {
        router.post(
            route('projects.facts.resolve', [project.id, factId]),
            {
                action,
                edited_value: customVal !== undefined ? customVal : (editedValue || undefined),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setResolvingFactId(null);
                    setEditedValue('');
                },
            }
        );
    };

    const handleDeleteEvidence = (evidenceId: number) => {
        if (confirm('Are you sure you want to remove this source document and its extracted facts?')) {
            router.delete(route('projects.evidences.destroy', [project.id, evidenceId]), {
                preserveScroll: true,
            });
        }
    };

    const verifiedCount = displayFacts.filter((f) => f.status === 'confirmed').length + (isConfirmed ? 1 : 0);
    const totalCount = displayFacts.length + 1;
    const currentThemeTokens = getThemeTokens(selectedTheme);

    return (
        <AppLayout title="Review information" breadcrumb="Fact verification">
            <Head title={`Fact Verification - ${project.name}`} />

            {/* Top Readiness Banner */}
            <div className="flex flex-wrap items-start justify-between gap-5 border-b border-app-border pb-7">
                <div>
                    <div className="mb-2 flex items-center gap-2">
                        <span className="text-sm font-semibold text-app-primary">{project.name}</span>
                        <Badge status={hasConflicts ? 'Needs review' : (isConfirmed ? 'Verified' : 'Needs review')} />
                    </div>
                    <h1 className="text-3xl font-semibold tracking-tight text-app-primary">
                        Review your business facts
                    </h1>
                    <p className="mt-1.5 max-w-2xl text-sm leading-6 text-app-secondary">
                        Every fact is proven by an original source or your direct input. Confirm your schedule and resolve any discrepancies before synthesizing your website.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleProceedToGeneration}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-app-accent px-6 text-sm font-semibold text-app-accent-text shadow-sm transition hover:bg-app-accent-hover"
                >
                    Synthesize website
                    <Icon name="arrowRight" className="h-4 w-4" />
                </button>
            </div>

            {/* Onboarding Mode & Profile Meta */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-app-border bg-app-elevated px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                    <span className="font-semibold text-app-primary">Onboarding Mode:</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-app-accent-light px-2.5 py-0.5 font-medium text-app-accent capitalize">
                        {String(onboardingMode).replace('_', '-')}
                        {onboardingMode === 'hybrid' && ' (Recommended)'}
                    </span>
                    <span className="text-app-muted">·</span>
                    <span className="text-app-secondary">
                        {displaySources.length} evidence source{displaySources.length === 1 ? '' : 's'} connected
                    </span>
                </div>
                <Link
                    href={route('projects.edit', project.id)}
                    className="inline-flex items-center gap-1 font-semibold text-app-accent hover:underline"
                >
                    <Icon name="pencil" className="h-3.5 w-3.5" />
                    Edit Guided Answers & Sources
                </Link>
            </div>

            {/* Missing Information Assistant Banner */}
            {missingAnalysis && missingAnalysis.missing_count > 0 && (
                <div className="mt-4 rounded-xl border border-sky-500/30 bg-sky-50 dark:bg-sky-950/20 p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-sky-600 dark:text-sky-400">
                                <Icon name="spark" className="h-4 w-4" />
                            </span>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-bold text-sky-950 dark:text-sky-200">
                                        Missing Information Assistant
                                    </h3>
                                    <span className="rounded bg-sky-100 dark:bg-sky-900/50 px-2 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
                                        {missingAnalysis.missing_count} recommendation{missingAnalysis.missing_count === 1 ? '' : 's'}
                                    </span>
                                </div>
                                <p className="mt-1 text-xs text-sky-900/80 dark:text-sky-300/80 leading-relaxed">
                                    The following fields were not found in your uploaded documents or intake. You can synthesize now with clean omissions or complete them for a richer website.
                                </p>
                            </div>
                        </div>
                        <Link
                            href={route('projects.edit', project.id)}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-sky-700"
                        >
                            Complete Details
                            <Icon name="arrowRight" className="h-3.5 w-3.5" />
                        </Link>
                    </div>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {missingAnalysis.missing_fields.map((f) => (
                            <div
                                key={f.key}
                                className="flex items-start gap-2.5 rounded-lg border border-sky-200/60 dark:border-sky-800/40 bg-white/70 dark:bg-slate-900/40 p-2.5 text-xs"
                            >
                                <span className={`mt-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                    f.importance === 'essential'
                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                                        : f.importance === 'recommended'
                                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
                                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                }`}>
                                    {f.importance}
                                </span>
                                <div>
                                    <span className="font-semibold text-app-primary">{f.label}</span>
                                    <p className="text-[11px] text-app-secondary mt-0.5 leading-snug">{f.reason}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Conflict Alert Banner if discrepancies exist */}
            {conflictingFacts.length > 0 && (
                <div className="mt-6 rounded-xl border border-app-warning/40 bg-app-warning-bg p-5 shadow-sm">
                    <div className="flex items-start gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-warning/20 text-app-warning">
                            <Icon name="spark" className="h-4 w-4" />
                        </span>
                        <div>
                            <h3 className="text-sm font-bold text-app-primary">Source Discrepancies Detected</h3>
                            <p className="mt-1 text-xs text-app-secondary leading-relaxed">
                                Our Evidence Engine discovered conflicting details between your sources (e.g. phone numbers or operating schedules). Choose which source to trust or enter your preferred value.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
                {/* Left Column: Fact Verification Studio */}
                <section className="space-y-6 min-w-0">
                    {/* Verification Score Card */}
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-app-border bg-app-surface p-5 shadow-sm">
                        <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-app-accent-light text-app-accent font-bold">
                                {Math.round((verifiedCount / totalCount) * 100)}%
                            </span>
                            <div>
                                <h3 className="text-sm font-semibold text-app-primary">
                                    {verifiedCount} of {totalCount} facts verified
                                </h3>
                                <p className="text-xs text-app-secondary">
                                    {conflictingFacts.length > 0
                                        ? `${conflictingFacts.length} conflicting facts requiring your selection`
                                        : 'Zero fabricated claims · Ready for grounded synthesis'}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-app-success-bg px-3 py-1 text-xs font-semibold text-app-success">
                                <Icon name="check" className="h-3.5 w-3.5" />
                                Anti-Hallucination Active
                            </span>
                        </div>
                    </div>

                    {/* Filter Tabs */}
                    <div className="border-b border-app-border">
                        <div className="flex gap-6 overflow-x-auto">
                            {['All facts', 'Needs review', 'Verified'].map((t) => (
                                <button
                                    key={t}
                                    role="tab"
                                    aria-selected={tab === t}
                                    onClick={() => setTab(t)}
                                    className={`min-h-11 shrink-0 border-b-2 text-sm font-medium transition-colors ${
                                        tab === t
                                            ? 'border-app-accent text-app-accent font-semibold'
                                            : 'border-transparent text-app-secondary hover:text-app-primary'
                                    }`}
                                >
                                    {t}
                                    {t === 'Needs review' && (conflictingFacts.length > 0 || !isConfirmed) && (
                                        <span className="ml-2 rounded-full bg-app-warning-bg px-2 py-0.5 text-xs font-semibold text-app-warning">
                                            {conflictingFacts.length + (isConfirmed ? 0 : 1)}
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Conflicting Facts Resolution Section */}
                    {conflictingFacts.length > 0 && tab !== 'Verified' && (
                        <div className="space-y-4">
                            <h2 className="text-sm font-bold uppercase tracking-wider text-app-warning">
                                Discrepancies Requiring Decision
                            </h2>
                            {conflictingFacts.map((fact) => (
                                <div key={fact.id} className="rounded-xl border border-app-warning/40 bg-app-surface p-5 shadow-sm">
                                    <div className="flex items-start justify-between gap-4 border-b border-app-border-subtle pb-3">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wider text-app-muted">{fact.key}</p>
                                            <p className="text-base font-bold text-app-primary mt-1">{fact.value}</p>
                                            <p className="text-xs text-app-accent mt-0.5">Source: {fact.source}</p>
                                        </div>
                                        <Badge status="Needs review" />
                                    </div>
                                    {fact.conflict_explanation && (
                                        <p className="mt-3 text-xs text-app-warning bg-app-warning-bg p-2.5 rounded-lg">
                                            {fact.conflict_explanation}
                                        </p>
                                    )}
                                    <div className="mt-4">
                                        {resolvingFactId === fact.id ? (
                                            <div className="space-y-3 rounded-lg border border-app-accent-light bg-app-accent-light/40 p-3">
                                                <label className="block text-xs font-semibold text-app-primary">
                                                    Custom corrected value for {fact.key}:
                                                </label>
                                                <input
                                                    type="text"
                                                    value={editedValue}
                                                    onChange={(e) => setEditedValue(e.target.value)}
                                                    className="min-h-9 w-full rounded border border-app-border bg-app-surface px-3 text-xs outline-none focus:ring-2 focus:ring-app-accent"
                                                    placeholder="Enter corrected value..."
                                                />
                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleResolveConflict(fact.id, 'confirm', editedValue)}
                                                        disabled={!editedValue.trim()}
                                                        className="inline-flex min-h-8 items-center justify-center rounded bg-app-accent px-3 text-xs font-semibold text-app-accent-text hover:bg-app-accent-hover disabled:opacity-50"
                                                    >
                                                        Save & Use
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setResolvingFactId(null);
                                                            setEditedValue('');
                                                        }}
                                                        className="inline-flex min-h-8 items-center justify-center rounded border border-app-border bg-app-surface px-3 text-xs font-semibold text-app-secondary hover:bg-app-elevated"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex flex-wrap items-center gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => handleResolveConflict(fact.id, 'confirm')}
                                                    className="inline-flex min-h-9 items-center justify-center rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700"
                                                >
                                                    Use this value
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setResolvingFactId(fact.id);
                                                        setEditedValue(fact.value);
                                                    }}
                                                    className="inline-flex min-h-9 items-center justify-center rounded-lg border border-app-accent-light bg-app-accent-light px-3.5 text-xs font-semibold text-app-accent hover:opacity-90"
                                                >
                                                    Edit & Use
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleResolveConflict(fact.id, 'reject')}
                                                    className="inline-flex min-h-9 items-center justify-center rounded-lg border border-app-border px-4 text-xs font-semibold text-app-secondary hover:bg-app-elevated"
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Facts Table */}
                    {tab !== 'Needs review' && (
                        <div className="overflow-hidden rounded-xl border border-app-border bg-app-surface shadow-sm">
                            <div className="hidden grid-cols-[1fr_1.6fr_auto] gap-4 border-b border-app-border-subtle bg-app-elevated px-5 py-3 text-xs font-semibold uppercase tracking-wider text-app-muted sm:grid">
                                <span>Fact attribute</span>
                                <span>Grounded value & citation</span>
                                <span>Status</span>
                            </div>

                            <div className="divide-y divide-app-border-subtle">
                                {displayFacts
                                    .filter((f) => tab === 'All facts' || (tab === 'Verified' && f.status === 'confirmed'))
                                    .map((f) => (
                                        <div
                                            key={f.id}
                                            className="grid gap-2 p-5 sm:grid-cols-[1fr_1.6fr_auto] sm:gap-4 items-center"
                                        >
                                            <p className="text-sm font-medium text-app-secondary capitalize">{f.key.replace('_', ' ')}</p>
                                            <div>
                                                <p className="text-sm font-semibold text-app-primary leading-snug">
                                                    {f.value}
                                                </p>
                                                <div className="mt-1 flex items-center gap-1.5 text-xs text-app-accent">
                                                    <Icon name="link" className="h-3 w-3" />
                                                    <span>{f.source}</span>
                                                </div>
                                            </div>
                                            <div>
                                                <Badge status={f.status === 'confirmed' ? 'Verified' : (f.status === 'conflicting' ? 'Needs review' : 'Unavailable')} />
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    )}

                    {/* Guided Offerings & Profile Highlights */}
                    {profileData?.products_services && profileData.products_services.length > 0 && (
                        <div className="rounded-xl border border-app-border bg-app-surface p-5 shadow-sm">
                            <div className="flex items-center justify-between border-b border-app-border-subtle pb-3">
                                <div>
                                    <h3 className="text-sm font-semibold text-app-primary">
                                        Configured Products & Offerings ({profileData.products_services.length})
                                    </h3>
                                    <p className="text-xs text-app-secondary">
                                        These items are directly integrated into your website catalogue with exact user pricing.
                                    </p>
                                </div>
                                <span className="rounded bg-app-accent-light px-2.5 py-1 text-xs font-semibold text-app-accent">
                                    Direct Profile Grounding
                                </span>
                            </div>
                            <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                {profileData.products_services.map((item: any, idx: number) => (
                                    <div key={idx} className="rounded-lg border border-app-border bg-app-elevated p-3 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold text-app-primary">{item.name}</span>
                                            {item.price && (
                                                <span className="rounded bg-app-surface px-1.5 py-0.5 font-bold text-app-accent">
                                                    {item.price}
                                                </span>
                                            )}
                                        </div>
                                        {item.category && (
                                            <span className="text-[10px] text-app-muted uppercase font-medium">
                                                {item.category}
                                            </span>
                                        )}
                                        {item.description && (
                                            <p className="mt-1 text-app-secondary line-clamp-2">
                                                {item.description}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Schedule Verification Card */}
                    {(tab !== 'Verified' || isConfirmed) && (
                        <article
                            className={`rounded-xl border bg-app-surface p-6 shadow-sm transition-colors ${
                                isConfirmed
                                    ? 'border-app-border'
                                    : 'border-app-warning/60 ring-1 ring-app-warning/30'
                            }`}
                        >
                            <div className="flex items-start justify-between gap-4 border-b border-app-border-subtle pb-4">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-base font-semibold text-app-primary">
                                            Schedule Verification: Operating Hours
                                        </h3>
                                        <Badge status={isConfirmed ? 'Verified' : 'Needs review'} />
                                    </div>
                                    <p className="mt-1 text-xs text-app-secondary leading-relaxed">
                                        {isConfirmed
                                            ? 'Your operating schedule has been confirmed as the verified source of truth.'
                                            : 'Select your standard operating hours or enter custom hours to display on your published website.'}
                                    </p>
                                </div>
                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-app-warning/20 text-app-warning">
                                    <Icon name="clock" className="h-4 w-4" />
                                </span>
                            </div>

                            <div className="pt-5">
                                {isConfirmed ? (
                                    <div className="flex items-center justify-between rounded-lg bg-app-elevated p-4">
                                        <div>
                                            <p className="text-sm font-semibold text-app-primary">
                                                {selectedHours === 'custom' ? customHours : selectedHours}
                                            </p>
                                            <p className="text-xs text-app-secondary">
                                                Confirmed by owner · Displayed in website footer & contact
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setIsConfirmed(false)}
                                            className="text-xs font-semibold text-app-accent hover:underline"
                                        >
                                            Change schedule
                                        </button>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {[
                                            'Monday – Friday: 9:00 AM – 5:00 PM',
                                            'Monday – Saturday: 8:00 AM – 7:00 PM',
                                            'Tuesday – Sunday: 10:00 AM – 9:00 PM',
                                            'custom',
                                        ].map((opt) => (
                                            <label
                                                key={opt}
                                                className={`flex cursor-pointer items-center justify-between rounded-lg border p-3.5 text-xs sm:text-sm transition-colors ${
                                                    selectedHours === opt
                                                        ? 'border-app-accent bg-app-accent-light/30 text-app-primary font-semibold'
                                                        : 'border-app-border text-app-secondary hover:bg-app-elevated'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <input
                                                        type="radio"
                                                        name="hours_option"
                                                        checked={selectedHours === opt}
                                                        onChange={() => setSelectedHours(opt)}
                                                        className="text-app-accent focus:ring-app-accent"
                                                    />
                                                    <span>{opt === 'custom' ? 'Custom hours…' : opt}</span>
                                                </div>
                                            </label>
                                        ))}

                                        {selectedHours === 'custom' && (
                                            <input
                                                type="text"
                                                value={customHours}
                                                onChange={(e) => setCustomHours(e.target.value)}
                                                placeholder="e.g. Mon–Thu: 10am–8pm, Fri–Sat: 10am–10pm, Sun: Closed"
                                                className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-surface px-3 text-sm text-app-primary outline-none focus:ring-2 focus:ring-app-accent"
                                            />
                                        )}

                                        <div className="flex items-center justify-between pt-2">
                                            <span className="text-xs text-app-muted">
                                                Optional. Only genuine information provided by you will be published.
                                            </span>
                                            <button
                                                type="button"
                                                onClick={handleConfirmSchedule}
                                                disabled={!selectedHours || (selectedHours === 'custom' && !customHours.trim())}
                                                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-app-accent px-5 text-xs font-semibold text-app-accent-text shadow-sm hover:bg-app-accent-hover disabled:opacity-50"
                                            >
                                                Confirm schedule
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </article>
                    )}
                </section>

                {/* Right Column: Theme Preview & Evidence Library */}
                <aside className="space-y-6 min-w-0">
                    {/* Website Design Token Theme Selector & Preview */}
                    <div className="rounded-xl border border-app-border bg-app-surface shadow-sm overflow-hidden p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-base font-semibold text-app-primary">
                                    Website Theme
                                </h3>
                                <p className="text-xs text-app-secondary">Cohesive design token system</p>
                            </div>
                            <span className="rounded bg-app-accent-light px-2.5 py-1 text-xs font-semibold text-app-accent">
                                {currentThemeTokens.name}
                            </span>
                        </div>

                        {/* Interactive Theme Switcher for Synthesis */}
                        <div className="grid grid-cols-2 gap-2">
                            {(['elegant-premium', 'modern-minimal', 'warm-classic', 'bold-contemporary'] as WebsiteThemeId[]).map((tId) => {
                                const t = WEBSITE_THEMES[tId];
                                const isCurrent = selectedTheme === tId || (tId === 'bold-contemporary' && (selectedTheme === 'midnight' || selectedTheme === 'midnight-pro'));
                                return (
                                    <button
                                        key={tId}
                                        type="button"
                                        onClick={() => setSelectedTheme(tId)}
                                        className={`flex flex-col text-left p-2.5 rounded-lg border transition-all text-xs ${
                                            isCurrent
                                                ? 'border-app-accent bg-app-accent-light/40 ring-1 ring-app-accent'
                                                : 'border-app-border hover:bg-app-elevated'
                                        }`}
                                    >
                                        <div className="flex items-center gap-1.5 mb-1.5">
                                            <span className="h-3 w-3 rounded-full border border-black/20" style={{ backgroundColor: t.bgCanvas }} />
                                            <span className="h-3 w-3 rounded-full border border-black/20" style={{ backgroundColor: t.accentPrimary }} />
                                            <span className="h-3 w-3 rounded-full border border-black/20" style={{ backgroundColor: t.textPrimary }} />
                                        </div>
                                        <span className="font-semibold text-app-primary truncate">{t.name}</span>
                                        <span className="text-[10px] text-app-muted truncate font-mono">{t.fontCategory.toUpperCase()}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Selected Theme Details */}
                        <div className="rounded-lg border border-app-border bg-app-elevated p-3 text-xs space-y-1.5">
                            <div className="flex items-center justify-between">
                                <span className="font-semibold text-app-primary">{currentThemeTokens.name}</span>
                                <span className="text-[10px] font-mono text-app-muted">{currentThemeTokens.radiusButton}</span>
                            </div>
                            <p className="text-[11px] text-app-secondary leading-relaxed">
                                {currentThemeTokens.description}
                            </p>
                        </div>
                    </div>

                    {/* Evidence Library */}
                    <div className="rounded-xl border border-app-border bg-app-surface shadow-sm overflow-hidden">
                        <div className="border-b border-app-border-subtle p-5 flex items-center justify-between">
                            <div>
                                <h3 className="text-base font-semibold text-app-primary">
                                    Evidence library
                                </h3>
                                <p className="text-xs text-app-secondary">The verified sources behind the website</p>
                            </div>
                            <span className="rounded bg-app-elevated px-2 py-0.5 text-xs font-medium text-app-secondary">
                                {displaySources.length} sources
                            </span>
                        </div>

                        <div className="divide-y divide-app-border-subtle">
                            {displaySources.map((s, idx) => (
                                <div key={idx} className="p-4">
                                    <div className="flex items-start gap-3">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-app-border bg-app-elevated text-app-accent">
                                            <Icon name={s.kind === 'doc' ? 'file' : 'globe'} className="h-4 w-4" />
                                        </span>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-semibold text-app-primary truncate">
                                                {s.name}
                                            </p>
                                            <p className="text-[11px] text-app-secondary">{s.detail}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                                s.status === 'Verified' ? 'bg-app-success-bg text-app-success' : 'bg-app-warning-bg text-app-warning'
                                            }`}>
                                                {s.status}
                                            </span>
                                            {s.isUploaded && s.id && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteEvidence(s.id as number)}
                                                    className="text-app-muted hover:text-red-500 text-xs px-1"
                                                    title="Remove source"
                                                >
                                                    ×
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="rounded-xl border border-app-border bg-app-elevated p-5 text-xs text-app-secondary leading-relaxed">
                        <p className="font-semibold text-app-primary mb-1">VerityWeb Grounding Guarantee</p>
                        Our synthesis engine never invents testimonials, fabricated customer quotes, prices, awards, or fake accreditations. Missing information is either requested or omitted.
                    </div>
                </aside>
            </div>
        </AppLayout>
    );
}
