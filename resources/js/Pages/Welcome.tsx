import React, { useState, useEffect } from 'react';
import { PageProps } from '@/types';
import { Head, Link } from '@inertiajs/react';
import BrandLogo, { BrandSymbol } from '@/Components/BrandLogo';
import ThemeSwitcher from '@/Components/ThemeSwitcher';
import Icon from '@/Components/Icon';
import { WEBSITE_THEMES, WebsiteThemeId } from '@/types/theme';

export default function Welcome({ auth }: PageProps) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [activeThemePreview, setActiveThemePreview] = useState<WebsiteThemeId>('elegant-premium');
    const [mockupViewport, setMockupViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

    // Auto-detect mobile viewport for default mockup mode on small devices
    useEffect(() => {
        if (typeof window !== 'undefined' && window.innerWidth < 640) {
            setMockupViewport('mobile');
        }
    }, []);

    const currentTheme = WEBSITE_THEMES[activeThemePreview] || WEBSITE_THEMES['elegant-premium'];

    return (
        <div className="min-h-screen bg-app-bg text-app-primary flex flex-col font-sans transition-colors duration-200 antialiased selection:bg-blue-600 selection:text-white">
            <Head title="VerityWeb — AI Website Engine Grounded in Verified Truth" />

            {/* TOP NAVIGATION BAR */}
            <header className="sticky top-0 z-50 border-b border-app-border bg-app-surface/90 backdrop-blur-md">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-8 sm:py-3.5">
                    {/* Brand Logo */}
                    <Link href="/" className="flex items-center shrink-0" aria-label="VerityWeb Home">
                        <BrandLogo variant="horizontal" iconClassName="h-8 w-8" textClassName="text-xl sm:text-2xl" />
                    </Link>

                    {/* Desktop Navigation Links */}
                    <nav className="hidden md:flex items-center gap-7 text-xs font-semibold tracking-wide uppercase text-app-secondary">
                        <a href="#how-it-works" className="hover:text-app-primary transition-colors">How It Works</a>
                        <a href="#product-preview" className="hover:text-app-primary transition-colors">Studio Preview</a>
                        <a href="#features" className="hover:text-app-primary transition-colors">Capabilities</a>
                        <a href="#themes" className="hover:text-app-primary transition-colors">Design Themes</a>
                    </nav>

                    {/* Actions & Theme Switcher */}
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <ThemeSwitcher />

                        <div className="hidden sm:flex items-center gap-2">
                            {auth.user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-app-accent px-4 text-xs font-bold text-app-accent-text shadow-sm transition-all hover:bg-app-accent-hover hover:shadow"
                                >
                                    <span>Dashboard</span>
                                    <span>→</span>
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('login')}
                                        className="inline-flex h-9 items-center rounded-lg px-3.5 text-xs font-semibold text-app-secondary hover:text-app-primary transition-colors"
                                    >
                                        Sign In
                                    </Link>
                                    <Link
                                        href={route('register')}
                                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-app-accent px-4 text-xs font-bold text-app-accent-text shadow-sm transition-all hover:bg-app-accent-hover hover:shadow"
                                    >
                                        <span>Get Started</span>
                                        <span className="text-[10px]">↗</span>
                                    </Link>
                                </>
                            )}
                        </div>

                        {/* Mobile Hamburger Toggle */}
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-app-border bg-app-surface text-app-secondary hover:text-app-primary"
                            aria-label="Toggle navigation menu"
                        >
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                {mobileMenuOpen ? (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                ) : (
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                )}
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Mobile Dropdown Menu */}
                {mobileMenuOpen && (
                    <div className="md:hidden border-t border-app-border bg-app-surface px-5 py-4 space-y-3 shadow-lg animate-in fade-in duration-150">
                        <nav className="flex flex-col gap-2.5 text-sm font-medium text-app-secondary">
                            <a
                                href="#how-it-works"
                                onClick={() => setMobileMenuOpen(false)}
                                className="py-1 hover:text-app-primary"
                            >
                                How It Works
                            </a>
                            <a
                                href="#product-preview"
                                onClick={() => setMobileMenuOpen(false)}
                                className="py-1 hover:text-app-primary"
                            >
                                Studio Preview
                            </a>
                            <a
                                href="#features"
                                onClick={() => setMobileMenuOpen(false)}
                                className="py-1 hover:text-app-primary"
                            >
                                Capabilities
                            </a>
                            <a
                                href="#themes"
                                onClick={() => setMobileMenuOpen(false)}
                                className="py-1 hover:text-app-primary"
                            >
                                Design Themes
                            </a>
                        </nav>
                        <div className="pt-3 border-t border-app-border flex flex-col gap-2">
                            {auth.user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="flex h-10 items-center justify-center rounded-lg bg-app-accent text-xs font-bold text-app-accent-text shadow-sm"
                                >
                                    Go to Dashboard →
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('login')}
                                        className="flex h-10 items-center justify-center rounded-lg border border-app-border bg-app-elevated text-xs font-semibold text-app-primary"
                                    >
                                        Sign In
                                    </Link>
                                    <Link
                                        href={route('register')}
                                        className="flex h-10 items-center justify-center rounded-lg bg-app-accent text-xs font-bold text-app-accent-text shadow-sm"
                                    >
                                        Get Started Free
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </header>

            {/* HERO SECTION */}
            <main className="flex-1">
                <section className="relative overflow-hidden px-4 pt-14 pb-16 sm:px-8 sm:pt-20 sm:pb-24">
                    {/* Background Subtle Gradient Glow */}
                    <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-full max-w-4xl bg-gradient-to-b from-blue-500/10 via-indigo-500/5 to-transparent blur-3xl -z-10" />

                    <div className="mx-auto max-w-4xl text-center space-y-6">
                        {/* Status / Category Pill */}
                        <div className="inline-flex items-center gap-2 rounded-full border border-app-border bg-app-surface px-4 py-1.5 text-xs font-semibold text-app-secondary shadow-sm">
                            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span>Engine 2.0 · Ground-Truth AI Website Engine</span>
                        </div>

                        {/* Main Headline */}
                        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-app-primary leading-[1.15]">
                            From business documents to a{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 dark:from-blue-400 dark:via-indigo-300 dark:to-sky-400">
                                live, verified website
                            </span>
                        </h1>

                        {/* Subheadline */}
                        <p className="mx-auto max-w-2xl text-base sm:text-lg leading-relaxed text-app-secondary">
                            VerityWeb ingests your real PDFs, brochures, and notes, extracts authentic embedded imagery,
                            strictly prevents AI hallucinations, and generates complete, design-token-driven business websites.
                        </p>

                        {/* Primary Call-to-Actions */}
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                            <Link
                                href={auth.user ? route('projects.create') : route('register')}
                                className="w-full sm:w-auto inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-app-accent px-8 text-sm font-bold text-app-accent-text shadow-lg shadow-blue-500/10 transition-all hover:bg-app-accent-hover hover:scale-[1.01]"
                            >
                                <BrandSymbol className="h-5 w-5" themeMode="dark" />
                                <span>Create Verified Website</span>
                            </Link>

                            <a
                                href="#product-preview"
                                className="w-full sm:w-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-app-border bg-app-surface px-6 text-sm font-semibold text-app-primary shadow-sm transition hover:bg-app-elevated"
                            >
                                <span>Explore Studio Editor</span>
                                <span>↓</span>
                            </a>
                        </div>

                        {/* Value Pillars Badges */}
                        <div className="pt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-app-muted">
                            <div className="flex items-center gap-1.5">
                                <span className="text-emerald-500 font-bold">✓</span>
                                <span>PDF Raster Image Extraction</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="text-emerald-500 font-bold">✓</span>
                                <span>Zero Invented Claims</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="text-emerald-500 font-bold">✓</span>
                                <span>4 Design Token Themes</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="text-emerald-500 font-bold">✓</span>
                                <span>One-Click Live Publishing</span>
                            </div>
                        </div>
                    </div>

                    {/* PRODUCT PREVIEW CENTERPIECE */}
                    <div id="product-preview" className="mx-auto mt-12 max-w-6xl scroll-mt-20">
                        {/* Interactive Viewport & Theme Controls Bar */}
                        <div className="mb-3 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
                                <span className="font-semibold text-app-primary text-xs shrink-0">Design Theme:</span>
                                <div className="inline-flex flex-wrap rounded-lg border border-app-border bg-app-surface p-1 gap-1">
                                    {(['elegant-premium', 'bold-contemporary', 'warm-classic', 'modern-minimal'] as WebsiteThemeId[]).map((tId) => (
                                        <button
                                            key={tId}
                                            type="button"
                                            onClick={() => setActiveThemePreview(tId)}
                                            className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${
                                                activeThemePreview === tId
                                                    ? 'bg-app-accent text-app-accent-text shadow-sm'
                                                    : 'text-app-secondary hover:text-app-primary'
                                            }`}
                                        >
                                            {WEBSITE_THEMES[tId].name}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center gap-2 self-end sm:self-auto">
                                <span className="text-app-muted font-mono hidden sm:inline">Mockup Viewport:</span>
                                <div className="inline-flex rounded-lg border border-app-border bg-app-surface p-1 gap-1">
                                    {(['desktop', 'tablet', 'mobile'] as const).map((mode) => (
                                        <button
                                            key={mode}
                                            type="button"
                                            onClick={() => setMockupViewport(mode)}
                                            className={`px-2.5 py-1 rounded capitalize text-xs font-medium transition ${
                                                mockupViewport === mode
                                                    ? 'bg-app-elevated font-bold text-app-primary border border-app-border shadow-sm'
                                                    : 'text-app-secondary hover:text-app-primary'
                                            }`}
                                        >
                                            {mode === 'desktop' ? '🖥️ Desktop' : mode === 'tablet' ? '📱 Tablet' : '📲 Mobile'}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Studio Frame Card */}
                        <div className="rounded-2xl border border-app-border bg-app-surface shadow-2xl overflow-hidden ring-1 ring-black/5 dark:ring-white/5">
                            {/* Browser Header Bar */}
                            <div className="flex h-11 items-center justify-between border-b border-app-border bg-app-elevated px-4 text-xs">
                                <div className="flex items-center gap-2">
                                    <div className="flex gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
                                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                                    </div>
                                    <span className="hidden sm:inline font-mono text-[11px] text-app-muted ml-2">
                                        VerityWeb Studio Engine 2.0 · Illustrative Preview
                                    </span>
                                </div>

                                <div className="flex items-center gap-2 rounded-md border border-app-border bg-app-surface px-3 py-1 font-mono text-[11px] text-app-secondary truncate max-w-[200px] sm:max-w-md">
                                    <span className="text-emerald-500 font-bold">🔒</span>
                                    <span className="truncate">https://verityweb.onrender.com/sites/hotel-impression</span>
                                </div>

                                <div className="flex items-center gap-2 text-[10px] font-mono text-app-secondary font-semibold">
                                    <span className="hidden sm:inline text-app-muted">ILLUSTRATIVE DEMO</span>
                                    <span className="rounded bg-app-elevated px-1.5 py-0.5 border border-app-border text-app-accent font-bold">
                                        SAMPLE
                                    </span>
                                </div>
                            </div>

                            {/* Studio Workspace Simulation */}
                            <div className="flex flex-col lg:flex-row min-h-[460px] bg-app-bg/50">
                                {/* Left Mockup Sidebar: Extracted Evidence & Media */}
                                <div className="w-full lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-app-border bg-app-surface p-4 space-y-4 text-xs">
                                    <div className="flex items-center justify-between pb-2 border-b border-app-border">
                                        <span className="font-bold text-app-primary uppercase tracking-wider text-[10px]">
                                            Source Evidence & Media
                                        </span>
                                        <span className="rounded bg-app-elevated px-1.5 py-0.5 font-mono text-[10px] text-app-secondary">
                                            2 Sources
                                        </span>
                                    </div>

                                    {/* Document item */}
                                    <div className="p-2.5 rounded-lg border border-app-border bg-app-elevated space-y-1.5">
                                        <div className="flex items-center justify-between font-semibold text-app-primary">
                                            <span className="truncate">Sample_Hotel_Brochure.pdf</span>
                                            <span className="text-[10px] text-emerald-500 font-mono">Sample Source</span>
                                        </div>
                                        <p className="text-[11px] text-app-muted">14 verified facts · 4 raster images recovered</p>
                                    </div>

                                    {/* Extracted Images Strip */}
                                    <div className="space-y-1.5">
                                        <span className="text-[10px] font-semibold text-app-secondary uppercase tracking-wider">
                                            Extracted Photo Assets (4)
                                        </span>
                                        <div className="grid grid-cols-2 gap-1.5">
                                            <div className="relative h-16 rounded overflow-hidden border border-app-border bg-slate-900 group">
                                                <div className="h-full w-full bg-gradient-to-br from-amber-700/60 to-slate-800 flex items-center justify-center text-[10px] text-amber-200 font-semibold p-1 text-center">
                                                    Deluxe Room
                                                </div>
                                                <span className="absolute bottom-1 right-1 text-[8px] bg-black/70 text-white px-1 rounded">Hero</span>
                                            </div>
                                            <div className="relative h-16 rounded overflow-hidden border border-app-border bg-slate-900">
                                                <div className="h-full w-full bg-gradient-to-br from-slate-700 to-indigo-900 flex items-center justify-center text-[10px] text-slate-200 font-semibold p-1 text-center">
                                                    Lobby Lounge
                                                </div>
                                                <span className="absolute bottom-1 right-1 text-[8px] bg-black/70 text-white px-1 rounded">Gallery</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Verified Facts Summary */}
                                    <div className="space-y-1 pt-1">
                                        <span className="text-[10px] font-semibold text-app-secondary uppercase tracking-wider">
                                            Confirmed Fact Integrity
                                        </span>
                                        <div className="space-y-1 font-mono text-[10px] text-app-secondary">
                                            <div className="flex items-center justify-between">
                                                <span>Check-In Time:</span>
                                                <span className="font-bold text-app-primary">12:00 PM</span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span>Contact Phone:</span>
                                                <span className="font-bold text-app-primary">+91 94220 01122</span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span>Inventory Hallucination:</span>
                                                <span className="text-emerald-500 font-bold">0 detected</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Right Mockup Main Canvas: Generated Website Live Rendering */}
                                <div className="flex-1 p-4 sm:p-6 flex items-center justify-center overflow-x-hidden bg-slate-950/20">
                                    <div
                                        className={`public-site-root w-full transition-colors duration-150 rounded-xl overflow-hidden shadow-lg border border-black/10 dark:border-white/10 ${
                                            mockupViewport === 'mobile'
                                                ? 'max-w-[390px] rounded-[28px] border-4 border-slate-700'
                                                : mockupViewport === 'tablet'
                                                ? 'max-w-[680px]'
                                                : 'max-w-3xl'
                                        }`}
                                        style={{
                                            backgroundColor: currentTheme.bgCanvas,
                                            color: currentTheme.textPrimary,
                                            fontFamily: currentTheme.fontBody,
                                        }}
                                    >
                                        {/* Mockup Website Nav */}
                                        <div
                                            className="flex items-center justify-between px-5 py-3 border-b"
                                            style={{
                                                backgroundColor: currentTheme.bgSurface,
                                                borderColor: currentTheme.borderSubtle,
                                            }}
                                        >
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className="font-bold tracking-tight text-sm sm:text-base"
                                                    style={{ fontFamily: currentTheme.fontHeading }}
                                                >
                                                    Hotel Impression
                                                </span>
                                                <span
                                                    className="text-[9px] px-1.5 py-0.5 rounded uppercase font-semibold"
                                                    style={{
                                                        backgroundColor: currentTheme.accentSoft,
                                                        color: currentTheme.accentPrimary,
                                                    }}
                                                >
                                                    Lodging Deluxe
                                                </span>
                                            </div>

                                            {mockupViewport === 'mobile' ? (
                                                <div className="text-xs p-1 rounded border" style={{ borderColor: currentTheme.borderSubtle }}>
                                                    ☰
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="hidden sm:flex items-center gap-3 sm:gap-4 text-xs font-medium" style={{ color: currentTheme.textSecondary }}>
                                                        <span>Accommodations</span>
                                                        <span>Story</span>
                                                        <span>Location</span>
                                                        <span
                                                            className="px-2.5 py-1 text-xs font-semibold rounded-full shrink-0"
                                                            style={{
                                                                backgroundColor: currentTheme.accentPrimary,
                                                                color: currentTheme.accentText,
                                                            }}
                                                        >
                                                            Book Stay
                                                        </span>
                                                    </div>
                                                    <div className="sm:hidden text-xs p-1 rounded border" style={{ borderColor: currentTheme.borderSubtle }}>
                                                        ☰
                                                    </div>
                                                </>
                                            )}
                                        </div>

                                        {/* Mockup Hero Section */}
                                        <div className="p-6 sm:p-8 space-y-4">
                                            <div className="space-y-2">
                                                <span
                                                    className="inline-block text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 rounded"
                                                    style={{
                                                        backgroundColor: currentTheme.accentSoft,
                                                        color: currentTheme.accentPrimary,
                                                    }}
                                                >
                                                    Verified Heritage Lodging
                                                </span>
                                                <h2
                                                    className="text-2xl sm:text-3xl font-bold leading-tight"
                                                    style={{ fontFamily: currentTheme.fontHeading }}
                                                >
                                                    Refined Hospitality Grounded in Authentic Service
                                                </h2>
                                                <p
                                                    className="text-xs sm:text-sm leading-relaxed max-w-xl"
                                                    style={{ color: currentTheme.textSecondary }}
                                                >
                                                    Experience comfortable air-conditioned executive suites and attentive concierge care situated in the city center.
                                                </p>
                                            </div>

                                            {/* Mockup Hero CTAs */}
                                            <div className="flex items-center gap-3 pt-1">
                                                <button
                                                    type="button"
                                                    className="px-4 py-2 text-xs font-bold rounded-lg shadow-sm"
                                                    style={{
                                                        backgroundColor: currentTheme.accentPrimary,
                                                        color: currentTheme.accentText,
                                                    }}
                                                >
                                                    View Accommodations →
                                                </button>
                                                <button
                                                    type="button"
                                                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border"
                                                    style={{
                                                        backgroundColor: currentTheme.bgSurface,
                                                        color: currentTheme.textPrimary,
                                                        borderColor: currentTheme.borderSubtle,
                                                    }}
                                                >
                                                    Direct Contact
                                                </button>
                                            </div>

                                            {/* Mockup Room Cards Grid */}
                                            <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div
                                                    className="p-3.5 rounded-xl border space-y-2"
                                                    style={{
                                                        backgroundColor: currentTheme.bgSurface,
                                                        borderColor: currentTheme.borderSubtle,
                                                    }}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span className="font-bold text-xs">Deluxe King Suite</span>
                                                        <span className="text-[10px] font-mono font-bold" style={{ color: currentTheme.accentPrimary }}>
                                                            Verified
                                                        </span>
                                                    </div>
                                                    <p className="text-[11px] leading-snug" style={{ color: currentTheme.textSecondary }}>
                                                        Spacious master layout, climate control, complimentary fiber Wi-Fi.
                                                    </p>
                                                </div>

                                                <div
                                                    className="p-3.5 rounded-xl border space-y-2"
                                                    style={{
                                                        backgroundColor: currentTheme.bgSurface,
                                                        borderColor: currentTheme.borderSubtle,
                                                    }}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span className="font-bold text-xs">Executive Double</span>
                                                        <span className="text-[10px] font-mono font-bold" style={{ color: currentTheme.accentPrimary }}>
                                                            Verified
                                                        </span>
                                                    </div>
                                                    <p className="text-[11px] leading-snug" style={{ color: currentTheme.textSecondary }}>
                                                        Twin executive bedding, direct elevator access, dedicated work desk.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* HOW IT WORKS SECTION */}
                <section id="how-it-works" className="border-t border-app-border bg-app-surface py-20 px-4 sm:px-8 scroll-mt-16">
                    <div className="mx-auto max-w-6xl space-y-12">
                        <div className="text-center space-y-3 max-w-2xl mx-auto">
                            <span className="text-xs font-bold tracking-widest uppercase text-app-accent">
                                Workflow Architecture
                            </span>
                            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-app-primary">
                                Four steps from raw source to live website
                            </h2>
                            <p className="text-sm sm:text-base text-app-secondary">
                                No generic prompt templates. VerityWeb reads concrete evidence and builds an authentic web presence.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {/* Step 1 */}
                            <div className="p-6 rounded-2xl border border-app-border bg-app-bg space-y-3 relative group hover:border-app-accent/50 transition-colors">
                                <span className="font-mono text-3xl font-extrabold text-app-accent/40 group-hover:text-app-accent transition-colors">
                                    01
                                </span>
                                <h3 className="text-base font-bold text-app-primary">Upload Business Sources</h3>
                                <p className="text-xs leading-relaxed text-app-secondary">
                                    Provide your real PDF brochures, catalogues, rate cards, or intake facts. VerityWeb inspects the underlying data streams.
                                </p>
                            </div>

                            {/* Step 2 */}
                            <div className="p-6 rounded-2xl border border-app-border bg-app-bg space-y-3 relative group hover:border-app-accent/50 transition-colors">
                                <span className="font-mono text-3xl font-extrabold text-app-accent/40 group-hover:text-app-accent transition-colors">
                                    02
                                </span>
                                <h3 className="text-base font-bold text-app-primary">Extract Evidence & Images</h3>
                                <p className="text-xs leading-relaxed text-app-secondary">
                                    Embedded PDF photos are automatically extracted to your media library while facts are audited with strict anti-hallucination rules.
                                </p>
                            </div>

                            {/* Step 3 */}
                            <div className="p-6 rounded-2xl border border-app-border bg-app-bg space-y-3 relative group hover:border-app-accent/50 transition-colors">
                                <span className="font-mono text-3xl font-extrabold text-app-accent/40 group-hover:text-app-accent transition-colors">
                                    03
                                </span>
                                <h3 className="text-base font-bold text-app-primary">Studio Customization</h3>
                                <p className="text-xs leading-relaxed text-app-secondary">
                                    Tailor your sections, switch between 4 design token themes, reorder blocks, and inspect realistic mobile, tablet, and desktop viewports.
                                </p>
                            </div>

                            {/* Step 4 */}
                            <div className="p-6 rounded-2xl border border-app-border bg-app-bg space-y-3 relative group hover:border-app-accent/50 transition-colors">
                                <span className="font-mono text-3xl font-extrabold text-app-accent/40 group-hover:text-app-accent transition-colors">
                                    04
                                </span>
                                <h3 className="text-base font-bold text-app-primary">Publish & Host Instantly</h3>
                                <p className="text-xs leading-relaxed text-app-secondary">
                                    One-click publish generates a fast, SEO-friendly live public website with secure asset serving and complete multi-device responsiveness.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* CORE ENGINE CAPABILITIES */}
                <section id="features" className="border-t border-app-border bg-app-bg py-20 px-4 sm:px-8 scroll-mt-16">
                    <div className="mx-auto max-w-6xl space-y-12">
                        <div className="text-center space-y-3 max-w-2xl mx-auto">
                            <span className="text-xs font-bold tracking-widest uppercase text-app-accent">
                                Platform Capabilities
                            </span>
                            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-app-primary">
                                Engineered for truth, precision, and design rigor
                            </h2>
                            <p className="text-sm sm:text-base text-app-secondary">
                                Every capability is built to eliminate boilerplate generation and deliver websites real businesses can proudly share.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {/* Feature 1 */}
                            <div className="p-6 rounded-2xl border border-app-border bg-app-surface space-y-3">
                                <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                                    <Icon name="file" className="h-5 w-5" />
                                </div>
                                <h3 className="text-base font-bold text-app-primary">PDF Raster Image Extraction</h3>
                                <p className="text-xs leading-relaxed text-app-secondary">
                                    Unpacks authentic embedded DCTDecode photos from uploaded PDF brochures into durable project assets ready for hero and gallery placement.
                                </p>
                            </div>

                            {/* Feature 2 */}
                            <div className="p-6 rounded-2xl border border-app-border bg-app-surface space-y-3">
                                <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                                    <Icon name="shield" className="h-5 w-5" />
                                </div>
                                <h3 className="text-base font-bold text-app-primary">Anti-Hallucination Guardrails</h3>
                                <p className="text-xs leading-relaxed text-app-secondary">
                                    Strict factual integrity rules reject placeholder claims and unsupported facilities. Missing business details are left out rather than invented.
                                </p>
                            </div>

                            {/* Feature 3 */}
                            <div className="p-6 rounded-2xl border border-app-border bg-app-surface space-y-3">
                                <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                                    <Icon name="grid" className="h-5 w-5" />
                                </div>
                                <h3 className="text-base font-bold text-app-primary">Category-Aware Synthesis</h3>
                                <p className="text-xs leading-relaxed text-app-secondary">
                                    Tailored architectures for Lodging, Dining, Professional Services, and Retail—structuring appropriate accommodations, menus, hours, and policies.
                                </p>
                            </div>

                            {/* Feature 4 */}
                            <div className="p-6 rounded-2xl border border-app-border bg-app-surface space-y-3">
                                <div className="h-10 w-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                                    <Icon name="spark" className="h-5 w-5" />
                                </div>
                                <h3 className="text-base font-bold text-app-primary">4 Cohesive Design Token Themes</h3>
                                <p className="text-xs leading-relaxed text-app-secondary">
                                    Complete token systems pairing typefaces, surface palettes, button radii, and border accents. Switch themes seamlessly without visual degradation.
                                </p>
                            </div>

                            {/* Feature 5 */}
                            <div className="p-6 rounded-2xl border border-app-border bg-app-surface space-y-3">
                                <div className="h-10 w-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold">
                                    <Icon name="monitor" className="h-5 w-5" />
                                </div>
                                <h3 className="text-base font-bold text-app-primary">Realistic Multi-Device Preview</h3>
                                <p className="text-xs leading-relaxed text-app-secondary">
                                    Studio Editor accurately emulates Mobile (390px with drawer navigation), Tablet (768px), and Desktop (1240px) with zero horizontal overflow.
                                </p>
                            </div>

                            {/* Feature 6 */}
                            <div className="p-6 rounded-2xl border border-app-border bg-app-surface space-y-3">
                                <div className="h-10 w-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                                    <Icon name="globe" className="h-5 w-5" />
                                </div>
                                <h3 className="text-base font-bold text-app-primary">Instant Production Deployment</h3>
                                <p className="text-xs leading-relaxed text-app-secondary">
                                    Publish to high-performance public routes (/sites/[slug]) with owner-authorized asset privacy and ground-truth verification badges.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* THEMES SHOWCASE */}
                <section id="themes" className="border-t border-app-border bg-app-surface py-20 px-4 sm:px-8 scroll-mt-16">
                    <div className="mx-auto max-w-6xl space-y-12">
                        <div className="text-center space-y-3 max-w-2xl mx-auto">
                            <span className="text-xs font-bold tracking-widest uppercase text-app-accent">
                                Design Token System
                            </span>
                            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-app-primary">
                                Four distinctive themes, zero visual clashing
                            </h2>
                            <p className="text-sm sm:text-base text-app-secondary">
                                Themes are engineered token matrices ensuring colors, typography, and card components blend naturally.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                            {(['elegant-premium', 'bold-contemporary', 'warm-classic', 'modern-minimal'] as WebsiteThemeId[]).map((tId) => {
                                const t = WEBSITE_THEMES[tId];
                                const isSelected = activeThemePreview === tId;
                                return (
                                    <div
                                        key={tId}
                                        onClick={() => setActiveThemePreview(tId)}
                                        className={`cursor-pointer rounded-2xl border p-5 flex flex-col justify-between transition-all duration-200 ${
                                            isSelected
                                                ? 'border-app-accent ring-2 ring-app-accent/30 bg-app-elevated shadow-lg'
                                                : 'border-app-border bg-app-bg hover:border-app-accent/40'
                                        }`}
                                    >
                                        <div className="space-y-3">
                                            {/* Swatch dots */}
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="h-5 w-5 rounded-full border border-black/30 ring-1 ring-white/20 shadow-sm" style={{ backgroundColor: t.bgCanvas }} />
                                                    <span className="h-5 w-5 rounded-full border border-black/30 ring-1 ring-white/20 shadow-sm" style={{ backgroundColor: t.bgSurface }} />
                                                    <span className="h-5 w-5 rounded-full border border-black/30 ring-1 ring-white/20 shadow-sm" style={{ backgroundColor: t.accentPrimary }} />
                                                </div>
                                                <span className="text-[10px] font-mono uppercase font-semibold text-app-muted">
                                                    {t.fontCategory}
                                                </span>
                                            </div>

                                            <div>
                                                <h3 className="font-bold text-base text-app-primary">{t.name}</h3>
                                                <p className="text-xs text-app-accent font-medium">{t.tagline}</p>
                                            </div>

                                            <p className="text-xs leading-relaxed text-app-secondary line-clamp-3">
                                                {t.description}
                                            </p>
                                        </div>

                                        <div className="pt-4 mt-4 border-t border-app-border flex items-center justify-between text-xs">
                                            <span className="font-mono text-[10px] text-app-muted">{t.radiusButton}</span>
                                            <span className={`text-[11px] font-bold ${isSelected ? 'text-app-accent' : 'text-app-secondary'}`}>
                                                {isSelected ? '✓ Previewing' : 'Click to preview →'}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* FINAL CALL TO ACTION BANNER */}
                <section className="border-t border-app-border bg-gradient-to-b from-app-surface to-app-bg py-20 px-4 sm:px-8">
                    <div className="mx-auto max-w-4xl text-center rounded-3xl border border-app-border bg-app-surface p-8 sm:p-14 shadow-2xl space-y-6">
                        <BrandSymbol className="mx-auto h-12 w-12" />

                        <div className="space-y-2 max-w-2xl mx-auto">
                            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-app-primary">
                                Ready to build a website grounded in truth?
                            </h2>
                            <p className="text-sm sm:text-base text-app-secondary leading-relaxed">
                                Join business owners turning documents and catalogs into verified, cohesive websites ready for the real world.
                            </p>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                            <Link
                                href={auth.user ? route('projects.create') : route('register')}
                                className="w-full sm:w-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-app-accent px-8 text-sm font-bold text-app-accent-text shadow-lg shadow-blue-500/10 transition hover:bg-app-accent-hover hover:scale-[1.01]"
                            >
                                <span>Get Started Free</span>
                                <span>→</span>
                            </Link>

                            <Link
                                href={auth.user ? route('dashboard') : route('login')}
                                className="w-full sm:w-auto inline-flex min-h-12 items-center justify-center rounded-xl border border-app-border bg-app-elevated px-6 text-sm font-semibold text-app-primary shadow-sm transition hover:bg-app-surface"
                            >
                                <span>Existing Workspace Sign In</span>
                            </Link>
                        </div>

                        <p className="text-[11px] text-app-muted font-mono pt-2">
                            Engineered on Laravel 13 · React 18 · TypeScript · Inertia v2
                        </p>
                    </div>
                </section>
            </main>

            {/* PUBLIC FOOTER */}
            <footer className="border-t border-app-border bg-app-surface py-10 px-4 sm:px-8">
                <div className="mx-auto max-w-7xl flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-app-secondary">
                    <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                        <BrandLogo variant="horizontal" iconClassName="h-6 w-6" textClassName="text-lg" />
                        <span className="hidden sm:inline text-app-muted">|</span>
                        <span>Ground-truth verified AI website generation engine.</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-6 font-medium">
                        <a href="#how-it-works" className="hover:text-app-primary transition">How It Works</a>
                        <a href="#features" className="hover:text-app-primary transition">Capabilities</a>
                        <a href="#themes" className="hover:text-app-primary transition">Themes</a>
                        <Link href={route('login')} className="hover:text-app-primary transition">Sign In</Link>
                        <Link href={route('register')} className="hover:text-app-primary transition">Get Started</Link>
                    </div>

                    <div className="text-center md:text-right text-app-muted">
                        <p>© {new Date().getFullYear()} VerityWeb. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
