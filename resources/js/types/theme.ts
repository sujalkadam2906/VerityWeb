export type PrimaryWebsiteThemeId = 'elegant-premium' | 'modern-minimal' | 'warm-classic' | 'bold-contemporary';
export type WebsiteThemeId = PrimaryWebsiteThemeId | 'midnight' | 'midnight-pro';

export interface ThemeTokens {
    id: WebsiteThemeId;
    name: string;
    tagline: string;
    description: string;
    fontHeading: string;
    fontBody: string;
    fontCategory: 'serif' | 'sans' | 'display';

    // Color Palette
    bgCanvas: string;
    bgSurface: string;
    bgElevated: string;
    bgAlt: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    accentPrimary: string;
    accentHover: string;
    accentText: string;
    accentSoft: string;
    borderSubtle: string;
    borderAccent: string;

    // Component Styles
    radiusCard: string;
    radiusButton: string;
    shadowCard: string;
    shadowElevated: string;
    badgeClass: string;
    buttonPrimaryClass: string;
    buttonSecondaryClass: string;
    cardClass: string;
    navClass: string;
    footerClass: string;
}

export const WEBSITE_THEMES: Record<WebsiteThemeId, ThemeTokens> = {
    'elegant-premium': {
        id: 'elegant-premium',
        name: 'Noble Reserve',
        tagline: 'Timeless Luxury & Editorial Grace',
        description: 'Warm alabaster canvas, porcelain surfaces, burnished bronze accents, and distinguished serif typography. Ideal for boutique hotels, fine dining, and heritage establishments.',
        fontHeading: "'DM Serif Display', Georgia, serif",
        fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
        fontCategory: 'serif',

        bgCanvas: '#FAF8F5',
        bgSurface: '#FFFFFF',
        bgElevated: '#FFFFFF',
        bgAlt: '#F4EFEA',
        textPrimary: '#1C1917',
        textSecondary: '#44403C',
        textMuted: '#78716C',
        accentPrimary: '#8B6F47',
        accentHover: '#705735',
        accentText: '#FFFFFF',
        accentSoft: '#F5EFEB',
        borderSubtle: '#E7E5E4',
        borderAccent: '#D4C4B5',

        radiusCard: 'rounded-xl',
        radiusButton: 'rounded-full',
        shadowCard: 'shadow-[0_4px_20px_-4px_rgba(28,25,23,0.06)]',
        shadowElevated: 'shadow-[0_12px_32px_-8px_rgba(28,25,23,0.12)]',
        badgeClass: 'bg-[#F5EFEB] text-[#705735] border border-[#D4C4B5]',
        buttonPrimaryClass: 'bg-[#8B6F47] hover:bg-[#705735] text-white shadow-sm font-semibold tracking-wide',
        buttonSecondaryClass: 'bg-white hover:bg-[#F5EFEB] text-[#1C1917] border border-[#D4C4B5] font-medium',
        cardClass: 'bg-white border border-[#E7E5E4] shadow-[0_4px_20px_-4px_rgba(28,25,23,0.06)]',
        navClass: 'bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#E7E5E4]',
        footerClass: 'bg-[#1C1917] text-[#D6D3D1] border-t border-[#292524]',
    },

    'modern-minimal': {
        id: 'modern-minimal',
        name: 'Atelier Mono',
        tagline: 'Architectural Precision & Clean High Contrast',
        description: 'Crisp cool-slate background, pure white cards, bold midnight slate tones, and razor-sharp typographic hierarchy. Ideal for urban hotels, agencies, and tech-forward businesses.',
        fontHeading: "'Inter', -apple-system, sans-serif",
        fontBody: "'Inter', -apple-system, sans-serif",
        fontCategory: 'sans',

        bgCanvas: '#F8FAFC',
        bgSurface: '#FFFFFF',
        bgElevated: '#FFFFFF',
        bgAlt: '#F1F5F9',
        textPrimary: '#0F172A',
        textSecondary: '#334155',
        textMuted: '#64748B',
        accentPrimary: '#0F172A',
        accentHover: '#1E293B',
        accentText: '#FFFFFF',
        accentSoft: '#F1F5F9',
        borderSubtle: '#E2E8F0',
        borderAccent: '#CBD5E1',

        radiusCard: 'rounded-lg',
        radiusButton: 'rounded-md',
        shadowCard: 'shadow-[0_1px_3px_0_rgba(0,0,0,0.05),0_1px_2px_0_rgba(0,0,0,0.03)]',
        shadowElevated: 'shadow-[0_10px_15px_-3px_rgba(0,0,0,0.08)]',
        badgeClass: 'bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0] font-mono text-[11px]',
        buttonPrimaryClass: 'bg-[#0F172A] hover:bg-[#1E293B] text-white font-medium shadow-sm',
        buttonSecondaryClass: 'bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-300 font-medium',
        cardClass: 'bg-white border border-[#E2E8F0] shadow-sm hover:border-slate-300 transition-all',
        navClass: 'bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]',
        footerClass: 'bg-[#0F172A] text-slate-300 border-t border-slate-800',
    },

    'warm-classic': {
        id: 'warm-classic',
        name: 'Heritage Hearth',
        tagline: 'Grounded Hospitality & Earthy Warmth',
        description: 'Warm cream canvas, welcoming rounded corners, spiced terracotta accents, and comforting serif headings. Ideal for homestays, bistros, bakeries, and regional lodging.',
        fontHeading: "'Playfair Display', Georgia, serif",
        fontBody: "'Outfit', 'Plus Jakarta Sans', sans-serif",
        fontCategory: 'serif',

        bgCanvas: '#FDFBF7',
        bgSurface: '#FFFDF9',
        bgElevated: '#FFFFFF',
        bgAlt: '#F5EFE6',
        textPrimary: '#292524',
        textSecondary: '#57534E',
        textMuted: '#8D847B',
        accentPrimary: '#B45309',
        accentHover: '#92400E',
        accentText: '#FFFFFF',
        accentSoft: '#FEF3C7',
        borderSubtle: '#EFE9DF',
        borderAccent: '#E2D6C5',

        radiusCard: 'rounded-2xl',
        radiusButton: 'rounded-xl',
        shadowCard: 'shadow-[0_4px_16px_rgba(180,83,9,0.05)]',
        shadowElevated: 'shadow-[0_12px_28px_rgba(180,83,9,0.1)]',
        badgeClass: 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] font-semibold',
        buttonPrimaryClass: 'bg-[#B45309] hover:bg-[#92400E] text-white shadow-md font-semibold',
        buttonSecondaryClass: 'bg-[#FFFDF9] hover:bg-[#F5EFE6] text-[#292524] border border-[#E2D6C5] font-medium',
        cardClass: 'bg-[#FFFDF9] border border-[#EFE9DF] shadow-[0_4px_16px_rgba(180,83,9,0.05)]',
        navClass: 'bg-[#FDFBF7]/90 backdrop-blur-md border-b border-[#EFE9DF]',
        footerClass: 'bg-[#292524] text-[#D6D3D1] border-t border-[#3C3634]',
    },

    'bold-contemporary': {
        id: 'bold-contemporary',
        name: 'Obsidian Midnight',
        tagline: 'Cinematic Noir & Radiant Gold',
        description: 'Immersive deep graphite canvas, layered dark surfaces, champagne gold highlights, and luminous typography. Ideal for boutique lounges, upscale nightlife, modern resorts, and design studios.',
        fontHeading: "'Cinzel', 'DM Serif Display', Georgia, serif",
        fontBody: "'Plus Jakarta Sans', sans-serif",
        fontCategory: 'display',

        bgCanvas: '#0F1115',
        bgSurface: '#181B22',
        bgElevated: '#222631',
        bgAlt: '#14171E',
        textPrimary: '#F8FAFC',
        textSecondary: '#CBD5E1',
        textMuted: '#94A3B8',
        accentPrimary: '#E2B357',
        accentHover: '#F0C775',
        accentText: '#0F1115',
        accentSoft: '#2A271B',
        borderSubtle: '#2E3442',
        borderAccent: '#4B5569',

        radiusCard: 'rounded-xl',
        radiusButton: 'rounded-lg',
        shadowCard: 'shadow-[0_8px_24px_rgba(0,0,0,0.4)]',
        shadowElevated: 'shadow-[0_16px_40px_rgba(0,0,0,0.6)]',
        badgeClass: 'bg-[#2A271B] text-[#F3C766] border border-[#E2B357]/30 font-semibold',
        buttonPrimaryClass: 'bg-[#E2B357] hover:bg-[#F0C775] text-[#0F1115] font-bold shadow-md tracking-wide',
        buttonSecondaryClass: 'bg-[#181B22] hover:bg-[#222631] text-[#F8FAFC] border border-[#2E3442] font-medium',
        cardClass: 'bg-[#181B22] border border-[#2E3442] shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:border-[#E2B357]/40 transition-all',
        navClass: 'bg-[#0F1115]/90 backdrop-blur-md border-b border-[#2E3442]',
        footerClass: 'bg-[#090A0D] text-slate-400 border-t border-[#1C2029]',
    },
    'midnight': {
        id: 'midnight',
        name: 'Obsidian Midnight',
        tagline: 'Cinematic Noir & Radiant Gold',
        description: 'Immersive deep graphite canvas, layered dark surfaces, champagne gold highlights, and luminous typography. Ideal for boutique lounges, upscale nightlife, modern resorts, and design studios.',
        fontHeading: "'Cinzel', 'DM Serif Display', Georgia, serif",
        fontBody: "'Plus Jakarta Sans', sans-serif",
        fontCategory: 'display',

        bgCanvas: '#0F1115',
        bgSurface: '#181B22',
        bgElevated: '#222631',
        bgAlt: '#14171E',
        textPrimary: '#F8FAFC',
        textSecondary: '#CBD5E1',
        textMuted: '#94A3B8',
        accentPrimary: '#E2B357',
        accentHover: '#F0C775',
        accentText: '#0F1115',
        accentSoft: '#2A271B',
        borderSubtle: '#2E3442',
        borderAccent: '#4B5569',

        radiusCard: 'rounded-xl',
        radiusButton: 'rounded-lg',
        shadowCard: 'shadow-[0_8px_24px_rgba(0,0,0,0.4)]',
        shadowElevated: 'shadow-[0_16px_40px_rgba(0,0,0,0.6)]',
        badgeClass: 'bg-[#2A271B] text-[#F3C766] border border-[#E2B357]/30 font-semibold',
        buttonPrimaryClass: 'bg-[#E2B357] hover:bg-[#F0C775] text-[#0F1115] font-bold shadow-md tracking-wide',
        buttonSecondaryClass: 'bg-[#181B22] hover:bg-[#222631] text-[#F8FAFC] border border-[#2E3442] font-medium',
        cardClass: 'bg-[#181B22] border border-[#2E3442] shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:border-[#E2B357]/40 transition-all',
        navClass: 'bg-[#0F1115]/90 backdrop-blur-md border-b border-[#2E3442]',
        footerClass: 'bg-[#090A0D] text-slate-400 border-t border-[#1C2029]',
    },
    'midnight-pro': {
        id: 'midnight-pro',
        name: 'Obsidian Midnight',
        tagline: 'Cinematic Noir & Radiant Gold',
        description: 'Immersive deep graphite canvas, layered dark surfaces, champagne gold highlights, and luminous typography. Ideal for boutique lounges, upscale nightlife, modern resorts, and design studios.',
        fontHeading: "'Cinzel', 'DM Serif Display', Georgia, serif",
        fontBody: "'Plus Jakarta Sans', sans-serif",
        fontCategory: 'display',

        bgCanvas: '#0F1115',
        bgSurface: '#181B22',
        bgElevated: '#222631',
        bgAlt: '#14171E',
        textPrimary: '#F8FAFC',
        textSecondary: '#CBD5E1',
        textMuted: '#94A3B8',
        accentPrimary: '#E2B357',
        accentHover: '#F0C775',
        accentText: '#0F1115',
        accentSoft: '#2A271B',
        borderSubtle: '#2E3442',
        borderAccent: '#4B5569',

        radiusCard: 'rounded-xl',
        radiusButton: 'rounded-lg',
        shadowCard: 'shadow-[0_8px_24px_rgba(0,0,0,0.4)]',
        shadowElevated: 'shadow-[0_16px_40px_rgba(0,0,0,0.6)]',
        badgeClass: 'bg-[#2A271B] text-[#F3C766] border border-[#E2B357]/30 font-semibold',
        buttonPrimaryClass: 'bg-[#E2B357] hover:bg-[#F0C775] text-[#0F1115] font-bold shadow-md tracking-wide',
        buttonSecondaryClass: 'bg-[#181B22] hover:bg-[#222631] text-[#F8FAFC] border border-[#2E3442] font-medium',
        cardClass: 'bg-[#181B22] border border-[#2E3442] shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:border-[#E2B357]/40 transition-all',
        navClass: 'bg-[#0F1115]/90 backdrop-blur-md border-b border-[#2E3442]',
        footerClass: 'bg-[#090A0D] text-slate-400 border-t border-[#1C2029]',
    },
};

export function normalizeThemeId(themeId?: string | null): WebsiteThemeId {
    if (!themeId) return 'elegant-premium';
    const clean = themeId.toLowerCase().trim();
    if (clean === 'midnight' || clean === 'midnight-pro' || clean === 'bold-contemporary' || clean === 'obsidian' || clean === 'dark') {
        return 'bold-contemporary';
    }
    if (clean === 'modern-minimal' || clean === 'modern' || clean === 'minimal') {
        return 'modern-minimal';
    }
    if (clean === 'warm-classic' || clean === 'warm' || clean === 'classic') {
        return 'warm-classic';
    }
    if (clean === 'elegant-premium' || clean === 'elegant' || clean === 'premium') {
        return 'elegant-premium';
    }
    if (clean in WEBSITE_THEMES) {
        return clean as WebsiteThemeId;
    }
    return 'elegant-premium';
}

export function getThemeTokens(themeId?: string | null): ThemeTokens {
    const normalized = normalizeThemeId(themeId);
    return WEBSITE_THEMES[normalized] || WEBSITE_THEMES['elegant-premium'];
}
