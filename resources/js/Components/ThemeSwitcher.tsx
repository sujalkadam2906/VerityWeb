import React, { useState, useRef, useEffect } from 'react';
import { useTheme, Theme, THEMES } from '@/hooks/useTheme';

export default function ThemeSwitcher({ className = '' }: { className?: string }) {
    const { theme, setTheme } = useTheme();
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Close on Escape key
    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        }
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, []);

    const currentTheme = THEMES.find((t) => t.id === theme) || THEMES[0];

    const getThemeIcon = (themeId: Theme) => {
        switch (themeId) {
            case 'midnight-pro':
                return (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                    </svg>
                );
            case 'ivory-prestige':
                return (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                );
            case 'executive-light':
            default:
                return (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                );
        }
    };

    return (
        <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                aria-haspopup="true"
                aria-label={`Current theme: ${currentTheme.name}. Click to switch theme.`}
                className="inline-flex items-center gap-2 rounded-lg border border-app-border bg-app-surface px-3 py-1.5 text-xs font-medium text-app-primary shadow-sm transition-all hover:bg-app-elevated focus:outline-none focus:ring-2 focus:ring-app-accent"
            >
                <span className="text-app-accent">{getThemeIcon(currentTheme.id)}</span>
                <span className="hidden sm:inline font-semibold text-app-primary">{currentTheme.name}</span>
                <svg className="h-3 w-3 text-app-muted opacity-70" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
            </button>

            {isOpen && (
                <div
                    role="menu"
                    aria-orientation="vertical"
                    className="absolute right-0 z-50 mt-2 w-64 origin-top-right rounded-xl border border-app-border bg-app-surface p-2 shadow-xl ring-1 ring-black/5 focus:outline-none animate-in fade-in zoom-in-95 duration-100"
                >
                    <div className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-app-muted">
                        Select Workspace Theme
                    </div>
                    <div className="space-y-1">
                        {THEMES.map((t) => {
                            const isSelected = t.id === theme;
                            return (
                                <button
                                    key={t.id}
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                        setTheme(t.id);
                                        setIsOpen(false);
                                    }}
                                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-all ${
                                        isSelected
                                            ? 'bg-app-accent-light font-semibold text-app-accent'
                                            : 'text-app-primary hover:bg-app-elevated'
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        {/* Color swatch circles */}
                                        <div
                                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border shadow-xs"
                                            style={{ backgroundColor: t.preview.surface, borderColor: t.preview.border }}
                                        >
                                            <div
                                                className="h-2.5 w-2.5 rounded-full"
                                                style={{ backgroundColor: t.preview.accent }}
                                            />
                                        </div>
                                        <div>
                                            <div className="font-medium text-app-primary">{t.name}</div>
                                            <div className="text-[10px] text-app-muted">{t.tagline}</div>
                                        </div>
                                    </div>
                                    {isSelected && (
                                        <svg className="h-4 w-4 text-app-accent shrink-0" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                        </svg>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
