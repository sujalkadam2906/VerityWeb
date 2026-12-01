import React, { useState, useEffect } from 'react';
import { Head } from '@inertiajs/react';
import { getThemeTokens, WebsiteThemeId, normalizeThemeId } from '@/types/theme';

export interface OfferingItem {
    title: string;
    desc: string;
    badge?: string;
    features?: string[];
    image?: string | null;
}

export interface AmenityItem {
    name: string;
    icon?: string;
    desc: string;
}

export interface FaqItem {
    q: string;
    a: string;
}

export interface ImageAsset {
    id: number;
    file_name: string;
    title?: string;
    url: string;
    category?: string;
    page?: number | null;
    width?: number | null;
    height?: number | null;
    caption?: string;
}

export interface ProjectData {
    id: number;
    name: string;
    city: string;
    category: string;
    address: string | null;
    phone: string | null;
    description: string | null;
    slug: string;
    theme_settings: {
        theme?: WebsiteThemeId | string;
        color?: string;
        font?: string;
        spacing?: number;
    } | null;
    sections_data: {
        sections?: string[];
        hidden?: string[];
        headline?: string;
        subheadline?: string;
        hero_badge?: string;
        hero_image?: string | null;
        cta?: string;
        story_title?: string;
        story_body?: string;
        story_headline?: string;
        story_text?: string;
        brand_identity?: {
            business_name?: string;
            brand_tagline?: string;
            logo_url?: string;
            secondary_logo_url?: string;
            founded_year?: string;
        };
        hero?: {
            heading?: string;
            subheading?: string;
            description?: string;
            cta_primary?: string;
            cta_secondary?: string;
            image?: string | null;
            hero_badge?: string;
        };
        about?: {
            heading?: string;
            subheading?: string;
            story_body?: string;
            founder_name?: string;
            founder_image_url?: string;
            stats_strip?: Array<{ label: string; value: string }>;
        };
        product_showcase?: {
            heading?: string;
            subheading?: string;
            categories?: Array<{
                category_name: string;
                description?: string;
                image_url?: string | null;
                badge?: string;
                items?: Array<{
                    name: string;
                    desc?: string;
                    egg_status?: string;
                    price?: string;
                }>;
            }>;
        };
        branches?: Array<{
            name: string;
            address: string;
            phone?: string;
            hours?: string;
            badge?: string;
            map_url?: string;
        }>;
        offerings?: OfferingItem[];
        services?: OfferingItem[];
        amenities?: AmenityItem[];
        gallery?: ImageAsset[];
        policies?: {
            check_in?: string;
            check_out?: string;
            cancellation?: string;
            schedule?: string;
            house_rules?: string[];
        };
        faqs?: FaqItem[];
        location_transit?: {
            address?: string;
            city?: string;
            transit_note?: string;
        };
        operating_hours?: string;
        address?: string;
        phone?: string;
        category_key?: string;
        hero_image_position?: 'center' | 'top' | 'bottom';
        hero_image_fit?: 'cover' | 'contain';
    } | null;
    image_assets?: ImageAsset[];
}

export interface PublicProps {
    project: ProjectData;
    viewportMode?: 'desktop' | 'tablet' | 'mobile';
    onSelectSection?: (section: string) => void;
    activeEditorSection?: string;
}

