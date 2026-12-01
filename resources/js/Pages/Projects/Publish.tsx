import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Icon from '@/Components/Icon';
import Badge from '@/Components/Badge';
import Thumbnail from '@/Components/Thumbnail';
import { getThemeTokens } from '@/types/theme';

interface Project {
    id: number;
    name: string;
    city: string;
    category: string;
    slug: string;
    preview_token?: string | null;
    client_approval_status?: 'pending' | 'changes_requested' | 'approved' | string;
    client_feedback?: Array<{ id: string; author: string; message: string; status: string; created_at: string }>;
    package_tier?: 'starter' | 'business' | 'premium' | null;
    maintenance_status?: 'none' | 'active' | 'paused';
    is_published: boolean;
    status: string;
    kind: string;
    theme_settings?: {
        theme?: string;
        color?: string;
        font?: string;
        spacing?: number;
    } | null;
}

interface PublishProps {
    project: Project;
    readiness?: {
        truth_verified: boolean;
        hours_approved: boolean;
        responsive_reviewed: boolean;
        zero_conflicts: boolean;
        unreviewed_count: number;
    };
}

export default function Publish({ project, readiness }: PublishProps) {
    const [copied, setCopied] = useState(false);
    const [copiedPreview, setCopiedPreview] = useState(false);
    const { data, setData, post, processing, errors } = useForm({
        slug: project.slug,
    });

    const previewUrl = project.preview_token
        ? `${window.location.origin}/preview/${project.preview_token}`
        : null;

    const handleGeneratePreview = () => {
        router.post(route('projects.preview-link', project.id), {}, { preserveScroll: true });
    };

    const handleCopyPreview = () => {
        if (!previewUrl) return;
        navigator.clipboard?.writeText(previewUrl).then(() => {
            setCopiedPreview(true);
            setTimeout(() => setCopiedPreview(false), 3000);
        });
    };

    const handleDeliveryUpdate = (field: 'package_tier' | 'maintenance_status', value: string) => {
        router.patch(route('projects.update-delivery', project.id), { [field]: value || null }, { preserveScroll: true });
    };

    const websiteThemeTokens = getThemeTokens(project.theme_settings?.theme);

    const handlePublish = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('projects.publish-site', project.id));
    };

    const handleUnpublish = () => {
        if (confirm('Are you sure you want to unpublish this website?')) {
            post(route('projects.unpublish-site', project.id));
        }
    };

    const publicUrl = `${window.location.origin}/sites/${data.slug || project.slug}`;

    const handleCopy = () => {
        navigator.clipboard?.writeText(publicUrl).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 3000);
        });
    };

    return (
        <AppLayout title="Publish website" breadcrumb="Publish">
            <Head title={`Publish - ${project.name}`} />

            <div className="mx-auto max-w-4xl">
                <div className="grid gap-8 lg:grid-cols-[1.1fr_1.3fr] items-start">
                    {/* Left: Project Card & Preview */}
                    <div className="rounded-xl border border-app-border bg-app-surface shadow-sm overflow-hidden">
                        <Thumbnail kind={project.kind || 'general'} name={project.name} large />
                        <div className="p-6">
                            <div className="flex items-center justify-between">
                                <h2 className="text-xl font-semibold text-app-primary">{project.name}</h2>
                                <Badge status={project.is_published ? 'Published' : 'Draft'} />
                            </div>
                            <p className="mt-1 text-xs text-app-secondary">
                                {project.category} · {project.city}
                            </p>

                            {/* Active Customer Website Design Theme */}
                            <div className="mt-4 rounded-lg bg-app-elevated p-3 border border-app-border">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-app-secondary">
                                    Website Design Theme
                                </div>
                                <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-app-primary">
                                    <span
                                        className="h-2.5 w-2.5 rounded-full ring-1 ring-app-border flex-shrink-0"
                                        style={{ backgroundColor: websiteThemeTokens.accentPrimary }}
                                    />
                                    <span>{websiteThemeTokens.name}</span>
                                    <span className="text-app-secondary font-normal truncate">
                                        · {websiteThemeTokens.tagline}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-6 flex gap-3">
                                <Link
                                    href={route('projects.editor', project.id)}
                                    className="flex-1 inline-flex min-h-11 items-center justify-center rounded-lg border border-app-border bg-app-surface px-4 text-xs font-semibold text-app-primary hover:bg-app-elevated transition-colors"
                                >
                                    ← Back to editor
                                </Link>
                                {project.is_published && (
                                    <a
                                        href={route('sites.show', project.slug)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-app-accent-light px-4 text-xs font-semibold text-app-accent hover:opacity-90 transition-opacity"
                                    >
                                        Live site
                                        <Icon name="external" className="h-3.5 w-3.5" />
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right: Publishing Checklist & Slug Settings */}
                    <div className="rounded-xl border border-app-border bg-app-surface p-6 sm:p-8 shadow-sm space-y-6">
                        <div>
                            <h3 className="text-2xl font-semibold tracking-tight text-app-primary">
                                {project.is_published ? 'Your website is live.' : 'Ready to publish'}
                            </h3>
                            <p className="mt-1 text-xs text-app-secondary leading-relaxed">
                                {project.is_published
                                    ? 'Your public website is accessible to visitors. Any new edits in the builder remain in draft until you republish.'
                                    : 'Review your pre-flight checklist and choose your public URL address to go live.'}
                            </p>
                        </div>

                        {/* Pre-Flight Checklist */}
                        <div className="space-y-3 rounded-lg bg-app-elevated p-4 border border-app-border">
                            {[
                                {
                                    label: 'Truth-First Grounding verified',
                                    pass: readiness ? readiness.truth_verified : true,
                                },
                                {
                                    label: 'Contact information & hours approved',
                                    pass: readiness ? readiness.hours_approved : true,
                                    note: readiness && !readiness.hours_approved ? '(Operating hours not yet confirmed)' : undefined,
                                },
                                {
                                    label: 'Responsive layout reviewed',
                                    pass: readiness ? readiness.responsive_reviewed : true,
                                },
                                {
                                    label: 'Zero unresolved factual conflicts',
                                    pass: readiness ? readiness.zero_conflicts : true,
                                    note: readiness && !readiness.zero_conflicts ? '(Has unresolved conflicts)' : undefined,
                                },
                            ].map((item) => (
                                <div key={item.label} className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2.5 text-app-primary">
                                        <span
                                            className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                                                item.pass
                                                    ? 'bg-app-success-bg text-app-success'
                                                    : 'bg-app-warning-bg text-app-warning'
                                            }`}
                                        >
                                            {item.pass ? '✓' : '!'}
                                        </span>
                                        <span>{item.label}</span>
                                    </div>
                                    {item.note && (
                                        <span className="text-[11px] font-medium text-app-warning">
                                            {item.note}
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Slug Form */}
                        <form onSubmit={handlePublish} className="space-y-5">
                            <div>
                                <label className="block text-xs font-semibold uppercase tracking-wider text-app-secondary">
                                    Website web address (Slug)
                                </label>
                                <div className="mt-2 flex items-center rounded-lg border border-app-border bg-app-elevated px-3 focus-within:ring-2 focus-within:ring-app-accent focus-within:border-transparent">
                                    <span className="text-xs text-app-secondary select-none">
                                        {window.location.host}/sites/
                                    </span>
                                    <input
                                        type="text"
                                        value={data.slug}
                                        onChange={(e) =>
                                            setData(
                                                'slug',
                                                e.target.value
                                                    .toLowerCase()
                                                    .replace(/[^a-z0-9-]/g, '')
                                            )
                                        }
                                        className="min-h-11 flex-1 border-0 bg-transparent px-1 text-xs text-app-primary outline-none font-medium focus:ring-0"
                                        required
                                    />
                                </div>
                                {errors.slug && (
                                    <p className="mt-1.5 text-xs text-red-500">{errors.slug}</p>
                                )}
                            </div>

                            {project.is_published ? (
                                <div className="space-y-3 pt-2">
                                    <div className="flex gap-2">
                                        <a
                                            href={route('sites.show', project.slug)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-app-accent px-4 text-xs font-semibold text-app-accent-text shadow-sm hover:opacity-90 transition-opacity"
                                        >
                                            View public website
                                            <Icon name="external" className="h-3.5 w-3.5" />
                                        </a>

                                        <button
                                            type="button"
                                            onClick={handleCopy}
                                            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-app-border bg-app-surface px-4 text-xs font-medium text-app-primary hover:bg-app-elevated transition-colors"
                                        >
                                            {copied ? 'Copied!' : 'Copy link'}
                                        </button>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleUnpublish}
                                        className="w-full text-center text-xs text-red-500 hover:text-red-400 hover:underline pt-2 font-medium"
                                    >
                                        Unpublish website (Set back to draft)
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="submit"
                                    disabled={processing || !data.slug.trim()}
                                    className="w-full inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-app-accent px-5 text-sm font-semibold text-app-accent-text shadow-sm hover:opacity-90 disabled:opacity-50 transition-opacity"
                                >
                                    Publish website now
                                    <Icon name="external" className="h-4 w-4" />
                                </button>
                            )}
                        </form>

                        {/* Client Draft Preview, Approval & Delivery Tracking */}
                        <div className="pt-5 border-t border-app-border space-y-4">
                            <div className="flex items-center justify-between">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-app-secondary">
                                    Client Review & Delivery
                                </h4>
                                <span
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                        project.client_approval_status === 'approved'
                                            ? 'bg-app-success-bg text-app-success'
                                            : project.client_approval_status === 'changes_requested'
                                                ? 'bg-app-warning-bg text-app-warning'
                                                : 'bg-app-elevated text-app-secondary'
                                    }`}
                                >
                                    {project.client_approval_status === 'approved'
                                        ? 'Client Approved'
                                        : project.client_approval_status === 'changes_requested'
                                            ? 'Changes Requested'
                                            : 'Pending Review'}
                                </span>
                            </div>

                            {previewUrl ? (
                                <div className="flex gap-2">
                                    <a
                                        href={previewUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex-1 truncate rounded-lg border border-app-border bg-app-elevated px-3 py-2 text-xs text-app-primary hover:underline"
                                    >
                                        {previewUrl}
                                    </a>
                                    <button
                                        type="button"
                                        onClick={handleCopyPreview}
                                        className="rounded-lg border border-app-border bg-app-surface px-3 py-2 text-xs font-medium text-app-primary hover:bg-app-elevated"
                                    >
                                        {copiedPreview ? 'Copied!' : 'Copy Preview'}
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleGeneratePreview}
                                    className="w-full rounded-lg border border-app-border bg-app-elevated px-4 py-2.5 text-xs font-semibold text-app-primary hover:bg-app-surface"
                                >
                                    Generate Client Draft Preview Link
                                </button>
                            )}

                            {project.client_feedback && project.client_feedback.length > 0 && (
                                <div className="space-y-1.5 rounded-lg bg-app-elevated p-3 border border-app-border max-h-32 overflow-y-auto">
                                    {project.client_feedback.slice(-3).map((fb) => (
                                        <div key={fb.id} className="text-[11px] text-app-primary">
                                            <span className="font-semibold">{fb.author}:</span> {fb.message}
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] font-semibold text-app-secondary mb-1">
                                        Package Tier
                                    </label>
                                    <select
                                        value={project.package_tier || ''}
                                        onChange={(e) => handleDeliveryUpdate('package_tier', e.target.value)}
                                        className="w-full rounded-lg border border-app-border bg-app-elevated px-2.5 py-2 text-xs text-app-primary"
                                    >
                                        <option value="">Unassigned</option>
                                        <option value="starter">Starter (₹4,999)</option>
                                        <option value="business">Business (₹8,999)</option>
                                        <option value="premium">Premium (₹14,999+)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-app-secondary mb-1">
                                        Maintenance
                                    </label>
                                    <select
                                        value={project.maintenance_status || 'none'}
                                        onChange={(e) => handleDeliveryUpdate('maintenance_status', e.target.value)}
                                        className="w-full rounded-lg border border-app-border bg-app-elevated px-2.5 py-2 text-xs text-app-primary"
                                    >
                                        <option value="none">None</option>
                                        <option value="active">Active Care Plan</option>
                                        <option value="paused">Paused</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
