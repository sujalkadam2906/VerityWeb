import React, { useState, useRef } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import axios from 'axios';
import Icon from '@/Components/Icon';
import PublicSiteView from '@/Components/PublicSiteView';
import { WEBSITE_THEMES, WebsiteThemeId, getThemeTokens, normalizeThemeId } from '@/types/theme';
import { BrandSymbol } from '@/Components/BrandLogo';

interface ImageAsset {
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

interface OfferingItem {
    title: string;
    desc: string;
    badge?: string;
    features?: string[];
    image?: string | null;
    [key: string]: any;
}

interface AmenityItem {
    name: string;
    icon?: string;
    desc: string;
    [key: string]: any;
}

interface FaqItem {
    q: string;
    a: string;
    [key: string]: any;
}

interface Project {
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
    } | null;
}

interface EditorProps {
    project: Project;
    image_assets?: ImageAsset[];
}

export default function Editor({ project, image_assets = [] }: EditorProps) {
    const defaultSections = [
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

    const initialSections = project.sections_data?.sections || defaultSections;
    const [sections, setSections] = useState<string[]>(initialSections);
    const [selectedSection, setSelectedSection] = useState('Hero');
    const [hiddenSections, setHiddenSections] = useState<string[]>(
        project.sections_data?.hidden || []
    );

    // Active Tab in Editor Sidebar
    const [activeTab, setActiveTab] = useState<'content' | 'theme' | 'media' | 'structure'>('content');

    // Theme Settings
    const [activeTheme, setActiveTheme] = useState<WebsiteThemeId>(
        normalizeThemeId(project.theme_settings?.theme)
    );
    const [color, setColor] = useState(project.theme_settings?.color || '#8B6F47');
    const [font, setFont] = useState(project.theme_settings?.font || 'Playfair Display');
    const [spacing, setSpacing] = useState(project.theme_settings?.spacing || 48);

    // Content State
    const [headline, setHeadline] = useState(
        project.sections_data?.headline || project.name
    );
    const [subheadline, setSubheadline] = useState(
        project.sections_data?.subheadline ||
            project.description ||
            `Dedicated to serving ${project.city} with verified ${project.category} hospitality.`
    );
    const [heroBadge, setHeroBadge] = useState(
        project.sections_data?.hero_badge || `Verified ${project.category || 'Establishment'} · ${project.city}`
    );
    const [heroImage, setHeroImage] = useState<string | null>(
        project.sections_data?.hero_image || (image_assets.length > 0 ? image_assets[0].url : null)
    );
    const [cta, setCta] = useState(project.sections_data?.cta || (project.phone ? 'Call to Inquire' : 'Contact Us'));

    const [storyTitle, setStoryTitle] = useState(
        project.sections_data?.story_title || project.sections_data?.story_headline || `The Story of ${project.name}`
    );
    const [storyBody, setStoryBody] = useState(
        project.sections_data?.story_body || project.sections_data?.story_text || project.description || `Serving ${project.city} with authentic hospitality and dedicated care.`
    );

    const initialOfferings = (project.sections_data?.offerings || project.sections_data?.services || [
        {
            title: 'Deluxe Suite',
            desc: 'Spacious and thoughtfully appointed room with refined furnishings.',
            badge: 'Signature Choice',
            features: ['King Bed', 'City View', 'High-Speed Wi-Fi', 'Luxury Bath'],
            image: image_assets[0]?.url || null,
        },
        {
            title: 'Executive Room',
            desc: 'Designed for elevated comfort, workstation space, and premium amenities.',
            badge: 'Business & Leisure',
            features: ['Queen Bed', 'Ergonomic Desk', 'Climate Control'],
            image: image_assets[1]?.url || null,
        },
    ]) as OfferingItem[];
    const [offerings, setOfferings] = useState<OfferingItem[]>(initialOfferings);

    const initialAmenities = (project.sections_data?.amenities || [
        { name: 'High-Speed Wi-Fi', desc: 'Complimentary high-speed connection across all spaces.' },
        { name: '24/7 Front Desk', desc: 'Round-the-clock check-in and attentive personal service.' },
        { name: 'Dedicated Parking', desc: 'Secure on-premise parking for registered guests.' },
        { name: 'Climate Control', desc: 'Individually regulated heating and air conditioning.' },
    ]) as AmenityItem[];
    const [amenities, setAmenities] = useState<AmenityItem[]>(initialAmenities);

    const [gallery, setGallery] = useState<ImageAsset[]>(
        project.sections_data?.gallery || image_assets
    );

    const [policies, setPolicies] = useState(
        project.sections_data?.policies || {
            check_in: '3:00 PM',
            check_out: '11:00 AM',
            cancellation: 'Flexible cancellation available up to 24 hours prior to arrival.',
            house_rules: [
                'Smoke-free premises throughout all interior rooms',
                'Quiet hours observed between 10:00 PM and 7:00 AM',
            ],
        }
    );

    const [faqs, setFaqs] = useState<FaqItem[]>(
        project.sections_data?.faqs || [
            {
                q: `What are the check-in and check-out times at ${project.name}?`,
                a: 'Standard check-in begins at 3:00 PM and check-out is by 11:00 AM. Early arrivals can be requested in advance.',
            },
            {
                q: 'Is on-site parking available for guests?',
                a: 'Yes, secure parking is available for registered guests.',
            },
            {
                q: 'Is high-speed wireless internet included?',
                a: 'Complimentary high-speed Wi-Fi is accessible throughout the property.',
            },
        ]
    );

    const [locationTransit, setLocationTransit] = useState(
        project.sections_data?.location_transit || {
            address: project.sections_data?.address || project.address || '',
            city: project.city,
            transit_note: `Conveniently situated in ${project.city} with straightforward access to local transit.`,
        }
    );

    const [operatingHours, setOperatingHours] = useState(
        project.sections_data?.operating_hours || ''
    );
    const [address, setAddress] = useState(
        project.sections_data?.address || project.address || ''
    );
    const [phone, setPhone] = useState(
        project.sections_data?.phone || project.phone || ''
    );

    // Viewport & UI State
    const [device, setDevice] = useState<'Desktop' | 'Tablet' | 'Mobile'>('Desktop');
    const [previewMode, setPreviewMode] = useState(false);
    const [saveStatus, setSaveStatus] = useState('All changes saved');
    const [saveError, setSaveError] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Track unsaved content vs. theme state independently so theme auto-save never masks unsaved content edits
    const hasUnsavedContentRef = useRef(false);
    const hasUnsavedThemeRef = useRef(false);
    const pendingThemeCountRef = useRef(0);
    const themeReqSeqRef = useRef(0);

    // AI Generation Assistant
    const [prompt, setPrompt] = useState(`Polish headline and text for ${project.category} in ${project.city}`);
    const [isGenerating, setIsGenerating] = useState(false);
    const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);

    // Media Upload
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);

    const markDirty = () => {
        hasUnsavedContentRef.current = true;
        setSaveError(false);
        setSaveStatus('Unsaved changes');
    };

    const detectCategoryKey = (cat?: string): string => {
        const c = (cat || '').toLowerCase();
        if (/(hotel|motel|resort|lodge|lodging|inn|stay|guest\s*house|hostel|bed\s*(&|and)\s*breakfast|accommodation|suite|villa)/.test(c)) return 'lodging';
        if (/(restaurant|cafe|coffee|bar|bistro|dining|bakery|pizzeria|food|grill|pub|eatery)/.test(c)) return 'dining';
        if (/(clean|plumb|electr|repair|law|legal|consult|account|salon|barber|spa|auto|mechanic|dent|clinic|doctor|fitness|gym|landscap|architect|service|contractor)/.test(c)) return 'service';
        if (/(store|shop|boutique|market|retail|florist|jewel|books|hardware)/.test(c)) return 'retail';
        return 'general';
    };

    const buildSavePayload = () => ({
        sections_data: {
            sections,
            hidden: hiddenSections,
            headline,
            subheadline,
            hero_badge: heroBadge,
            hero_image: heroImage,
            cta,
            story_title: storyTitle,
            story_body: storyBody,
            offerings,
            services: offerings,
            amenities,
            gallery,
            policies,
            faqs,
            location_transit: locationTransit,
            operating_hours: operatingHours,
            address,
            phone,
            category_key: project.sections_data?.category_key || detectCategoryKey(project.category),
        } as any,
        theme_settings: {
            theme: activeTheme,
            color,
            font,
            spacing,
        } as any,
        theme: activeTheme,
    });

    const handleSave = () => {
        if (isSaving) return;
        setSaveError(false);
        setIsSaving(true);
        setSaveStatus('Saving changes...');

        router.patch(
            route('projects.update-sections', project.id),
            buildSavePayload(),
            {
                preserveScroll: true,
                onSuccess: () => {
                    hasUnsavedContentRef.current = false;
                    hasUnsavedThemeRef.current = false;
                    setIsSaving(false);
                    setSaveError(false);
                    setSaveStatus('All changes saved');
                },
                onError: () => {
                    setIsSaving(false);
                    setSaveError(true);
                    setSaveStatus('Save failed — please retry');
                },
            }
        );
    };

    const handleThemeSelect = (tId: WebsiteThemeId) => {
        const t = WEBSITE_THEMES[tId];
        setActiveTheme(tId);
        setColor(t.accentPrimary);
        setFont(t.fontHeading);
        setSaveError(false);
        setSaveStatus('Saving theme...');

        const reqSeq = ++themeReqSeqRef.current;
        pendingThemeCountRef.current += 1;
        hasUnsavedThemeRef.current = true;

        // Auto-save theme via axios so rapid clicks or concurrent content edits do not cancel or overwrite Inertia state
        axios
            .patch(route('projects.update-sections', project.id), {
                theme_settings: {
                    theme: tId,
                    color: t.accentPrimary,
                    font: t.fontHeading,
                    spacing,
                },
                theme: tId,
            })
            .then(() => {
                if (reqSeq === themeReqSeqRef.current) {
                    hasUnsavedThemeRef.current = false;
                    setSaveError(false);
                    setSaveStatus(
                        hasUnsavedContentRef.current
                            ? 'Theme saved · Unsaved content edits'
                            : 'Theme saved'
                    );
                }
            })
            .catch(() => {
                if (reqSeq === themeReqSeqRef.current) {
                    hasUnsavedThemeRef.current = true;
                    setSaveError(true);
                    setSaveStatus('Failed to save theme — will retry on Publish');
                }
            })
            .finally(() => {
                pendingThemeCountRef.current = Math.max(0, pendingThemeCountRef.current - 1);
            });
    };

    const handleGoToPublish = () => {
        if (isSaving) return;

        const needsSave =
            hasUnsavedContentRef.current ||
            hasUnsavedThemeRef.current ||
            pendingThemeCountRef.current > 0;

        if (needsSave) {
            setSaveError(false);
            setIsSaving(true);
            setSaveStatus('Saving changes...');
            // Invalidate any older pending theme status updates so they cannot overwrite navigation state
            themeReqSeqRef.current += 1;

            router.patch(
                route('projects.update-sections', project.id),
                buildSavePayload(),
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        hasUnsavedContentRef.current = false;
                        hasUnsavedThemeRef.current = false;
                        setIsSaving(false);
                        router.visit(route('projects.publish', project.id));
                    },
                    onError: () => {
                        setIsSaving(false);
                        setSaveError(true);
                        setSaveStatus('Save failed — please retry before publishing');
                    },
                }
            );
        } else {
            router.visit(route('projects.publish', project.id));
        }
    };

    // Reordering & Section Management
    const handleReorder = (name: string, delta: number) => {
        const curIndex = sections.indexOf(name);
        const nextIndex = curIndex + delta;
        if (nextIndex < 0 || nextIndex >= sections.length) return;
        const copy = [...sections];
        copy.splice(curIndex, 1);
        copy.splice(nextIndex, 0, name);
        setSections(copy);
        markDirty();
    };

    const toggleVisibility = (name: string) => {
        setHiddenSections((prev) =>
            prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
        );
        markDirty();
    };

    const handleAddSection = (newSection: string) => {
        if (!sections.includes(newSection)) {
            setSections([...sections, newSection]);
            setSelectedSection(newSection);
            markDirty();
        }
    };

    const handleDuplicateSection = (name: string) => {
        const copy = [...sections];
        const idx = copy.indexOf(name);
        if (idx !== -1) {
            const dupName = `${name} (Copy)`;
            copy.splice(idx + 1, 0, dupName);
            setSections(copy);
            setSelectedSection(dupName);
            markDirty();
        }
    };

    const handleDeleteSection = (name: string) => {
        if (sections.length <= 1) return;
        const filtered = sections.filter((s) => s !== name);
        setSections(filtered);
        setSelectedSection(filtered[0] || 'Hero');
        markDirty();
    };

    // Image Upload
    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        setIsUploading(true);

        const formData = new FormData();
        formData.append('image', files[0]);
        formData.append('category', 'gallery_photo');

        router.post(route('projects.images.store', project.id), formData, {
            onSuccess: () => {
                setIsUploading(false);
                setSaveStatus('Image uploaded');
                if (fileInputRef.current) fileInputRef.current.value = '';
            },
            onError: () => setIsUploading(false),
        });
    };

    // AI Regeneration
    const handleRunAi = async () => {
        if (!prompt.trim() || isGenerating) return;
        setIsGenerating(true);
        setAiSuggestion(null);

        try {
            const res = await axios.post(route('projects.regenerate-section', project.id), {
                section_name: selectedSection,
                prompt: prompt,
            });

            if (res.data?.success && res.data.sections_data) {
                const updated = res.data.sections_data;
                if (updated.headline) setHeadline(updated.headline);
                if (updated.subheadline) setSubheadline(updated.subheadline);
                if (updated.cta) setCta(updated.cta);
                if (updated.story_title) setStoryTitle(updated.story_title);
                if (updated.story_body) setStoryBody(updated.story_body);
                setAiSuggestion(res.data.suggestion || 'Section content synthesized.');
                markDirty();
            }
        } catch (e) {
            console.error('Failed to regenerate section:', e);
            setAiSuggestion(`Refined ${selectedSection} for ${project.name}`);
        } finally {
            setIsGenerating(false);
        }
    };

    // Construct Live Project Data for instant pixel-perfect preview
    const livePreviewData = {
        id: project.id,
        name: project.name,
        city: project.city,
        category: project.category,
        address: address,
        phone: phone,
        description: project.description,
        slug: project.slug,
        theme_settings: {
            theme: activeTheme,
            color: color,
            font: font,
            spacing: spacing,
        },
        sections_data: {
            sections: sections,
            hidden: hiddenSections,
            headline: headline,
            subheadline: subheadline,
            hero_badge: heroBadge,
            hero_image: heroImage,
            cta: cta,
            story_title: storyTitle,
            story_body: storyBody,
            offerings: offerings,
            services: offerings,
            amenities: amenities,
            gallery: gallery,
            policies: policies,
            faqs: faqs,
            location_transit: locationTransit,
            operating_hours: operatingHours,
            address: address,
            phone: phone,
        },
        image_assets: image_assets,
    };

    return (
        <div className="min-h-screen bg-slate-900 font-sans text-slate-100 flex flex-col">
            <Head title={`Website Studio Editor — ${project.name}`} />

            {/* TOP STUDIO TOOLBAR */}
            <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-950 px-5 lg:px-8 z-30">
                <div className="flex items-center gap-4">
                    <Link
                        href={route('dashboard')}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 shadow-sm transition"
                        title="Back to dashboard"
                    >
                        <BrandSymbol className="h-6 w-6" themeMode="dark" />
                    </Link>
                    <div>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                            <span>Websites</span>
                            <span className="text-slate-600">/</span>
                            <span className="font-semibold text-slate-200">{project.name}</span>
                            <span className="rounded bg-emerald-950/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 border border-emerald-800">
                                Engine 2.0
                            </span>
                        </div>
                        <p
                            className={`text-[11px] ${
                                saveError ? 'text-rose-400 font-medium' : 'text-slate-400'
                            }`}
                        >
                            {saveStatus}
                        </p>
                    </div>
                </div>

                {/* Viewport Width Switcher */}
                <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1">
                    {(['Desktop', 'Tablet', 'Mobile'] as const).map((d) => (
                        <button
                            key={d}
                            type="button"
                            onClick={() => setDevice(d)}
                            className={`flex h-8 items-center gap-1.5 px-3 rounded text-xs font-medium transition-colors ${
                                device === d
                                    ? 'bg-amber-600 text-white font-semibold shadow-sm'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            <span>{d === 'Desktop' ? '🖥️' : d === 'Tablet' ? '📱' : '📲'}</span>
                            <span className="hidden sm:inline">{d}</span>
                        </button>
                    ))}
                </div>

                {/* Actions: Save, Preview, Publish */}
                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={isSaving}
                        className="inline-flex h-9 items-center justify-center rounded-lg bg-slate-800 px-4 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50 transition-colors border border-slate-700"
                    >
                        {isSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                        type="button"
                        onClick={() => setPreviewMode(!previewMode)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors border border-slate-700"
                    >
                        <span>{previewMode ? 'Exit Full Preview' : 'Full Preview'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleGoToPublish}
                        disabled={isSaving}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-50 transition-colors"
                    >
                        <span>{isSaving ? 'Saving...' : 'Go to Publish'}</span>
                        <span>↗</span>
                    </button>
                </div>
            </header>

            {/* STUDIO WORKSPACE: DUAL PANE */}
            <div className="flex-1 flex overflow-hidden">
                {/* LEFT / CENTER: LIVE INTERACTIVE PREVIEW FRAME */}
                <div className="flex-1 bg-slate-950/80 p-4 sm:p-6 overflow-y-auto flex flex-col items-center justify-start">
                    {/* Viewport Frame */}
                    <div
                        className={`transition-all duration-300 overflow-hidden shadow-2xl flex flex-col ${
                            device === 'Mobile'
                                ? 'w-[390px] rounded-[36px] border-[10px] border-slate-800 my-4 bg-slate-900 ring-1 ring-slate-700/50 shrink-0'
                                : device === 'Tablet'
                                ? 'w-[768px] rounded-2xl border-4 border-slate-800 my-3 bg-slate-900 ring-1 ring-slate-700/50 shrink-0'
                                : 'w-full max-w-[1240px] rounded-xl border border-slate-800 bg-slate-900'
                        }`}
                    >
                        {/* Realistic Mobile Notch / Status Bar */}
                        {device === 'Mobile' && (
                            <div className="flex h-7 items-center justify-between px-6 pt-1 text-[10px] text-slate-400 bg-slate-900 shrink-0 select-none">
                                <span className="font-semibold text-slate-300">9:41</span>
                                <div className="h-3.5 w-24 rounded-full bg-slate-950 border border-slate-800/80" />
                                <div className="flex items-center gap-1.5 text-[9px] font-mono">
                                    <span>5G</span>
                                    <span>100%</span>
                                </div>
                            </div>
                        )}

                        {/* Browser Chrome Header */}
                        <div className="flex h-10 items-center justify-between border-b border-slate-800 bg-slate-900 px-4 text-xs text-slate-400 shrink-0">
                            <div className="flex gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
                                <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" />
                                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
                            </div>
                            <div className="flex items-center gap-2 rounded-md bg-slate-950 px-3 py-1 text-[11px] text-slate-300 border border-slate-800 truncate max-w-[200px] sm:max-w-xs">
                                <span className="text-emerald-400">🔒</span>
                                <span className="truncate">https://verityweb.onrender.com/sites/{project.slug}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">
                                {device === 'Mobile' ? '390 × 844 px' : device === 'Tablet' ? '768 × 1024 px' : 'Desktop 1240px'}
                            </span>
                        </div>

                        {/* Pixel-Perfect Live Rendered Component */}
                        <div className="max-h-[80vh] overflow-y-auto overflow-x-hidden bg-white">
                            <PublicSiteView
                                project={livePreviewData}
                                viewportMode={device.toLowerCase() as 'desktop' | 'tablet' | 'mobile'}
                            />
                        </div>
                    </div>
                </div>

                {/* RIGHT: STUDIO EDITING CONTROLS DRAWER (Hidden in Full Preview) */}
                {!previewMode && (
                    <aside className="w-96 shrink-0 border-l border-slate-800 bg-slate-900 flex flex-col overflow-hidden">
                        {/* Editor Sidebar Tabs */}
                        <div className="flex border-b border-slate-800 bg-slate-950 text-xs font-semibold">
                            <button
                                onClick={() => setActiveTab('content')}
                                className={`flex-1 py-3 text-center transition-colors border-b-2 ${
                                    activeTab === 'content'
                                        ? 'border-amber-500 text-amber-400 bg-slate-900/60'
                                        : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                Content
                            </button>
                            <button
                                onClick={() => setActiveTab('theme')}
                                className={`flex-1 py-3 text-center transition-colors border-b-2 ${
                                    activeTab === 'theme'
                                        ? 'border-amber-500 text-amber-400 bg-slate-900/60'
                                        : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                Themes
                            </button>
                            <button
                                onClick={() => setActiveTab('media')}
                                className={`flex-1 py-3 text-center transition-colors border-b-2 ${
                                    activeTab === 'media'
                                        ? 'border-amber-500 text-amber-400 bg-slate-900/60'
                                        : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                Media ({image_assets.length})
                            </button>
                            <button
                                onClick={() => setActiveTab('structure')}
                                className={`flex-1 py-3 text-center transition-colors border-b-2 ${
                                    activeTab === 'structure'
                                        ? 'border-amber-500 text-amber-400 bg-slate-900/60'
                                        : 'border-transparent text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                Sections
                            </button>
                        </div>

                        {/* TAB 1: SECTION CONTENT EDITING */}
                        {activeTab === 'content' && (
                            <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
                                <div>
                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                                        Active Section to Edit
                                    </label>
                                    <select
                                        value={selectedSection}
                                        onChange={(e) => setSelectedSection(e.target.value)}
                                        className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                                    >
                                        {sections.map((s) => (
                                            <option key={s} value={s}>{s}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* HERO FORM */}
                                {selectedSection === 'Hero' && (
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Headline</label>
                                            <input
                                                type="text"
                                                value={headline}
                                                onChange={(e) => { setHeadline(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Subheadline</label>
                                            <textarea
                                                rows={3}
                                                value={subheadline}
                                                onChange={(e) => { setSubheadline(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Hero Badge Text</label>
                                            <input
                                                type="text"
                                                value={heroBadge}
                                                onChange={(e) => { setHeroBadge(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">CTA Button Text</label>
                                            <input
                                                type="text"
                                                value={cta}
                                                onChange={(e) => { setCta(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Hero Image</label>
                                            {heroImage ? (
                                                <div className="relative rounded-lg overflow-hidden border border-slate-700 mb-2">
                                                    <img src={heroImage} alt="Hero" className="h-28 w-full object-cover" />
                                                    <button
                                                        onClick={() => { setHeroImage(null); markDirty(); }}
                                                        className="absolute top-2 right-2 rounded bg-black/70 px-2 py-1 text-[10px] text-white hover:bg-black"
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            ) : (
                                                <p className="text-[11px] text-slate-500 mb-2">No hero image assigned.</p>
                                            )}
                                            <button
                                                onClick={() => setActiveTab('media')}
                                                className="w-full py-2 rounded border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
                                            >
                                                Select from Media Library →
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* STORY FORM */}
                                {selectedSection === 'Story' && (
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Story Title</label>
                                            <input
                                                type="text"
                                                value={storyTitle}
                                                onChange={(e) => { setStoryTitle(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Story Narrative</label>
                                            <textarea
                                                rows={6}
                                                value={storyBody}
                                                onChange={(e) => { setStoryBody(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* ACCOMMODATIONS / OFFERINGS FORM */}
                                {(selectedSection === 'Accommodations' || selectedSection === 'Offerings' || selectedSection === 'Services' || selectedSection === 'Menu & Specialties') && (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold text-slate-300">Items ({offerings.length})</span>
                                            <button
                                                onClick={() => {
                                                    setOfferings([
                                                        ...offerings,
                                                        {
                                                            title: 'New Offering',
                                                            desc: 'Detailed description of room or service.',
                                                            badge: 'Featured',
                                                            features: ['Premium Feature 1', 'Premium Feature 2'],
                                                        },
                                                    ]);
                                                    markDirty();
                                                }}
                                                className="text-amber-400 hover:underline font-semibold"
                                            >
                                                + Add Item
                                            </button>
                                        </div>

                                        {offerings.map((item, idx) => (
                                            <div key={idx} className="p-3 rounded-lg border border-slate-800 bg-slate-950 space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <input
                                                        type="text"
                                                        value={item.title}
                                                        onChange={(e) => {
                                                            const copy = [...offerings];
                                                            copy[idx].title = e.target.value;
                                                            setOfferings(copy);
                                                            markDirty();
                                                        }}
                                                        className="font-bold text-white bg-transparent border-b border-slate-700 pb-1 focus:outline-none text-xs flex-1 mr-2"
                                                    />
                                                    <button
                                                        onClick={() => {
                                                            setOfferings(offerings.filter((_, i) => i !== idx));
                                                            markDirty();
                                                        }}
                                                        className="text-red-400 hover:text-red-300"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                                <input
                                                    type="text"
                                                    value={item.badge || ''}
                                                    placeholder="Badge e.g. Signature Suite"
                                                    onChange={(e) => {
                                                        const copy = [...offerings];
                                                        copy[idx].badge = e.target.value;
                                                        setOfferings(copy);
                                                        markDirty();
                                                    }}
                                                    className="w-full text-[11px] bg-slate-900 border border-slate-800 p-1.5 rounded text-amber-300"
                                                />
                                                <textarea
                                                    rows={2}
                                                    value={item.desc}
                                                    onChange={(e) => {
                                                        const copy = [...offerings];
                                                        copy[idx].desc = e.target.value;
                                                        setOfferings(copy);
                                                        markDirty();
                                                    }}
                                                    className="w-full text-xs bg-slate-900 border border-slate-800 p-1.5 rounded text-slate-300"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* AMENITIES FORM */}
                                {selectedSection === 'Amenities' && (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold text-slate-300">Amenities ({amenities.length})</span>
                                            <button
                                                onClick={() => {
                                                    setAmenities([
                                                        ...amenities,
                                                        { name: 'New Amenity', desc: 'Description of facility or service.' },
                                                    ]);
                                                    markDirty();
                                                }}
                                                className="text-amber-400 hover:underline font-semibold"
                                            >
                                                + Add Amenity
                                            </button>
                                        </div>

                                        {amenities.map((item, idx) => (
                                            <div key={idx} className="p-3 rounded-lg border border-slate-800 bg-slate-950 space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <input
                                                        type="text"
                                                        value={item.name}
                                                        onChange={(e) => {
                                                            const copy = [...amenities];
                                                            copy[idx].name = e.target.value;
                                                            setAmenities(copy);
                                                            markDirty();
                                                        }}
                                                        className="font-bold text-white bg-transparent border-b border-slate-700 pb-1 focus:outline-none text-xs flex-1 mr-2"
                                                    />
                                                    <button
                                                        onClick={() => {
                                                            setAmenities(amenities.filter((_, i) => i !== idx));
                                                            markDirty();
                                                        }}
                                                        className="text-red-400 hover:text-red-300"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                                <input
                                                    type="text"
                                                    value={item.desc}
                                                    onChange={(e) => {
                                                        const copy = [...amenities];
                                                        copy[idx].desc = e.target.value;
                                                        setAmenities(copy);
                                                        markDirty();
                                                    }}
                                                    className="w-full text-xs bg-slate-900 border border-slate-800 p-1.5 rounded text-slate-300"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* POLICIES FORM */}
                                {selectedSection === 'Policies' && (
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Check-in Time</label>
                                            <input
                                                type="text"
                                                value={policies.check_in || ''}
                                                onChange={(e) => {
                                                    setPolicies({ ...policies, check_in: e.target.value });
                                                    markDirty();
                                                }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Check-out Time</label>
                                            <input
                                                type="text"
                                                value={policies.check_out || ''}
                                                onChange={(e) => {
                                                    setPolicies({ ...policies, check_out: e.target.value });
                                                    markDirty();
                                                }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Cancellation Policy</label>
                                            <textarea
                                                rows={2}
                                                value={policies.cancellation || ''}
                                                onChange={(e) => {
                                                    setPolicies({ ...policies, cancellation: e.target.value });
                                                    markDirty();
                                                }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* FAQS FORM */}
                                {selectedSection === 'FAQs' && (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold text-slate-300">Questions ({faqs.length})</span>
                                            <button
                                                onClick={() => {
                                                    setFaqs([
                                                        ...faqs,
                                                        { q: 'New Question?', a: 'Grounded answer.' },
                                                    ]);
                                                    markDirty();
                                                }}
                                                className="text-amber-400 hover:underline font-semibold"
                                            >
                                                + Add FAQ
                                            </button>
                                        </div>

                                        {faqs.map((faq, idx) => (
                                            <div key={idx} className="p-3 rounded-lg border border-slate-800 bg-slate-950 space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <input
                                                        type="text"
                                                        value={faq.q}
                                                        onChange={(e) => {
                                                            const copy = [...faqs];
                                                            copy[idx].q = e.target.value;
                                                            setFaqs(copy);
                                                            markDirty();
                                                        }}
                                                        className="font-bold text-white bg-transparent border-b border-slate-700 pb-1 focus:outline-none text-xs flex-1 mr-2"
                                                    />
                                                    <button
                                                        onClick={() => {
                                                            setFaqs(faqs.filter((_, i) => i !== idx));
                                                            markDirty();
                                                        }}
                                                        className="text-red-400 hover:text-red-300"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                                <textarea
                                                    rows={2}
                                                    value={faq.a}
                                                    onChange={(e) => {
                                                        const copy = [...faqs];
                                                        copy[idx].a = e.target.value;
                                                        setFaqs(copy);
                                                        markDirty();
                                                    }}
                                                    className="w-full text-xs bg-slate-900 border border-slate-800 p-1.5 rounded text-slate-300"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* CONTACT & LOCATION FORM */}
                                {(selectedSection === 'Contact' || selectedSection === 'Location & Transit' || selectedSection === 'Hours & Location') && (
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Telephone</label>
                                            <input
                                                type="text"
                                                value={phone}
                                                onChange={(e) => { setPhone(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Street Address</label>
                                            <input
                                                type="text"
                                                value={address}
                                                onChange={(e) => { setAddress(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Operating Schedule</label>
                                            <input
                                                type="text"
                                                value={operatingHours}
                                                placeholder="e.g. 24/7 Front Desk or Mon-Sun: 9:00 AM - 10:00 PM"
                                                onChange={(e) => { setOperatingHours(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                        {selectedSection === 'Location & Transit' && (
                                            <div>
                                                <label className="block font-semibold text-slate-300 mb-1">Transit & Arrival Notes</label>
                                                <textarea
                                                    rows={2}
                                                    value={locationTransit?.transit_note || ''}
                                                    placeholder="e.g. Accessible via main highways with complimentary shuttle and on-site parking."
                                                    onChange={(e) => {
                                                        setLocationTransit({
                                                            ...locationTransit,
                                                            transit_note: e.target.value,
                                                        });
                                                        markDirty();
                                                    }}
                                                    className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* TAB 2: THEMES (DESIGN TOKEN SYSTEMS) */}
                        {activeTab === 'theme' && (
                            <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
                                <div>
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                                        Select Cohesive Theme
                                    </h4>
                                    <p className="text-[11px] text-slate-500 mb-4">
                                        Each system dynamically harmonizes typography, palette, radii, borders, and component styles.
                                    </p>

                                    <div className="space-y-3">
                                        {(['elegant-premium', 'modern-minimal', 'warm-classic', 'bold-contemporary'] as WebsiteThemeId[]).map((tId) => {
                                            const t = WEBSITE_THEMES[tId];
                                            const isSelected = normalizeThemeId(activeTheme) === normalizeThemeId(tId);
                                            return (
                                                <div
                                                    key={tId}
                                                    onClick={() => handleThemeSelect(tId)}
                                                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                                                        isSelected
                                                            ? 'border-amber-500 bg-slate-800 ring-2 ring-amber-500/30'
                                                            : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between mb-1.5">
                                                        <span className="font-bold text-white text-sm">{t.name}</span>
                                                        {isSelected && (
                                                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500 text-slate-950">
                                                                Active
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-[11px] text-slate-400 mb-3">{t.tagline}</p>

                                                    {/* Color & Font Preview Swatch */}
                                                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="h-4 w-4 rounded-full border border-black/20" style={{ backgroundColor: t.bgCanvas }} />
                                                            <span className="h-4 w-4 rounded-full border border-black/20" style={{ backgroundColor: t.accentPrimary }} />
                                                            <span className="h-4 w-4 rounded-full border border-black/20" style={{ backgroundColor: t.textPrimary }} />
                                                        </div>
                                                        <span className="text-[10px] text-slate-400 font-mono">
                                                            {t.fontCategory.toUpperCase()} · {t.radiusButton}
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 3: MEDIA LIBRARY */}
                        {activeTab === 'media' && (
                            <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                            Extracted & Uploaded Images
                                        </h4>
                                        <button
                                            onClick={() => fileInputRef.current?.click()}
                                            disabled={isUploading}
                                            className="px-2.5 py-1 rounded bg-amber-600 text-white font-semibold hover:bg-amber-500"
                                        >
                                            {isUploading ? 'Uploading…' : '+ Upload'}
                                        </button>
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            onChange={handleImageUpload}
                                            accept="image/*"
                                            className="hidden"
                                        />
                                    </div>

                                    {image_assets.length === 0 ? (
                                        <div className="p-6 text-center border border-dashed border-slate-800 rounded-xl text-slate-500">
                                            No images available. Upload a photo or PDF catalog to automatically extract assets.
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {image_assets.map((img) => (
                                                <div key={img.id} className="p-3 rounded-lg border border-slate-800 bg-slate-950 space-y-2">
                                                    <div className="relative h-28 w-full rounded overflow-hidden bg-slate-900">
                                                        <img src={img.url} alt={img.file_name} className="h-full w-full object-cover" />
                                                        {img.category && (
                                                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-mono bg-black/80 text-amber-300">
                                                                {img.category}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                                                        <span className="truncate max-w-[180px]">{img.file_name}</span>
                                                        {img.width && <span>{img.width}×{img.height}</span>}
                                                    </div>
                                                    <div className="flex gap-2 pt-1">
                                                        <button
                                                            onClick={() => { setHeroImage(img.url); markDirty(); }}
                                                            className="flex-1 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-semibold"
                                                        >
                                                            Set as Hero
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                if (!gallery.some((g) => g.id === img.id)) {
                                                                    setGallery([...gallery, img]);
                                                                    markDirty();
                                                                }
                                                            }}
                                                            className="flex-1 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-semibold"
                                                        >
                                                            Add to Gallery
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                if (confirm(`Delete image "${img.file_name}" from project assets?`)) {
                                                                    router.delete(route('projects.images.destroy', [project.id, img.id]), {
                                                                        preserveScroll: true,
                                                                        onSuccess: () => {
                                                                            setGallery(gallery.filter((g) => g.id !== img.id));
                                                                            if (heroImage === img.url) setHeroImage(null);
                                                                            setSaveStatus('Image deleted');
                                                                        },
                                                                    });
                                                                }
                                                            }}
                                                            className="px-2 py-1 rounded bg-red-950/70 hover:bg-red-900 border border-red-800/60 text-red-300 text-[10px] font-semibold"
                                                            title="Delete image asset"
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* TAB 4: SECTION STRUCTURE & ORDER */}
                        {activeTab === 'structure' && (
                            <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                            Section Layout Order
                                        </h4>
                                        <span className="text-[11px] text-slate-500">{sections.length} active</span>
                                    </div>

                                    <div className="space-y-1.5">
                                        {sections.map((s, idx) => (
                                            <div
                                                key={s}
                                                className={`flex items-center justify-between p-2 rounded-lg border transition-all ${
                                                    selectedSection === s
                                                        ? 'border-amber-500 bg-slate-800 font-semibold text-white'
                                                        : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                                                }`}
                                            >
                                                <button
                                                    onClick={() => setSelectedSection(s)}
                                                    className="flex-1 text-left text-xs truncate"
                                                >
                                                    {s}
                                                </button>

                                                <div className="flex items-center gap-1">
                                                    <button
                                                        onClick={() => handleReorder(s, -1)}
                                                        disabled={idx === 0}
                                                        className="p-1 hover:text-white disabled:opacity-30"
                                                        title="Move up"
                                                    >
                                                        ▲
                                                    </button>
                                                    <button
                                                        onClick={() => handleReorder(s, 1)}
                                                        disabled={idx === sections.length - 1}
                                                        className="p-1 hover:text-white disabled:opacity-30"
                                                        title="Move down"
                                                    >
                                                        ▼
                                                    </button>
                                                    <button
                                                        onClick={() => toggleVisibility(s)}
                                                        className={`p-1 ${hiddenSections.includes(s) ? 'text-slate-600' : 'text-slate-300'}`}
                                                        title="Toggle visibility"
                                                    >
                                                        {hiddenSections.includes(s) ? '🚫' : '👁️'}
                                                    </button>
                                                    <button
                                                        onClick={() => handleDuplicateSection(s)}
                                                        className="p-1 hover:text-amber-400"
                                                        title="Duplicate"
                                                    >
                                                        ⎘
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteSection(s)}
                                                        className="p-1 hover:text-red-400"
                                                        title="Delete"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Add Section Palette */}
                                    <div className="pt-6 border-t border-slate-800 mt-6">
                                        <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                                            Add Missing Section
                                        </h5>
                                        <div className="grid grid-cols-2 gap-2">
                                            {defaultSections
                                                .filter((ds) => !sections.includes(ds))
                                                .map((ds) => (
                                                    <button
                                                        key={ds}
                                                        onClick={() => handleAddSection(ds)}
                                                        className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-amber-300 text-left border border-slate-700"
                                                    >
                                                        + {ds}
                                                    </button>
                                                ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </aside>
                )}
            </div>
        </div>
    );
}
