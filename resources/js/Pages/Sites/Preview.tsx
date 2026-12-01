import React, { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import PublicSiteView, { ProjectData } from '@/Components/PublicSiteView';
import { getThemeTokens } from '@/types/theme';

interface FeedbackItem {
    id: string;
    author: string;
    message: string;
    status: string;
    created_at: string;
}

interface PreviewProps {
    project: ProjectData;
    previewToken: string;
    approvalStatus: 'pending' | 'changes_requested' | 'approved' | string;
    feedbackList: FeedbackItem[];
}

export default function Preview({ project, previewToken, approvalStatus, feedbackList }: PreviewProps) {
    const tokens = getThemeTokens(project.theme_settings?.theme);
    const [showRevisionForm, setShowRevisionForm] = useState(false);
    const [author, setAuthor] = useState('');
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        document.documentElement.removeAttribute('data-theme');
        document.documentElement.setAttribute('data-customer-site', 'true');
        document.body.style.backgroundColor = tokens.bgCanvas;
        return () => {
            document.documentElement.removeAttribute('data-customer-site');
            document.body.style.backgroundColor = '';
        };
    }, [tokens.bgCanvas]);

    const handleSubmitRevision = (e: React.FormEvent) => {
        e.preventDefault();
        if (!message.trim() || submitting) return;
        setSubmitting(true);
        router.post(
            route('sites.preview.feedback', previewToken),
            { author: author.trim() || 'Client', message: message.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setMessage('');
                    setShowRevisionForm(false);
                    setSubmitting(false);
                },
                onError: () => setSubmitting(false),
            }
        );
    };

    const handleApprove = () => {
        if (submitting) return;
        setSubmitting(true);
        router.post(
            route('sites.preview.approve', previewToken),
            { author: author.trim() || 'Client' },
            {
                preserveScroll: true,
                onFinish: () => setSubmitting(false),
            }
        );
    };

    return (
        <>
            <Head title={`Draft Preview — ${project.name}`}>
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            {/* Client Review & Approval Bar */}
            <div className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/95 backdrop-blur px-4 py-3 text-slate-100 shadow-lg">
                <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 border border-amber-500/30">
                            Client Draft Preview
                        </span>
                        <span className="text-xs font-semibold text-white">{project.name}</span>
                        <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                approvalStatus === 'approved'
                                    ? 'bg-emerald-900/80 text-emerald-200'
                                    : approvalStatus === 'changes_requested'
                                        ? 'bg-amber-900/80 text-amber-200'
                                        : 'bg-slate-800 text-slate-300'
                            }`}
                        >
                            {approvalStatus === 'approved'
                                ? 'Approved'
                                : approvalStatus === 'changes_requested'
                                    ? 'Revision Requested'
                                    : 'Awaiting Review'}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setShowRevisionForm(!showRevisionForm)}
                            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                        >
                            Request Changes
                        </button>
                        {approvalStatus !== 'approved' && (
                            <button
                                type="button"
                                onClick={handleApprove}
                                disabled={submitting}
                                className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                            >
                                {submitting ? 'Submitting…' : 'Approve Final Website'}
                            </button>
                        )}
                    </div>
                </div>

                {showRevisionForm && (
                    <form onSubmit={handleSubmitRevision} className="mx-auto max-w-6xl mt-3 pt-3 border-t border-slate-800 space-y-2">
                        <div className="grid gap-2 sm:grid-cols-[200px_1fr_auto]">
                            <input
                                type="text"
                                value={author}
                                onChange={(e) => setAuthor(e.target.value)}
                                placeholder="Your name (optional)"
                                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                            />
                            <input
                                type="text"
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Describe the changes you'd like (e.g. update phone number, swap hero photo)..."
                                required
                                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                            />
                            <button
                                type="submit"
                                disabled={submitting || !message.trim()}
                                className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-500 disabled:opacity-50"
                            >
                                Send Request
                            </button>
                        </div>
                        {feedbackList.length > 0 && (
                            <div className="text-[11px] text-slate-400">
                                Latest note: “{feedbackList[feedbackList.length - 1].message}” — {feedbackList[feedbackList.length - 1].author}
                            </div>
                        )}
                    </form>
                )}
            </div>

            <PublicSiteView project={project} />
        </>
    );
}
