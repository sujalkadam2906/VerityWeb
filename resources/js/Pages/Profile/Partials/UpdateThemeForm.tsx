import React from 'react';
import { useTheme, THEMES, Theme } from '@/hooks/useTheme';

export default function UpdateThemeForm({ className = '' }: { className?: string }) {
    const { theme, setTheme } = useTheme();

    return (
        <section className={className}>
            <header>
                <h2 className="text-lg font-semibold text-app-primary">
                    Appearance & Workspace Theme
                </h2>
                <p className="mt-1 text-sm text-app-secondary">
                    Choose a tailored aesthetic for your dashboard and editor workspace. Your preference is saved locally and applies instantly without reloading.
                </p>
            </header>

            <div className="mt-6 grid gap-6 sm:grid-cols-3">
                {THEMES.map((t) => {
                    const isSelected = t.id === theme;

                    return (
                        <div
                            key={t.id}
                            onClick={() => setTheme(t.id)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setTheme(t.id);
                                }
                            }}
                            className={`group relative flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-app-accent ${
                                isSelected
                                    ? 'border-app-accent shadow-md ring-1 ring-app-accent'
                                    : 'border-app-border hover:border-app-muted hover:shadow-sm'
                            }`}
                            style={{ backgroundColor: t.preview.surface }}
                        >
                            {/* Miniature Interface Mockup */}
                            <div
                                className="mb-4 h-28 w-full overflow-hidden rounded-lg border p-2.5 transition-transform group-hover:scale-[1.01]"
                                style={{
                                    backgroundColor: t.preview.bg,
                                    borderColor: t.preview.border,
                                }}
                            >
                                {/* Mini Header */}
                                <div
                                    className="mb-2 flex h-5 items-center justify-between rounded px-2"
                                    style={{
                                        backgroundColor: t.preview.surface,
                                        border: `1px solid ${t.preview.border}`,
                                    }}
                                >
                                    <div
                                        className="h-2 w-10 rounded-full"
                                        style={{ backgroundColor: t.preview.accent }}
                                    />
                                    <div
                                        className="h-1.5 w-6 rounded-full"
                                        style={{ backgroundColor: t.preview.border }}
                                    />
                                </div>

                                {/* Mini Body Layout */}
                                <div className="flex gap-2">
                                    {/* Mini Sidebar */}
                                    <div
                                        className="h-14 w-8 rounded p-1 space-y-1"
                                        style={{
                                            backgroundColor: t.preview.surface,
                                            border: `1px solid ${t.preview.border}`,
                                        }}
                                    >
                                        <div className="h-1.5 w-full rounded-sm" style={{ backgroundColor: t.preview.accent }} />
                                        <div className="h-1.5 w-3/4 rounded-sm opacity-40" style={{ backgroundColor: t.preview.text }} />
                                        <div className="h-1.5 w-1/2 rounded-sm opacity-40" style={{ backgroundColor: t.preview.text }} />
                                    </div>

                                    {/* Mini Content Card */}
                                    <div
                                        className="flex-1 rounded p-2 flex flex-col justify-between"
                                        style={{
                                            backgroundColor: t.preview.surface,
                                            border: `1px solid ${t.preview.border}`,
                                        }}
                                    >
                                        <div className="space-y-1">
                                            <div
                                                className="h-2 w-16 rounded-sm font-semibold"
                                                style={{ backgroundColor: t.preview.text }}
                                            />
                                            <div
                                                className="h-1.5 w-full rounded-sm opacity-50"
                                                style={{ backgroundColor: t.preview.text }}
                                            />
                                        </div>
                                        <div
                                            className="h-3 w-12 rounded self-end"
                                            style={{ backgroundColor: t.preview.accent }}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Theme Details & Radio */}
                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <span
                                        className="font-semibold text-sm"
                                        style={{ color: t.preview.text }}
                                    >
                                        {t.name}
                                    </span>
                                    <div
                                        className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                                            isSelected
                                                ? 'border-app-accent bg-app-accent'
                                                : 'border-app-border'
                                        }`}
                                    >
                                        {isSelected && (
                                            <div className="h-1.5 w-1.5 rounded-full bg-white" />
                                        )}
                                    </div>
                                </div>
                                <p
                                    className="text-xs line-clamp-2 leading-relaxed opacity-75"
                                    style={{ color: t.preview.text }}
                                >
                                    {t.description}
                                </p>
                            </div>

                            {isSelected && (
                                <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-app-accent">
                                    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                    Active theme
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
