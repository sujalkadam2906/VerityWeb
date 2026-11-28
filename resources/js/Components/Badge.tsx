import React from 'react';

interface BadgeProps {
    status: string;
}

export default function Badge({ status }: BadgeProps) {
    const isSuccess = status === 'published' || status === 'Published' || status === 'verified' || status === 'Verified';
    const isWarning = status === 'needs_review' || status === 'Needs review';

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium border ${
                isSuccess
                    ? 'bg-app-success-bg text-app-success border-app-success/20'
                    : isWarning
                    ? 'bg-app-warning-bg text-app-warning border-app-warning/20'
                    : 'bg-app-elevated text-app-secondary border-app-border'
            }`}
        >
            <span
                className={`h-1.5 w-1.5 rounded-full ${
                    isSuccess ? 'bg-app-success' : isWarning ? 'bg-app-warning' : 'bg-app-muted'
                }`}
            />
            {status === 'needs_review' ? 'Needs review' : status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
    );
}
