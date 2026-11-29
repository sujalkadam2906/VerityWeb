import React from 'react';

export interface BrandLogoProps {
    /**
     * 'horizontal': Symbol + "VerityWeb" wordmark
     * 'symbol': Icon symbol only
     */
    variant?: 'horizontal' | 'symbol';
    /**
     * 'auto': Adapts dynamically to app theme via CSS variables
     * 'light': Explicit styling for light backgrounds
     * 'dark': Explicit styling for dark backgrounds
     */
    themeMode?: 'auto' | 'light' | 'dark';
    className?: string;
    iconClassName?: string;
    textClassName?: string;
}

/**
 * Geometric V-inspired symbol representing verification, clarity, trust, and website creation.
 * Consists of a midnight-navy geometric foundation wing and an electric-blue verification tick facet.
 */
export function BrandSymbol({
    themeMode = 'auto',
    className = 'h-8 w-8',
}: {
    themeMode?: 'auto' | 'light' | 'dark';
    className?: string;
}) {
    // Dynamic color assignments
    const navyColor = themeMode === 'dark' ? '#F8FAFC' : themeMode === 'light' ? '#0F172A' : 'currentColor';
    const blueColor = themeMode === 'dark' ? '#60A5FA' : '#2563EB';
    const cyanFacet = themeMode === 'dark' ? '#93C5FD' : '#3B82F6';

    return (
        <svg
            viewBox="0 0 44 44"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={`shrink-0 ${className}`}
            aria-hidden="true"
        >
            <defs>
                <linearGradient id="vw_blue_grad" x1="16" y1="36" x2="38" y2="8" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor={blueColor} />
                    <stop offset="100%" stopColor={cyanFacet} />
                </linearGradient>
                <linearGradient id="vw_facet_grad" x1="18" y1="28" x2="26" y2="38" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#2563EB" stopOpacity="1" />
                </linearGradient>
            </defs>

            {/* Left Foundation Wing: Crisp angular descent in Midnight Navy / Primary */}
            <path
                d="M6 10L19.5 35.5C20.1 36.6 21.6 36.8 22.5 35.8L27 30.5L16.5 10H6Z"
                fill={navyColor}
            />

            {/* Right Ascending Wing / Verification Tick: Electric Blue */}
            <path
                d="M38 8L20.5 34.5L14 24.5L20 20L23.5 25.5L34 8H38Z"
                fill="url(#vw_blue_grad)"
            />

            {/* Verification Clarity Facet: Center geometric junction */}
            <path
                d="M19.5 35.5L23.5 25.5L27 30.5L21.5 36.2C20.5 36.5 19.8 36.1 19.5 35.5Z"
                fill="url(#vw_facet_grad)"
            />

            {/* Ground-Truth Dot Indicator at apex */}
            <circle
                cx="38.5"
                cy="8.5"
                r="2.5"
                fill={cyanFacet}
            />
        </svg>
    );
}

/**
 * Primary Brand Component supporting horizontal and symbol-only variants across light and dark modes.
 */
export default function BrandLogo({
    variant = 'horizontal',
    themeMode = 'auto',
    className = '',
    iconClassName = 'h-8 w-8',
    textClassName = '',
}: BrandLogoProps) {
    if (variant === 'symbol') {
        return <BrandSymbol themeMode={themeMode} className={iconClassName || className} />;
    }

    const primaryTextColor =
        themeMode === 'dark'
            ? 'text-white'
            : themeMode === 'light'
            ? 'text-slate-900'
            : 'text-app-primary';

    const accentTextColor =
        themeMode === 'dark'
            ? 'text-blue-400'
            : themeMode === 'light'
            ? 'text-blue-600'
            : 'text-app-accent';

    return (
        <div className={`inline-flex items-center gap-2.5 font-sans ${className}`}>
            <BrandSymbol themeMode={themeMode} className={iconClassName} />
            <span className={`text-xl font-bold tracking-tight leading-none ${primaryTextColor} ${textClassName}`}>
                Verity<span className={accentTextColor}>Web</span>
            </span>
        </div>
    );
}