export default function PublicSiteView({ project, viewportMode = 'desktop', onSelectSection }: PublicProps) {
    const isMobile = viewportMode === 'mobile';
    const isTablet = viewportMode === 'tablet';

    const rawTheme = project.theme_settings?.theme || 'elegant-premium';
    const tokens = getThemeTokens(rawTheme);

    // Lightbox modal state for gallery
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
    // Active FAQ accordion state
    const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
    // Inquiry modal state
    const [inquiryOpen, setInquiryOpen] = useState(false);
    const [inquirySubmitted, setInquirySubmitted] = useState(false);
    const [guestName, setGuestName] = useState('');
    const [guestContact, setGuestContact] = useState('');
    const [guestMessage, setGuestMessage] = useState('');
    // Mobile navigation state
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    // Product category tab state
    const [selectedCategoryIdx, setSelectedCategoryIdx] = useState(0);

    const logoUrl =
        project.sections_data?.brand_identity?.logo_url ||
        project.image_assets?.find((img) => img.category === 'logo' || img.file_name?.toLowerCase().includes('logo'))?.url ||
        project.sections_data?.gallery?.find((img) => img.category === 'logo' || img.file_name?.toLowerCase().includes('logo'))?.url ||
        null;

    const brandName = project.sections_data?.brand_identity?.business_name || project.name;
    const foundedYear = project.sections_data?.brand_identity?.founded_year || null;
    const productShowcase = project.sections_data?.product_showcase;
    const branches = project.sections_data?.branches || [];
    const aboutData = project.sections_data?.about;

    const headline = project.sections_data?.hero?.heading || project.sections_data?.headline || project.name;
    const subheadline = project.sections_data?.hero?.subheading || project.sections_data?.subheadline || project.description || (project.city ? `Located in ${project.city}.` : '');
    const heroBadge = project.sections_data?.hero?.hero_badge || project.sections_data?.hero_badge || [project.category, project.city].filter(Boolean).join(' · ');
    const explicitHeroImg = project.sections_data?.hero?.image !== undefined
        ? project.sections_data.hero.image
        : project.sections_data?.hero_image;
    const heroImage = explicitHeroImg !== undefined
        ? explicitHeroImg
        : (project.image_assets && project.image_assets.length > 0 ? project.image_assets[0].url : null);
    const heroPosClass = project.sections_data?.hero_image_position === 'top'
        ? 'object-top'
        : project.sections_data?.hero_image_position === 'bottom'
            ? 'object-bottom'
            : 'object-center';
    const heroFitClass = project.sections_data?.hero_image_fit === 'contain' ? 'object-contain' : 'object-cover';
    const cta = project.sections_data?.hero?.cta_primary || project.sections_data?.cta || (project.phone ? 'Call to Inquire' : 'Contact Us');

    const storyTitle = aboutData?.heading || project.sections_data?.story_title || project.sections_data?.story_headline || `About ${project.name}`;
    const storyBody = aboutData?.story_body || project.sections_data?.story_body || project.sections_data?.story_text || project.description || (project.city ? `Located in ${project.city}.` : '');

    const offerings = project.sections_data?.offerings || project.sections_data?.services || [];
    const amenities = project.sections_data?.amenities || [];
    const galleryItems = project.sections_data?.gallery || project.image_assets || [];
    const policies = project.sections_data?.policies;
    const faqs = project.sections_data?.faqs || [];
    const locationTransit = project.sections_data?.location_transit;
    const address = project.sections_data?.address || project.address;
    const phone = project.sections_data?.phone || project.phone;
    const operatingHours = project.sections_data?.operating_hours;
    const formattedAddress = address
        ? (project.city && address.toLowerCase().includes(project.city.toLowerCase())
            ? address
            : `${address}, ${project.city}`)
        : project.city;

    const orderedSections = project.sections_data?.sections || [
        'Hero',
        'Story',
        'Accommodations',
        'Amenities',
        'Gallery',
        'Location & Transit',
        'Policies',
        'FAQs',
        'Contact',
    ];
    const hiddenSections = project.sections_data?.hidden || [];
    const activeSections = orderedSections.filter((s) => !hiddenSections.includes(s));

    // Handle ESC key for lightbox
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setLightboxIndex(null);
                setInquiryOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const handleInquirySubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setInquirySubmitted(true);
    };

    // Responsive layout configuration
    const sectionPad = isMobile ? 'px-4 py-12' : isTablet ? 'px-6 py-14' : 'px-6 py-20 sm:px-12';
    const gridCols3 = isMobile ? 'grid-cols-1 gap-6' : isTablet ? 'grid-cols-2 gap-6' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8';
    const gridCols2 = isMobile ? 'grid-cols-1 gap-4' : 'grid-cols-1 md:grid-cols-2 gap-6';

    return (
        <div
            className="public-site-root min-h-screen w-full max-w-full overflow-x-hidden break-words transition-colors duration-200"
            style={{
                backgroundColor: tokens.bgCanvas,
                color: tokens.textPrimary,
                fontFamily: tokens.fontBody,
            }}
        >
            <Head title={[project.name, project.city].filter(Boolean).join(' | ')} />

            {/* Business Website Navigation Bar */}
            <nav className={`sticky top-0 z-40 transition-all ${tokens.navClass}`}>
                <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-8">
                    <a
                        href="#"
                        className="flex items-center gap-2.5 sm:gap-3.5 hover:opacity-90 max-w-[280px] sm:max-w-md shrink-0"
                    >
                        {logoUrl && (
                            <img
                                src={logoUrl}
                                alt={brandName}
                                className="h-8 sm:h-10 w-auto max-w-[120px] sm:max-w-[150px] object-contain rounded"
                            />
                        )}
                        <span
                            style={{ fontFamily: tokens.fontHeading }}
                            className={`${isMobile ? 'text-lg' : 'text-xl sm:text-2xl'} font-bold tracking-tight truncate`}
                        >
                            {brandName}
                        </span>
                    </a>

                    {/* Desktop Menu: Shown on large screens, collapsed to hamburger on tablet & mobile */}
                    <div className={`${isMobile ? 'hidden' : 'hidden lg:flex'} items-center gap-6 text-sm font-medium`}>
                        {activeSections.includes('Story') && (
                            <a href="#story" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                Story
                            </a>
                        )}
                        {(productShowcase?.categories || activeSections.includes('Product Showcase')) && (
                            <a href="#products" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                Specialties
                            </a>
                        )}
                        {(activeSections.includes('Accommodations') || activeSections.includes('Services') || activeSections.includes('Offerings')) && !productShowcase && (
                            <a href="#offerings" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                {project.category.toLowerCase().includes('hotel') || project.category.toLowerCase().includes('lodg') ? 'Accommodations' : 'Offerings'}
                            </a>
                        )}
                        {branches.length > 0 && (
                            <a href="#branches" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                Branches
                            </a>
                        )}
                        {activeSections.includes('Amenities') && amenities.length > 0 && (
                            <a href="#amenities" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                Amenities
                            </a>
                        )}
                        {activeSections.includes('Gallery') && galleryItems.length > 0 && (
                            <a href="#gallery" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                Gallery
                            </a>
                        )}
                        {activeSections.includes('FAQs') && faqs.length > 0 && (
                            <a href="#faqs" className="transition-all duration-150 opacity-80 hover:opacity-100 hover:underline underline-offset-4">
                                FAQs
                            </a>
                        )}
                        <a
                            href="#contact"
                            className={`px-5 py-2 text-xs font-semibold shadow-xs transition-transform duration-150 active:scale-95 ${tokens.buttonPrimaryClass} ${tokens.radiusButton}`}
                        >
                            Contact
                        </a>
                    </div>

                    {/* Mobile & Tablet Hamburger Button: Always visible in mobile preview mode or below lg screens */}
                    <button
                        type="button"
                        onClick={() => setMobileNavOpen(!mobileNavOpen)}
                        className={`p-2 ${isMobile ? 'block' : 'lg:hidden'} rounded-lg focus:outline-none transition hover:opacity-80`}
                        aria-label="Toggle navigation menu"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {mobileNavOpen ? (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            ) : (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                            )}
                        </svg>
                    </button>
                </div>

                {/* Mobile Drawer */}
                {mobileNavOpen && (
                    <div
                        className={`${isMobile ? 'block' : 'lg:hidden'} border-t px-4 py-3 space-y-1.5 shadow-lg transition-all animate-in fade-in duration-150`}
                        style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
                    >
                        {activeSections.includes('Story') && (
                            <a href="#story" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                Story
                            </a>
                        )}
                        {(productShowcase?.categories || activeSections.includes('Product Showcase')) && (
                            <a href="#products" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                Specialties
                            </a>
                        )}
                        {(activeSections.includes('Accommodations') || activeSections.includes('Services') || activeSections.includes('Offerings')) && !productShowcase && (
                            <a href="#offerings" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                {project.category.toLowerCase().includes('hotel') || project.category.toLowerCase().includes('lodg') ? 'Accommodations' : 'Offerings'}
                            </a>
                        )}
                        {branches.length > 0 && (
                            <a href="#branches" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                Branches
                            </a>
                        )}
                        {activeSections.includes('Amenities') && amenities.length > 0 && (
                            <a href="#amenities" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                Amenities
                            </a>
                        )}
                        {activeSections.includes('Gallery') && galleryItems.length > 0 && (
                            <a href="#gallery" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                Photo Gallery
                            </a>
                        )}
                        {activeSections.includes('FAQs') && faqs.length > 0 && (
                            <a href="#faqs" onClick={() => setMobileNavOpen(false)} className="block px-3 py-2 text-sm font-medium rounded-md transition-colors hover:bg-black/5 dark:hover:bg-white/10">
                                FAQs
                            </a>
                        )}
                        <div className="pt-2">
                            <a
                                href="#contact"
                                onClick={() => setMobileNavOpen(false)}
                                className={`block text-center py-2.5 text-xs font-semibold shadow-xs transition-transform duration-150 active:scale-95 ${tokens.buttonPrimaryClass} ${tokens.radiusButton}`}
                            >
                                Contact
                            </a>
                        </div>
                    </div>
                )}
            </nav>

            {/* DYNAMIC SECTION RENDERING */}
            <main>
                {activeSections.map((s) => (
                    <React.Fragment key={s}>
                        {/* HERO SECTION */}
                        {s === 'Hero' && (
                            <section className={`relative overflow-hidden ${isMobile ? 'px-4 py-10' : 'px-6 pt-14 pb-18 sm:px-12 sm:pt-20 sm:pb-24'}`}>
                                <div className="mx-auto max-w-7xl">
                                    <div className={`grid gap-8 ${isMobile ? 'grid-cols-1' : 'lg:grid-cols-12 lg:items-center'}`}>
                                        <div className={`${isMobile ? 'col-span-1 space-y-4 text-center sm:text-left' : 'lg:col-span-7 space-y-6'}`}>
                                            <div
                                                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase shadow-xs"
                                                style={{ backgroundColor: tokens.accentSoft, color: tokens.accentPrimary, border: `1px solid ${tokens.borderAccent}` }}
                                            >
                                                <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ backgroundColor: tokens.accentPrimary }} />
                                                <span>{heroBadge}</span>
                                            </div>

                                            <h1
                                                style={{ fontFamily: tokens.fontHeading }}
                                                className={`${isMobile ? 'text-3xl' : 'text-4xl sm:text-5xl lg:text-6xl'} font-bold tracking-tight leading-[1.14] [text-wrap:balance]`}
                                            >
                                                {headline}
                                            </h1>

                                            <p
                                                className={`${isMobile ? 'text-sm' : 'text-base sm:text-lg'} leading-relaxed max-w-2xl [text-wrap:pretty]`}
                                                style={{ color: tokens.textSecondary }}
                                            >
                                                {subheadline}
                                            </p>

                                            <div className={`${isMobile ? 'flex flex-col w-full gap-3 pt-2' : 'flex flex-wrap items-center gap-4 pt-2'}`}>
                                                {phone ? (
                                                    <a
                                                        href={`tel:${phone.replace(/[^0-9+]/g, '')}`}
                                                        className={`inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm font-semibold shadow-sm hover:shadow transition-all duration-150 active:scale-[0.98] ${isMobile ? 'w-full' : ''} ${tokens.buttonPrimaryClass} ${tokens.radiusButton}`}
                                                    >
                                                        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                                        </svg>
                                                        <span>{cta}</span>
                                                    </a>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => setInquiryOpen(true)}
                                                        className={`inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-semibold shadow-sm hover:shadow transition-all duration-150 active:scale-[0.98] ${isMobile ? 'w-full' : ''} ${tokens.buttonPrimaryClass} ${tokens.radiusButton}`}
                                                    >
                                                        <span>{cta}</span>
                                                    </button>
                                                )}

                                                <a
                                                    href={productShowcase?.categories ? '#products' : '#offerings'}
                                                    className={`inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-medium transition-all duration-150 active:scale-[0.98] ${isMobile ? 'w-full' : ''} ${tokens.buttonSecondaryClass} ${tokens.radiusButton}`}
                                                >
                                                    <span>
                                                        {productShowcase?.categories
                                                            ? 'Explore Specialties'
                                                            : (project.category.toLowerCase().includes('hotel') || project.category.toLowerCase().includes('lodg')
                                                                ? 'Explore Accommodations'
                                                                : 'Explore Offerings')}
                                                    </span>
                                                    <span>↓</span>
                                                </a>
                                            </div>

                                            {address && (
                                                <div className="flex items-center justify-center sm:justify-start gap-2 text-xs pt-2" style={{ color: tokens.textMuted }}>
                                                    <svg className="w-4 h-4 shrink-0" style={{ color: tokens.accentPrimary }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                    </svg>
                                                    <span className="truncate max-w-full">{formattedAddress}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Hero Featured Visual */}
                                        <div className={`${isMobile ? 'col-span-1' : 'lg:col-span-5'}`}>
                                            {heroImage ? (
                                                <div className={`overflow-hidden border ${tokens.radiusCard} ${tokens.shadowElevated}`} style={{ borderColor: tokens.borderAccent }}>
                                                    <img
                                                        src={heroImage}
                                                        alt={headline}
                                                        onClick={onSelectSection ? () => onSelectSection('Hero') : undefined}
                                                        className={`w-full ${isMobile ? 'h-60' : 'h-80 sm:h-96'} ${heroFitClass} ${heroPosClass} transform hover:scale-105 transition-transform duration-700 ${onSelectSection ? 'cursor-pointer' : ''}`}
                                                    />
                                                </div>
                                            ) : (
                                                <div className={`flex flex-col items-center justify-center ${isMobile ? 'h-52' : 'h-80 sm:h-96'} p-6 text-center border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                    <span className="text-3xl mb-2">🏛️</span>
                                                    <h3 style={{ fontFamily: tokens.fontHeading }} className="text-lg font-bold">{project.name}</h3>
                                                    <p className="text-xs mt-1" style={{ color: tokens.textMuted }}>{[project.city, project.category].filter(Boolean).join(' · ')}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* STORY & HERITAGE SECTION */}
                        {s === 'Story' && (
                            <section id="story" className={sectionPad} style={{ backgroundColor: tokens.bgAlt }}>
                                <div className="mx-auto max-w-6xl">
                                    <div className={`grid gap-8 sm:gap-12 items-center ${aboutData?.founder_image_url ? (isMobile ? 'grid-cols-1' : 'lg:grid-cols-12') : 'max-w-4xl mx-auto text-center'}`}>
                                        <div className={aboutData?.founder_image_url ? (isMobile ? 'col-span-1 space-y-4' : 'lg:col-span-7 space-y-5') : 'space-y-5'}>
                                            <span className="text-xs font-bold tracking-widest uppercase inline-block" style={{ color: tokens.accentPrimary }}>
                                                Our Heritage & Craft
                                            </span>
                                            <h2
                                                style={{ fontFamily: tokens.fontHeading }}
                                                className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold tracking-tight leading-tight`}
                                            >
                                                {storyTitle}
                                            </h2>
                                            {aboutData?.subheading && (
                                                <p className="text-sm sm:text-base font-medium" style={{ color: tokens.accentPrimary }}>
                                                    {aboutData.subheading}
                                                </p>
                                            )}
                                            <p
                                                className={`${isMobile ? 'text-sm' : 'text-base'} leading-relaxed whitespace-pre-line`}
                                                style={{ color: tokens.textSecondary }}
                                            >
                                                {storyBody}
                                            </p>
                                        </div>

                                        {aboutData?.founder_image_url && (
                                            <div className={`${isMobile ? 'col-span-1' : 'lg:col-span-5'} flex flex-col items-center`}>
                                                <div className={`overflow-hidden border p-2 ${tokens.radiusCard} ${tokens.shadowElevated}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderAccent }}>
                                                    <img
                                                        src={aboutData.founder_image_url}
                                                        alt={aboutData.founder_name || 'Founder'}
                                                        className={`w-full ${isMobile ? 'h-64' : 'h-80'} object-cover object-top rounded`}
                                                    />
                                                    <div className="pt-3 pb-1 px-2 text-center">
                                                        <h4 style={{ fontFamily: tokens.fontHeading }} className="font-bold text-sm sm:text-base">
                                                            {aboutData.founder_name || 'Founder'}
                                                        </h4>
                                                        <p className="text-xs mt-0.5" style={{ color: tokens.textMuted }}>
                                                            {foundedYear ? `Founder · Established ${foundedYear}` : 'Founder'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Heritage Stats Strip */}
                                    {aboutData?.stats_strip && aboutData.stats_strip.length > 0 && (
                                        <div className={`mt-10 sm:mt-14 pt-8 border-t grid ${isMobile ? 'grid-cols-2 gap-4' : 'grid-cols-2 sm:grid-cols-4 gap-6'} text-center`} style={{ borderColor: tokens.borderSubtle }}>
                                            {aboutData.stats_strip.map((st, sIdx) => (
                                                <div key={sIdx} className="space-y-1">
                                                    <span style={{ fontFamily: tokens.fontHeading, color: tokens.accentPrimary }} className="text-2xl sm:text-3xl font-extrabold block">
                                                        {st.value}
                                                    </span>
                                                    <span className="text-xs font-medium uppercase tracking-wider" style={{ color: tokens.textMuted }}>
                                                        {st.label}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}

                        {/* ACCOMMODATIONS / OFFERINGS SECTION */}
                        {(s === 'Accommodations' || s === 'Menu & Specialties' || s === 'Our Services' || s === 'Featured Products' || s === 'Offerings' || s === 'Services') && (
                            <section id="offerings" className={sectionPad}>
                                <div className="mx-auto max-w-7xl">
                                    <div className={`flex ${isMobile ? 'flex-col' : 'flex-col md:flex-row md:items-end justify-between'} mb-8 sm:mb-12 gap-3`}>
                                        <div>
                                            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                                {project.category || 'Featured'} Selection
                                            </span>
                                            <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold mt-1`}>
                                                {s === 'Accommodations' ? 'Guest Accommodations & Suites' : s}
                                            </h2>
                                        </div>
                                        <p className="text-xs sm:text-sm max-w-md" style={{ color: tokens.textMuted }}>
                                            {project.category ? `${project.category} details provided for ${project.name}.` : `Details provided for ${project.name}.`}
                                        </p>
                                    </div>

                                    <div className={`grid ${gridCols3}`}>
                                        {offerings.map((item, idx) => (
                                            <div
                                                key={idx}
                                                className={`flex flex-col h-full overflow-hidden transition-all duration-300 hover:-translate-y-1 ${tokens.cardClass} ${tokens.radiusCard}`}
                                            >
                                                {item.image ? (
                                                    <div className={`${isMobile ? 'h-44' : 'h-56'} w-full overflow-hidden`} style={{ backgroundColor: tokens.bgAlt }}>
                                                        <img
                                                            src={item.image}
                                                            alt={item.title}
                                                            className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                                                            loading="lazy"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="h-28 w-full flex items-center justify-center" style={{ backgroundColor: tokens.bgAlt }}>
                                                        <span className="text-xs uppercase font-mono tracking-wider font-semibold" style={{ color: tokens.accentPrimary }}>
                                                            {item.badge || project.category || 'Overview'}
                                                        </span>
                                                    </div>
                                                )}

                                                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
                                                    <div>
                                                        <div className="flex items-center justify-between gap-2 mb-2">
                                                            <h3 style={{ fontFamily: tokens.fontHeading }} className="text-lg sm:text-xl font-bold">
                                                                {item.title}
                                                            </h3>
                                                            {item.badge && (
                                                                <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium shrink-0 ${tokens.badgeClass}`}>
                                                                    {item.badge}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs sm:text-sm leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                            {item.desc}
                                                        </p>

                                                        {item.features && item.features.length > 0 && (
                                                            <ul className="mt-4 space-y-2 border-t pt-4 text-xs" style={{ borderColor: tokens.borderSubtle, color: tokens.textMuted }}>
                                                                {item.features.map((feat, fIdx) => (
                                                                    <li key={fIdx} className="flex items-center gap-2">
                                                                        <span className="text-emerald-500 font-bold">✓</span>
                                                                        <span>{feat}</span>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        )}
                                                    </div>

                                                    <div className="pt-3 border-t" style={{ borderColor: tokens.borderSubtle }}>
                                                        <button
                                                            type="button"
                                                            onClick={() => setInquiryOpen(true)}
                                                            className={`w-full py-2.5 text-xs font-semibold transition-transform duration-150 active:scale-[0.98] ${tokens.buttonSecondaryClass} ${tokens.radiusButton}`}
                                                        >
                                                            Inquire Availability
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* PRODUCT SHOWCASE / SPECIALTIES (For Bakery & Dining) */}
                        {(s === 'Product Showcase' || (s === 'Offerings' && productShowcase?.categories && productShowcase.categories.length > 0 && !activeSections.includes('Product Showcase'))) && productShowcase?.categories && productShowcase.categories.length > 0 && (
                            <section id="products" className={sectionPad}>
                                <div className="mx-auto max-w-7xl">
                                    <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12 space-y-2">
                                        <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                            Artisanal Selection
                                        </span>
                                        <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                            {productShowcase.heading || 'Handcrafted Specialties'}
                                        </h2>
                                        {productShowcase.subheading && (
                                            <p className="text-xs sm:text-sm" style={{ color: tokens.textMuted }}>
                                                {productShowcase.subheading}
                                            </p>
                                        )}
                                    </div>

                                    {/* Category Navigation Pills */}
                                    <div className="flex flex-wrap items-center justify-center gap-2 mb-8 sm:mb-12">
                                        {productShowcase.categories.map((cat, cIdx) => (
                                            <button
                                                key={cIdx}
                                                type="button"
                                                onClick={() => setSelectedCategoryIdx(cIdx)}
                                                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-full border transition-all duration-150 active:scale-95 ${
                                                    selectedCategoryIdx === cIdx
                                                        ? `${tokens.buttonPrimaryClass} shadow-md`
                                                        : 'hover:opacity-80'
                                                }`}
                                                style={
                                                    selectedCategoryIdx !== cIdx
                                                        ? {
                                                              backgroundColor: tokens.bgSurface,
                                                              borderColor: tokens.borderSubtle,
                                                              color: tokens.textSecondary,
                                                          }
                                                        : undefined
                                                }
                                            >
                                                {cat.category_name}
                                            </button>
                                        ))}
                                    </div>

                                    {/* Active Category Spotlight */}
                                    {productShowcase.categories[selectedCategoryIdx] && (
                                        <div className={`grid gap-8 ${isMobile ? 'grid-cols-1' : 'lg:grid-cols-12'} items-start`}>
                                            {/* Category Photo & Description */}
                                            <div className={`${isMobile ? 'col-span-1' : 'lg:col-span-5'} space-y-4`}>
                                                {productShowcase.categories[selectedCategoryIdx].image_url ? (
                                                    <div className={`overflow-hidden border ${tokens.radiusCard} ${tokens.shadowElevated}`} style={{ borderColor: tokens.borderAccent }}>
                                                        <img
                                                            src={productShowcase.categories[selectedCategoryIdx].image_url!}
                                                            alt={productShowcase.categories[selectedCategoryIdx].category_name}
                                                            className={`w-full ${isMobile ? 'h-52' : 'h-72'} object-cover`}
                                                        />
                                                    </div>
                                                ) : null}

                                                <div className={`p-5 border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                    <div className="flex items-center justify-between mb-2">
                                                        <h3 style={{ fontFamily: tokens.fontHeading }} className="font-bold text-lg">
                                                            {productShowcase.categories[selectedCategoryIdx].category_name}
                                                        </h3>
                                                        {productShowcase.categories[selectedCategoryIdx].badge && (
                                                            <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium ${tokens.badgeClass}`}>
                                                                {productShowcase.categories[selectedCategoryIdx].badge}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs sm:text-sm leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                        {productShowcase.categories[selectedCategoryIdx].description}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Item Cards List */}
                                            <div className={`${isMobile ? 'col-span-1' : 'lg:col-span-7'} space-y-3.5`}>
                                                {productShowcase.categories[selectedCategoryIdx].items?.map((item, iIdx) => (
                                                    <div
                                                        key={iIdx}
                                                        className={`p-4 sm:p-5 border transition-all hover:shadow-sm ${tokens.radiusCard}`}
                                                        style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
                                                    >
                                                        <div className="flex items-start justify-between gap-3">
                                                            <div className="min-w-0">
                                                                <h4 style={{ fontFamily: tokens.fontHeading }} className="font-bold text-sm sm:text-base">
                                                                    {item.name}
                                                                </h4>
                                                                {item.desc && (
                                                                    <p className="text-xs sm:text-sm mt-1 leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                                        {item.desc}
                                                                    </p>
                                                                )}
                                                            </div>
                                                            {item.price && (
                                                                <span className="font-bold text-sm sm:text-base shrink-0" style={{ color: tokens.accentPrimary }}>
                                                                    {item.price}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {item.egg_status && (
                                                            <div className="mt-2.5 flex items-center gap-2">
                                                                <span
                                                                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border"
                                                                    style={{
                                                                        backgroundColor: tokens.accentSoft,
                                                                        color: tokens.accentPrimary,
                                                                        borderColor: tokens.borderAccent,
                                                                    }}
                                                                >
                                                                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tokens.accentPrimary }} />
                                                                    {item.egg_status}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}

                        {/* BRANCH LOCATIONS */}
                        {(s === 'Branches' || (s === 'Location & Transit' && !activeSections.includes('Branches'))) && branches.length > 0 && (
                            <section id="branches" className={sectionPad} style={{ backgroundColor: tokens.bgAlt }}>
                                <div className="mx-auto max-w-7xl">
                                    <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12 space-y-2">
                                        <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                            {project.city ? `Visit Us In ${project.city}` : 'Visit Us'}
                                        </span>
                                        <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                            Our Locations &amp; Branches
                                        </h2>
                                        <p className="text-xs sm:text-sm" style={{ color: tokens.textMuted }}>
                                            {project.city
                                                ? `${branches.length} convenient location${branches.length === 1 ? '' : 's'} in ${project.city}.`
                                                : `${branches.length} convenient location${branches.length === 1 ? '' : 's'}.`}
                                        </p>
                                    </div>

                                    <div className={`grid ${isMobile ? 'grid-cols-1 gap-4' : 'grid-cols-1 md:grid-cols-3 gap-6'}`}>
                                        {branches.map((br, bIdx) => (
                                            <div
                                                key={bIdx}
                                                className={`p-6 border flex flex-col justify-between h-full transition-all hover:shadow-md ${tokens.radiusCard}`}
                                                style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
                                            >
                                                <div className="space-y-3">
                                                    {br.badge && (
                                                        <span className={`text-[10px] uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-full inline-block ${tokens.badgeClass}`}>
                                                            {br.badge}
                                                        </span>
                                                    )}
                                                    <h3 style={{ fontFamily: tokens.fontHeading }} className="font-bold text-lg">
                                                        {br.name}
                                                    </h3>
                                                    <p className="text-xs sm:text-sm leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                        📍 {br.address}
                                                    </p>
                                                    {br.hours && (
                                                        <p className="text-xs flex items-center gap-1.5" style={{ color: tokens.textMuted }}>
                                                            <span>🕒</span> {br.hours}
                                                        </p>
                                                    )}
                                                    {br.phone && (
                                                        <p className="text-xs font-medium" style={{ color: tokens.accentPrimary }}>
                                                            📞 <a href={`tel:${br.phone.replace(/[^0-9+]/g, '')}`} className="hover:underline">{br.phone}</a>
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="pt-4 mt-4 border-t" style={{ borderColor: tokens.borderSubtle }}>
                                                    <a
                                                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${project.name} ${br.name} ${br.address}`)}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-xs font-semibold inline-flex items-center gap-1.5 transition-colors hover:underline"
                                                        style={{ color: tokens.accentPrimary }}
                                                    >
                                                        <span>Directions in Google Maps</span>
                                                        <span className="transition-transform group-hover:translate-x-0.5">↗</span>
                                                    </a>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* AMENITIES & FACILITIES GRID */}
                        {(s === 'Amenities' || s === 'Dining Atmosphere' || s === 'Why Choose Us' || s === 'Quality & Craft' || s === 'Highlights') && amenities.length > 0 && (
                            <section id="amenities" className={sectionPad} style={{ backgroundColor: tokens.bgAlt }}>
                                <div className="mx-auto max-w-7xl">
                                    <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-2">
                                        <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                            Comfort & Conveniences
                                        </span>
                                        <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                            Property Amenities & Features
                                        </h2>
                                        <p className="text-xs sm:text-sm" style={{ color: tokens.textMuted }}>
                                            Every detail arranged to deliver a comfortable, seamless stay for all guests.
                                        </p>
                                    </div>

                                    <div className={`grid ${isMobile ? 'grid-cols-1 gap-3' : isTablet ? 'grid-cols-2 gap-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'}`}>
                                        {amenities.map((amenity, aIdx) => (
                                            <div
                                                key={aIdx}
                                                className={`p-5 border transition-all hover:shadow-md ${tokens.radiusCard}`}
                                                style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
                                            >
                                                <div className="flex items-center gap-3 mb-2.5">
                                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: tokens.accentSoft, color: tokens.accentPrimary }}>
                                                        <span className="text-base">★</span>
                                                    </div>
                                                    <h3 style={{ fontFamily: tokens.fontHeading }} className="font-bold text-sm sm:text-base">
                                                        {amenity.name}
                                                    </h3>
                                                </div>
                                                <p className="text-xs leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                    {amenity.desc}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* PHOTO GALLERY WITH LIGHTBOX */}
                        {s === 'Gallery' && galleryItems.length > 0 && (
                            <section id="gallery" className={sectionPad}>
                                <div className="mx-auto max-w-7xl">
                                    <div className={`flex ${isMobile ? 'flex-col' : 'flex-col md:flex-row md:items-end justify-between'} mb-8 sm:mb-12 gap-3`}>
                                        <div>
                                            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                                Visual Catalogue
                                            </span>
                                            <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold mt-1`}>
                                                Photo Gallery
                                            </h2>
                                        </div>
                                        <p className="text-xs sm:text-sm max-w-md" style={{ color: tokens.textMuted }}>
                                            Images from submitted property materials.
                                        </p>
                                    </div>

                                    <div className={`grid ${isMobile ? 'grid-cols-1 gap-3' : isTablet ? 'grid-cols-2 gap-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'}`}>
                                        {galleryItems.map((img, gIdx) => (
                                            <div
                                                key={img.id || gIdx}
                                                onClick={() => setLightboxIndex(gIdx)}
                                                className={`group relative cursor-pointer overflow-hidden border ${tokens.radiusCard} shadow-sm transition-all duration-300 hover:shadow-lg`}
                                                style={{ borderColor: tokens.borderSubtle }}
                                            >
                                                <div className="aspect-[4/3] w-full overflow-hidden" style={{ backgroundColor: tokens.bgAlt }}>
                                                    <img
                                                        src={img.url}
                                                        alt={img.title || img.file_name}
                                                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                        loading="lazy"
                                                    />
                                                </div>
                                                <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px] opacity-0 transition-opacity duration-300 group-hover:opacity-100 flex items-end p-4">
                                                    <div className="text-white">
                                                        <p className="text-sm font-semibold">{img.title || 'Property View'}</p>
                                                        <span className="text-[11px] text-white/80">Click to view full image ↗</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* POLICIES & STAY DETAILS */}
                        {s === 'Policies' && policies && (
                            <section id="policies" className={sectionPad} style={{ backgroundColor: tokens.bgAlt }}>
                                <div className="mx-auto max-w-5xl">
                                    <div className="text-center mb-8 sm:mb-10">
                                        <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                            Guest Guidelines
                                        </span>
                                        <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl'} font-bold mt-1`}>
                                            Policies & Check-in Schedule
                                        </h2>
                                    </div>

                                    <div className={`grid gap-4 sm:gap-6 ${isMobile ? 'grid-cols-1' : 'md:grid-cols-3'} mb-6 sm:mb-8`}>
                                        {policies.check_in && (
                                            <div className={`p-5 text-center border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                <span className="text-xs uppercase font-semibold tracking-wider" style={{ color: tokens.textMuted }}>Check-in</span>
                                                <p style={{ fontFamily: tokens.fontHeading, color: tokens.accentPrimary }} className="text-xl sm:text-2xl font-bold mt-1">{policies.check_in}</p>
                                            </div>
                                        )}
                                        {policies.check_out && (
                                            <div className={`p-5 text-center border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                <span className="text-xs uppercase font-semibold tracking-wider" style={{ color: tokens.textMuted }}>Check-out</span>
                                                <p style={{ fontFamily: tokens.fontHeading, color: tokens.textPrimary }} className="text-xl sm:text-2xl font-bold mt-1">{policies.check_out}</p>
                                            </div>
                                        )}
                                        {policies.cancellation && (
                                            <div className={`p-5 text-center border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                <span className="text-xs uppercase font-semibold tracking-wider" style={{ color: tokens.textMuted }}>Cancellation</span>
                                                <p className="text-xs sm:text-sm font-medium mt-1 leading-snug" style={{ color: tokens.textSecondary }}>{policies.cancellation}</p>
                                            </div>
                                        )}
                                    </div>

                                    {policies.house_rules && policies.house_rules.length > 0 && (
                                        <div className={`p-5 sm:p-6 border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                            <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-3" style={{ color: tokens.accentPrimary }}>House Guidelines</h4>
                                            <ul className={`grid gap-2 ${isMobile ? 'grid-cols-1' : 'sm:grid-cols-2'} text-xs`} style={{ color: tokens.textSecondary }}>
                                                {policies.house_rules.map((rule, rIdx) => (
                                                    <li key={rIdx} className="flex items-center gap-2">
                                                        <span className="text-amber-600 font-bold">✦</span>
                                                        <span>{rule}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}

                        {/* FREQUENTLY ASKED QUESTIONS */}
                        {s === 'FAQs' && faqs.length > 0 && (
                            <section id="faqs" className={sectionPad}>
                                <div className="mx-auto max-w-4xl">
                                    <div className="text-center mb-8 sm:mb-12 space-y-2">
                                        <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                            Helpful Answers
                                        </span>
                                        <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                            Frequently Asked Questions
                                        </h2>
                                    </div>

                                    <div className="space-y-3">
                                        {faqs.map((faq, fIdx) => (
                                            <div
                                                key={fIdx}
                                                className={`border overflow-hidden transition-all ${tokens.radiusCard}`}
                                                style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => setExpandedFaq(expandedFaq === fIdx ? null : fIdx)}
                                                    className="w-full flex items-center justify-between p-4 sm:p-5 text-left text-sm sm:text-base font-semibold focus:outline-none transition-colors hover:opacity-85"
                                                    style={{ fontFamily: tokens.fontHeading, color: tokens.textPrimary }}
                                                >
                                                    <span className="pr-4 leading-snug">{faq.q}</span>
                                                    <span
                                                        className="text-xl font-normal shrink-0 transition-transform duration-200"
                                                        style={{ color: tokens.accentPrimary }}
                                                    >
                                                        {expandedFaq === fIdx ? '−' : '+'}
                                                    </span>
                                                </button>
                                                {expandedFaq === fIdx && (
                                                    <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-1 text-xs sm:text-sm leading-relaxed border-t" style={{ borderColor: tokens.borderSubtle, color: tokens.textSecondary }}>
                                                        {faq.a}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* LOCATION & TRANSIT SECTION */}
                        {s === 'Location & Transit' && (
                            <section id="location" className={sectionPad} style={{ backgroundColor: tokens.bgAlt }}>
                                <div className="mx-auto max-w-7xl">
                                    <div className={`flex ${isMobile ? 'flex-col' : 'flex-col md:flex-row md:items-end justify-between'} mb-8 sm:mb-12 gap-3`}>
                                        <div>
                                            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                                Location & Accessibility
                                            </span>
                                            <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold mt-1`}>
                                                Getting Here & Transit
                                            </h2>
                                        </div>
                                        <p className="text-xs sm:text-sm max-w-md" style={{ color: tokens.textMuted }}>
                                            {formattedAddress}
                                        </p>
                                    </div>

                                    <div className={`grid ${gridCols2}`}>
                                        <div className={`p-5 sm:p-6 border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                            <span className="text-2xl mb-2 block">📍</span>
                                            <h3 style={{ fontFamily: tokens.fontHeading }} className="font-bold text-base mb-1">Property Address</h3>
                                            <p className="text-xs sm:text-sm" style={{ color: tokens.textSecondary }}>{address || project.city}</p>
                                            {address && (
                                                <a
                                                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${project.name} ${address} ${project.city}`)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-xs font-semibold underline mt-3 inline-block"
                                                    style={{ color: tokens.accentPrimary }}
                                                >
                                                    Open in Google Maps ↗
                                                </a>
                                            )}
                                        </div>

                                        {locationTransit?.transit_note && (
                                            <div className={`p-5 sm:p-6 border ${tokens.radiusCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                <span className="text-2xl mb-2 block">🚗</span>
                                                <h3 style={{ fontFamily: tokens.fontHeading }} className="font-bold text-base mb-1">Transit & Access</h3>
                                                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                    {locationTransit.transit_note}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* CONTACT & INQUIRIES SECTION */}
                        {(s === 'Contact' || s === 'Location & Contact' || s === 'Hours & Location' || s === 'Reservations & Contact' || s === 'Contact & Consultation' || s === 'Contact & Visit' || s === 'Contact Us') && (
                            <section id="contact" className={sectionPad} style={{ backgroundColor: tokens.bgAlt }}>
                                <div className="mx-auto max-w-7xl">
                                    <div className={`grid gap-8 sm:gap-12 ${isMobile ? 'grid-cols-1' : 'lg:grid-cols-12'}`}>
                                        <div className={`${isMobile ? 'col-span-1 space-y-4' : 'lg:col-span-6 space-y-6'}`}>
                                            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: tokens.accentPrimary }}>
                                                Location & Inquiries
                                            </span>
                                            <h2 style={{ fontFamily: tokens.fontHeading }} className={`${isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-bold`}>
                                                We Look Forward to Your Visit
                                            </h2>
                                            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: tokens.textSecondary }}>
                                                {project.city ? `Located in ${project.city}. ` : ''}Use the contact details below for direct inquiries.
                                            </p>

                                            <div className="space-y-4 pt-2 text-xs sm:text-sm">
                                                {address && (
                                                    <div className="flex items-start gap-3">
                                                        <span className="text-lg shrink-0">📍</span>
                                                        <div>
                                                            <p className="font-semibold">Address</p>
                                                            <p style={{ color: tokens.textSecondary }}>{formattedAddress}</p>
                                                            <a
                                                                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${project.name} ${address} ${project.city}`)}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-xs font-semibold underline mt-1 inline-block"
                                                                style={{ color: tokens.accentPrimary }}
                                                            >
                                                                Open in Google Maps ↗
                                                            </a>
                                                        </div>
                                                    </div>
                                                )}

                                                {phone && (
                                                    <div className="flex items-start gap-3">
                                                        <span className="text-lg shrink-0">📞</span>
                                                        <div>
                                                            <p className="font-semibold">Telephone Inquiries</p>
                                                            <a href={`tel:${phone.replace(/[^0-9+]/g, '')}`} className="font-medium hover:underline" style={{ color: tokens.accentPrimary }}>
                                                                {phone}
                                                            </a>
                                                        </div>
                                                    </div>
                                                )}

                                                {operatingHours && (
                                                    <div className="flex items-start gap-3">
                                                        <span className="text-lg shrink-0">🕒</span>
                                                        <div>
                                                            <p className="font-semibold">Operating Schedule</p>
                                                            <p style={{ color: tokens.textSecondary }}>{operatingHours}</p>
                                                        </div>
                                                    </div>
                                                )}

                                                {locationTransit?.transit_note && (
                                                    <div className="flex items-start gap-3">
                                                        <span className="text-lg shrink-0">🚗</span>
                                                        <div>
                                                            <p className="font-semibold">Transit & Accessibility</p>
                                                            <p style={{ color: tokens.textSecondary }}>{locationTransit.transit_note}</p>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Direct Inquiry Form Card */}
                                        <div className={`${isMobile ? 'col-span-1' : 'lg:col-span-6'}`}>
                                            <div className={`${isMobile ? 'p-5' : 'p-8'} border ${tokens.radiusCard} ${tokens.shadowCard}`} style={{ backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }}>
                                                <h3 style={{ fontFamily: tokens.fontHeading }} className="text-xl sm:text-2xl font-bold mb-1">
                                                    Direct Guest Inquiry
                                                </h3>
                                                <p className="text-xs mb-5" style={{ color: tokens.textMuted }}>
                                                    Send a direct inquiry message to {project.name}.
                                                </p>

                                                {inquirySubmitted ? (
                                                    <div className="p-5 text-center space-y-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                                                        <span className="text-2xl">✓</span>
                                                        <h4 className="font-bold text-sm">Inquiry Prepared</h4>
                                                        <p className="text-xs leading-relaxed">
                                                            Thank you, {guestName || 'Guest'}. You can call us directly at <strong>{phone || 'our listed number'}</strong> to confirm immediate room reservation details.
                                                        </p>
                                                        <button
                                                            type="button"
                                                            onClick={() => setInquirySubmitted(false)}
                                                            className="text-xs underline font-semibold text-emerald-900 mt-2"
                                                        >
                                                            Send another message
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <form onSubmit={handleInquirySubmit} className="space-y-3.5">
                                                        <div>
                                                            <label className="block text-xs font-semibold mb-1">Your Name</label>
                                                            <input
                                                                type="text"
                                                                required
                                                                value={guestName}
                                                                onChange={(e) => setGuestName(e.target.value)}
                                                                placeholder="e.g. Eleanor Vance"
                                                                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border focus:ring-2 focus:outline-none"
                                                                style={{ backgroundColor: tokens.bgElevated, color: tokens.textPrimary, borderColor: tokens.borderSubtle }}
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-semibold mb-1">Email or Phone Number</label>
                                                            <input
                                                                type="text"
                                                                required
                                                                value={guestContact}
                                                                onChange={(e) => setGuestContact(e.target.value)}
                                                                placeholder="e.g. eleanor@example.com or +1 (555) 019-2831"
                                                                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border focus:ring-2 focus:outline-none"
                                                                style={{ backgroundColor: tokens.bgElevated, color: tokens.textPrimary, borderColor: tokens.borderSubtle }}
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-semibold mb-1">Inquiry Details or Stay Dates</label>
                                                            <textarea
                                                                rows={3}
                                                                required
                                                                value={guestMessage}
                                                                onChange={(e) => setGuestMessage(e.target.value)}
                                                                placeholder="Please let us know your planned stay dates, party size, or specific room preferences..."
                                                                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border focus:ring-2 focus:outline-none"
                                                                style={{ backgroundColor: tokens.bgElevated, color: tokens.textPrimary, borderColor: tokens.borderSubtle }}
                                                            />
                                                        </div>
                                                        <button
                                                            type="submit"
                                                            className={`w-full py-3 text-xs sm:text-sm font-semibold ${tokens.buttonPrimaryClass} ${tokens.radiusButton}`}
                                                        >
                                                            Submit Direct Inquiry
                                                        </button>
                                                    </form>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </section>
                        )}
                    </React.Fragment>
                ))}
            </main>

            {/* LIGHTBOX MODAL */}
            {lightboxIndex !== null && galleryItems[lightboxIndex] && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 backdrop-blur-sm"
                    onClick={() => setLightboxIndex(null)}
                >
                    <div
                        className="relative max-h-[90vh] max-w-5xl overflow-hidden rounded-xl bg-black"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => setLightboxIndex(null)}
                            className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur hover:bg-white/40"
                        >
                            ✕
                        </button>

                        <img
                            src={galleryItems[lightboxIndex].url}
                            alt={galleryItems[lightboxIndex].title || galleryItems[lightboxIndex].file_name}
                            className="max-h-[75vh] w-auto mx-auto object-contain"
                        />

                        <div className="p-3 text-center text-white bg-black/80">
                            <p className="text-sm font-semibold">{galleryItems[lightboxIndex].title || galleryItems[lightboxIndex].file_name}</p>
                            <p className="text-[11px] text-white/60 mt-0.5">
                                Image {lightboxIndex + 1} of {galleryItems.length}
                            </p>
                        </div>

                        {/* Prev / Next controls */}
                        {galleryItems.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => setLightboxIndex((lightboxIndex - 1 + galleryItems.length) % galleryItems.length)}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/40"
                                >
                                    ‹
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setLightboxIndex((lightboxIndex + 1) % galleryItems.length)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/40"
                                >
                                    ›
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* DIRECT INQUIRY MODAL POPUP */}
            {inquiryOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
                    onClick={() => setInquiryOpen(false)}
                >
                    <div
                        className={`relative w-full max-w-lg p-6 sm:p-8 ${tokens.radiusCard} shadow-2xl`}
                        style={{ backgroundColor: tokens.bgSurface }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => setInquiryOpen(false)}
                            className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-600"
                        >
                            ✕
                        </button>

                        <h3 style={{ fontFamily: tokens.fontHeading }} className="text-xl sm:text-2xl font-bold mb-1">
                            Inquire with {project.name}
                        </h3>
                        <p className="text-xs mb-5" style={{ color: tokens.textMuted }}>
                            Submit your inquiry details for {project.name}.
                        </p>

                        {inquirySubmitted ? (
                            <div className="p-5 text-center space-y-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <span className="text-2xl">✓</span>
                                <h4 className="font-bold text-sm">Inquiry Sent Successfully</h4>
                                <p className="text-xs leading-relaxed">
                                    We have logged your inquiry. You may also call us directly at <strong>{phone || 'our reception number'}</strong>.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setInquirySubmitted(false);
                                        setInquiryOpen(false);
                                    }}
                                    className="text-xs font-semibold px-4 py-2 bg-emerald-800 text-white rounded-lg mt-2"
                                >
                                    Close
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleInquirySubmit} className="space-y-3.5">
                                <div>
                                    <label className="block text-xs font-semibold mb-1">Full Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={guestName}
                                        onChange={(e) => setGuestName(e.target.value)}
                                        placeholder="Eleanor Vance"
                                        className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border focus:ring-2 focus:outline-none"
                                        style={{ backgroundColor: tokens.bgElevated, color: tokens.textPrimary, borderColor: tokens.borderSubtle }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-1">Contact Phone or Email</label>
                                    <input
                                        type="text"
                                        required
                                        value={guestContact}
                                        onChange={(e) => setGuestContact(e.target.value)}
                                        placeholder="eleanor@example.com or +1 555-019-2831"
                                        className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border focus:ring-2 focus:outline-none"
                                        style={{ backgroundColor: tokens.bgElevated, color: tokens.textPrimary, borderColor: tokens.borderSubtle }}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-1">Message or Stay Requirements</label>
                                    <textarea
                                        rows={3}
                                        required
                                        value={guestMessage}
                                        onChange={(e) => setGuestMessage(e.target.value)}
                                        placeholder="Preferred room type, arrival dates, or special requests..."
                                        className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border focus:ring-2 focus:outline-none"
                                        style={{ backgroundColor: tokens.bgElevated, color: tokens.textPrimary, borderColor: tokens.borderSubtle }}
                                    />
                                </div>
                                <button
                                    type="submit"
                                    className={`w-full py-3 text-xs sm:text-sm font-semibold ${tokens.buttonPrimaryClass} ${tokens.radiusButton}`}
                                >
                                    Send Inquiry
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {/* PUBLIC FOOTER */}
            <footer className={`mt-14 sm:mt-20 px-6 py-10 sm:px-8 sm:py-12 ${tokens.footerClass}`}>
                <div className={`mx-auto max-w-7xl flex ${isMobile ? 'flex-col text-center gap-6' : 'flex-col md:flex-row items-center justify-between gap-6'} text-xs`}>
                    <div className="flex items-center gap-3 justify-center sm:justify-start">
                        {logoUrl && (
                            <img
                                src={logoUrl}
                                alt={brandName}
                                className="h-9 w-auto max-w-[130px] object-contain rounded brightness-110 shrink-0"
                            />
                        )}
                        <div className="text-left">
                            <span style={{ fontFamily: tokens.fontHeading }} className="text-lg sm:text-xl font-bold block mb-0.5">
                                {brandName}
                            </span>
                            <p className="opacity-75">
                                {[project.city, project.category].filter(Boolean).join(' · ')}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-5 opacity-85">
                        <a href="#story" className="transition-opacity hover:opacity-100 hover:underline">Story</a>
                        {(productShowcase?.categories || activeSections.includes('Product Showcase')) && (
                            <a href="#products" className="transition-opacity hover:opacity-100 hover:underline">Specialties</a>
                        )}
                        {branches.length > 0 && <a href="#branches" className="transition-opacity hover:opacity-100 hover:underline">Branches</a>}
                        {galleryItems.length > 0 && <a href="#gallery" className="transition-opacity hover:opacity-100 hover:underline">Gallery</a>}
                        {faqs.length > 0 && <a href="#faqs" className="transition-opacity hover:opacity-100 hover:underline">FAQs</a>}
                        <a href="#contact" className="transition-opacity hover:opacity-100 hover:underline">Contact</a>
                    </div>

                    <div className={`${isMobile ? 'text-center' : 'text-center md:text-right'} opacity-75 space-y-1`}>
                        <p>© {new Date().getFullYear()} {brandName}. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
