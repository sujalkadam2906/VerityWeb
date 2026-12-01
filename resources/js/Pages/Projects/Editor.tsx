import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import axios from 'axios';
import PublicSiteView from '@/Components/PublicSiteView';
import { WEBSITE_THEMES, WebsiteThemeId, normalizeThemeId } from '@/types/theme';
import { BrandSymbol } from '@/Components/BrandLogo';

interface ImageAsset {
    id: number;
    file_name: string;
    title?: string;
    url: string;
    category?: string;
    sub_category?: string | null;
    quality_score?: number;
    page?: number | null;
    width?: number | null;
    height?: number | null;
    caption?: string;
    is_pdf_embedded?: boolean;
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

interface EditorSnapshot {
    sections: string[];
    hiddenSections: string[];
    headline: string;
    subheadline: string;
    heroBadge: string;
    heroImage: string | null;
    heroImagePos: 'center' | 'top' | 'bottom';
    heroImageFit: 'cover' | 'contain';
    cta: string;
    storyTitle: string;
    storyBody: string;
    offerings: OfferingItem[];
    amenities: AmenityItem[];
    gallery: ImageAsset[];
    policies: any;
    faqs: FaqItem[];
    locationTransit: any;
    operatingHours: string;
    address: string;
    phone: string;
    productShowcase: any;
}

interface TipItem {
    id: string;
    title: string;
    reason: string;
    actionLabel?: string;
    onApply?: () => void;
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
    sections_data: Record<string, any> | null;
}

interface EditorProps {
    project: Project;
    image_assets?: ImageAsset[];
}

function detectCategoryKey(cat?: string): string {
    const c = (cat || '').toLowerCase();
    if (/(hotel|motel|resort|lodge|lodging|inn|stay|guest\s*house|hostel|bed\s*(&|and)\s*breakfast|accommodation|suite|villa)/.test(c)) return 'lodging';
    if (/(restaurant|cafe|coffee|bar|bistro|dining|bakery|bake|pizzeria|food|grill|pub|eatery|patisserie|sweet)/.test(c)) return 'dining';
    if (/(clean|plumb|electr|repair|law|legal|consult|account|salon|barber|spa|auto|mechanic|dent|clinic|doctor|fitness|gym|landscap|architect|service|contractor)/.test(c)) return 'service';
    if (/(store|shop|boutique|retail|jewel|florist|flower|market|fashion|cloth)/.test(c)) return 'retail';
    return 'general';
}

function defaultSectionsForCategory(categoryKey: string): string[] {
    if (categoryKey === 'lodging') {
        return ['Hero', 'Story', 'Accommodations', 'Amenities', 'Gallery', 'Location & Transit', 'Policies', 'FAQs', 'Contact'];
    }
    if (categoryKey === 'dining') {
        return ['Hero', 'Story', 'Product Showcase', 'Menu & Specialties', 'Gallery', 'Location & Transit', 'FAQs', 'Contact'];
    }
    if (categoryKey === 'retail') {
        return ['Hero', 'Story', 'Product Showcase', 'Services', 'Gallery', 'Location & Transit', 'FAQs', 'Contact'];
    }
    return ['Hero', 'Story', 'Services', 'Gallery', 'Location & Transit', 'FAQs', 'Contact'];
}

export default function Editor({ project, image_assets = [] }: EditorProps) {
    const categoryKey = project.sections_data?.category_key || detectCategoryKey(project.category);
    const categoryDefaultSections = useMemo(() => defaultSectionsForCategory(categoryKey), [categoryKey]);

    const [sections, setSections] = useState<string[]>(
        project.sections_data?.sections || categoryDefaultSections
    );
    const [selectedSection, setSelectedSection] = useState<string>(
        (project.sections_data?.sections && project.sections_data.sections[0]) || 'Hero'
    );
    const [hiddenSections, setHiddenSections] = useState<string[]>(
        project.sections_data?.hidden || []
    );

    const [activeTab, setActiveTab] = useState<'content' | 'media' | 'theme' | 'structure'>('content');

    // Theme Settings
    const [activeTheme, setActiveTheme] = useState<WebsiteThemeId>(
        normalizeThemeId(project.theme_settings?.theme)
    );
    const [color, setColor] = useState(project.theme_settings?.color || '#8B6F47');
    const [font, setFont] = useState(project.theme_settings?.font || 'Playfair Display');
    const [spacing] = useState(project.theme_settings?.spacing || 48);

    // Content State
    const [headline, setHeadline] = useState(
        project.sections_data?.hero?.heading || project.sections_data?.headline || project.name
    );
    const [subheadline, setSubheadline] = useState(
        project.sections_data?.hero?.subheading ||
            project.sections_data?.subheadline ||
            project.description ||
            `Serving ${project.city} with verified ${project.category}.`
    );
    const [heroBadge, setHeroBadge] = useState(
        project.sections_data?.hero?.hero_badge ||
            project.sections_data?.hero_badge ||
            [project.category, project.city].filter(Boolean).join(' · ')
    );
    const initialHeroImage =
        project.sections_data?.hero?.image !== undefined
            ? project.sections_data.hero.image
            : project.sections_data?.hero_image !== undefined
                ? project.sections_data.hero_image
                : (image_assets[0]?.url ?? null);

    const [heroImage, setHeroImage] = useState<string | null>(initialHeroImage);
    const [heroImagePos, setHeroImagePos] = useState<'center' | 'top' | 'bottom'>(
        project.sections_data?.hero_image_position || 'center'
    );
    const [heroImageFit, setHeroImageFit] = useState<'cover' | 'contain'>(
        project.sections_data?.hero_image_fit || 'cover'
    );
    const [cta, setCta] = useState(
        project.sections_data?.hero?.cta_primary ||
            project.sections_data?.cta ||
            (project.phone ? 'Call to Inquire' : 'Contact Us')
    );

    const [storyTitle, setStoryTitle] = useState(
        project.sections_data?.about?.heading ||
            project.sections_data?.story_title ||
            project.sections_data?.story_headline ||
            `About ${project.name}`
    );
    const [storyBody, setStoryBody] = useState(
        project.sections_data?.about?.story_body ||
            project.sections_data?.story_body ||
            project.sections_data?.story_text ||
            project.description ||
            `Serving ${project.city} with dedicated care.`
    );

    const [offerings, setOfferings] = useState<OfferingItem[]>(
        (project.sections_data?.offerings || project.sections_data?.services || []) as OfferingItem[]
    );
    const [productShowcase, setProductShowcase] = useState<any>(
        project.sections_data?.product_showcase || null
    );
    const [amenities, setAmenities] = useState<AmenityItem[]>(
        (project.sections_data?.amenities || []) as AmenityItem[]
    );
    const [gallery, setGallery] = useState<ImageAsset[]>(
        project.sections_data?.gallery ?? image_assets
    );
    const [policies, setPolicies] = useState(
        project.sections_data?.policies || { check_in: '', check_out: '', cancellation: '' }
    );
    const [faqs, setFaqs] = useState<FaqItem[]>(project.sections_data?.faqs || []);
    const [locationTransit, setLocationTransit] = useState(
        project.sections_data?.location_transit || {
            address: project.sections_data?.address || project.address || '',
            city: project.city,
            transit_note: '',
        }
    );
    const [operatingHours, setOperatingHours] = useState(project.sections_data?.operating_hours || '');
    const [address, setAddress] = useState(project.sections_data?.address || project.address || '');
    const [phone, setPhone] = useState(project.sections_data?.phone || project.phone || '');

    // Viewport & UI State
    const [device, setDevice] = useState<'Desktop' | 'Tablet' | 'Mobile'>('Desktop');
    const [previewMode, setPreviewMode] = useState(false);
    const [saveStatus, setSaveStatus] = useState('All changes saved');
    const [saveError, setSaveError] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isDirty, setIsDirty] = useState(false);

    // Image Picker Modal / Inline Selector State
    const [pickingImageFor, setPickingImageFor] = useState<
        | { type: 'hero' }
        | { type: 'offering'; index: number }
        | { type: 'showcase'; index: number }
        | { type: 'gallery' }
        | null
    >(null);

    // Undo / Redo History
    const makeSnapshot = useCallback((): EditorSnapshot => ({
        sections,
        hiddenSections,
        headline,
        subheadline,
        heroBadge,
        heroImage,
        heroImagePos,
        heroImageFit,
        cta,
        storyTitle,
        storyBody,
        offerings: JSON.parse(JSON.stringify(offerings)),
        amenities: JSON.parse(JSON.stringify(amenities)),
        gallery: JSON.parse(JSON.stringify(gallery)),
        policies: JSON.parse(JSON.stringify(policies)),
        faqs: JSON.parse(JSON.stringify(faqs)),
        locationTransit: JSON.parse(JSON.stringify(locationTransit)),
        operatingHours,
        address,
        phone,
        productShowcase: productShowcase ? JSON.parse(JSON.stringify(productShowcase)) : null,
    }), [
        sections, hiddenSections, headline, subheadline, heroBadge, heroImage, heroImagePos, heroImageFit,
        cta, storyTitle, storyBody, offerings, amenities, gallery, policies, faqs, locationTransit,
        operatingHours, address, phone, productShowcase,
    ]);

    const [undoStack, setUndoStack] = useState<EditorSnapshot[]>([]);
    const [redoStack, setRedoStack] = useState<EditorSnapshot[]>([]);

    const pushUndo = useCallback(() => {
        setUndoStack((prev) => [...prev.slice(-19), makeSnapshot()]);
        setRedoStack([]);
    }, [makeSnapshot]);

    const applySnapshot = (snap: EditorSnapshot) => {
        setSections(snap.sections);
        setHiddenSections(snap.hiddenSections);
        setHeadline(snap.headline);
        setSubheadline(snap.subheadline);
        setHeroBadge(snap.heroBadge);
        setHeroImage(snap.heroImage);
        setHeroImagePos(snap.heroImagePos);
        setHeroImageFit(snap.heroImageFit);
        setCta(snap.cta);
        setStoryTitle(snap.storyTitle);
        setStoryBody(snap.storyBody);
        setOfferings(snap.offerings);
        setAmenities(snap.amenities);
        setGallery(snap.gallery);
        setPolicies(snap.policies);
        setFaqs(snap.faqs);
        setLocationTransit(snap.locationTransit);
        setOperatingHours(snap.operatingHours);
        setAddress(snap.address);
        setPhone(snap.phone);
        setProductShowcase(snap.productShowcase);
    };

    const handleUndo = () => {
        if (undoStack.length === 0) return;
        const prev = undoStack[undoStack.length - 1];
        setRedoStack((r) => [...r, makeSnapshot()]);
        setUndoStack((u) => u.slice(0, -1));
        applySnapshot(prev);
        markDirty();
    };

    const handleRedo = () => {
        if (redoStack.length === 0) return;
        const next = redoStack[redoStack.length - 1];
        setUndoStack((u) => [...u, makeSnapshot()]);
        setRedoStack((r) => r.slice(0, -1));
        applySnapshot(next);
        markDirty();
    };

    // Unsaved-changes refs & browser navigation guard
    const hasUnsavedContentRef = useRef(false);
    const hasUnsavedThemeRef = useRef(false);
    const pendingThemeCountRef = useRef(0);
    const themeReqSeqRef = useRef(0);

    const markDirty = () => {
        hasUnsavedContentRef.current = true;
        setIsDirty(true);
        setSaveError(false);
        setSaveStatus('Unsaved changes');
    };

    useEffect(() => {
        const onBeforeUnload = (e: BeforeUnloadEvent) => {
            if (hasUnsavedContentRef.current || hasUnsavedThemeRef.current) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
    }, []);

    // Media Upload
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);

    // Dismissed Tips
    const tipStorageKey = `verity_dismissed_tips_${project.id}`;
    const [dismissedTips, setDismissedTips] = useState<string[]>(() => {
        try {
            const raw = localStorage.getItem(tipStorageKey);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });

    const dismissTip = (tipId: string) => {
        const next = Array.from(new Set([...dismissedTips, tipId]));
        setDismissedTips(next);
        try {
            localStorage.setItem(tipStorageKey, JSON.stringify(next));
        } catch {
            // ignore storage errors
        }
    };

    // Track where every image URL is currently used (prevents accidental duplicate placement)
    const imageUsageMap = useMemo(() => {
        const usage: Record<string, string[]> = {};
        const add = (url: string | null | undefined, label: string) => {
            if (!url) return;
            if (!usage[url]) usage[url] = [];
            if (!usage[url].includes(label)) usage[url].push(label);
        };
        if (project.sections_data?.brand_identity?.logo_url) {
            add(project.sections_data.brand_identity.logo_url, 'Header Logo');
        }
        add(heroImage, 'Hero');
        offerings.forEach((o, i) => add(o.image, o.title || `Item ${i + 1}`));
        (productShowcase?.categories || []).forEach((c: any, i: number) =>
            add(c.image_url, c.category_name || `Category ${i + 1}`)
        );
        gallery.forEach((g) => add(g.url, 'Gallery'));
        return usage;
    }, [heroImage, offerings, productShowcase, gallery, project.sections_data]);

    const unusedImages = useMemo(
        () => image_assets.filter((img) => !imageUsageMap[img.url] && img.category !== 'logo' && img.category !== 'founder'),
        [image_assets, imageUsageMap]
    );

    // Contextual Improvement Assistant (lightweight, grounded, zero-hallucination)
    const suggestions = useMemo<TipItem[]>(() => {
        const list: TipItem[] = [];

        if (!cta || cta.trim().length < 3 || cta.toLowerCase() === 'learn more') {
            list.push({
                id: 'clear-cta',
                title: 'Use a clearer call-to-action button',
                reason: 'A direct action label helps visitors take the next step right away.',
                actionLabel: phone ? 'Set "Call to Inquire"' : 'Set "Contact Us"',
                onApply: () => {
                    pushUndo();
                    setCta(phone ? 'Call to Inquire' : 'Contact Us');
                    markDirty();
                },
            });
        }

        if (!operatingHours?.trim()) {
            list.push({
                id: 'add-hours',
                title: 'Add your opening hours',
                reason: 'Customers check operating hours before visiting or calling.',
                actionLabel: 'Edit Hours',
                onApply: () => {
                    setSelectedSection(sections.includes('Contact') ? 'Contact' : sections[0]);
                    setActiveTab('content');
                },
            });
        }

        if (!phone?.trim()) {
            list.push({
                id: 'add-phone',
                title: 'Add a visible contact phone number',
                reason: 'A clickable phone button makes it easy for mobile visitors to reach you.',
                actionLabel: 'Add Phone',
                onApply: () => {
                    setSelectedSection(sections.includes('Contact') ? 'Contact' : sections[0]);
                    setActiveTab('content');
                },
            });
        }

        // Check for duplicate image placement across Hero / Offerings / Gallery
        const duplicateUrls = Object.entries(imageUsageMap).filter(([, places]) => places.length > 1);
        if (duplicateUrls.length > 0) {
            list.push({
                id: 'dedup-images',
                title: `${duplicateUrls.length} image(s) appear in multiple sections`,
                reason: 'Keeping each photo in a single place avoids repetitive galleries.',
                actionLabel: 'Remove Duplicates',
                onApply: () => {
                    pushUndo();
                    const primaryUsed = new Set<string>();
                    if (heroImage) primaryUsed.add(heroImage);
                    offerings.forEach((o) => { if (o.image) primaryUsed.add(o.image); });
                    (productShowcase?.categories || []).forEach((c: any) => { if (c.image_url) primaryUsed.add(c.image_url); });
                    setGallery((prev) => prev.filter((g) => !primaryUsed.has(g.url)));
                    markDirty();
                },
            });
        }

        // Check offerings without images when unused images are available
        const missingOfferingImgIdx = offerings.findIndex((o) => !o.image);
        if (missingOfferingImgIdx !== -1 && unusedImages.length > 0) {
            list.push({
                id: 'assign-offering-img',
                title: categoryKey === 'lodging' ? 'Add a photo to your room card' : 'Add a photo to your featured item',
                reason: 'Real photos build trust and improve engagement.',
                actionLabel: 'Auto-Assign Photo',
                onApply: () => {
                    pushUndo();
                    const copy = [...offerings];
                    let pool = [...unusedImages];
                    copy.forEach((item, idx) => {
                        if (!item.image && pool.length > 0) {
                            copy[idx] = { ...item, image: pool[0].url };
                            pool = pool.slice(1);
                        }
                    });
                    setOfferings(copy);
                    markDirty();
                },
            });
        }

        if (hiddenSections.includes('Gallery') && gallery.length > 0) {
            list.push({
                id: 'unhide-gallery',
                title: 'Show your Photo Gallery section',
                reason: 'You have unused business photos ready to showcase.',
                actionLabel: 'Show Gallery',
                onApply: () => {
                    pushUndo();
                    setHiddenSections((prev) => prev.filter((s) => s !== 'Gallery'));
                    markDirty();
                },
            });
        }

        return list.filter((t) => !dismissedTips.includes(t.id)).slice(0, 3);
    }, [cta, operatingHours, phone, imageUsageMap, unusedImages, offerings, hiddenSections, gallery, categoryKey, dismissedTips, sections, heroImage, productShowcase, pushUndo]);

    // Build full save payload preserving all existing sections_data keys
    const buildSavePayload = () => {
        const existing = project.sections_data || {};
        return {
            sections_data: {
                ...existing,
                sections,
                hidden: hiddenSections,
                headline,
                subheadline,
                hero_badge: heroBadge,
                hero_image: heroImage,
                hero_image_position: heroImagePos,
                hero_image_fit: heroImageFit,
                cta,
                hero: {
                    ...(existing.hero || {}),
                    heading: headline,
                    subheading: subheadline,
                    description: subheadline,
                    hero_badge: heroBadge,
                    cta_primary: cta,
                    image: heroImage,
                },
                story_title: storyTitle,
                story_body: storyBody,
                about: {
                    ...(existing.about || {}),
                    heading: storyTitle,
                    story_body: storyBody,
                },
                offerings,
                services: offerings,
                product_showcase: productShowcase,
                amenities,
                gallery,
                policies,
                faqs,
                location_transit: locationTransit,
                operating_hours: operatingHours,
                address,
                phone,
                contact: {
                    ...(existing.contact || {}),
                    name: project.name,
                    phone: phone || null,
                    address: address || null,
                    city: project.city,
                    hours: operatingHours || null,
                },
                category_key: categoryKey,
            } as any,
            theme_settings: {
                theme: activeTheme,
                color,
                font,
                spacing,
            } as any,
            theme: activeTheme,
        };
    };

    const handleSave = () => {
        if (isSaving) return;
        setSaveError(false);
        setIsSaving(true);
        setSaveStatus('Saving changes...');

        router.patch(route('projects.update-sections', project.id), buildSavePayload(), {
            preserveScroll: true,
            onSuccess: () => {
                hasUnsavedContentRef.current = false;
                hasUnsavedThemeRef.current = false;
                setIsDirty(false);
                setIsSaving(false);
                setSaveError(false);
                setSaveStatus('All changes saved');
            },
            onError: () => {
                setIsSaving(false);
                setSaveError(true);
                setSaveStatus('Save failed — please retry');
            },
        });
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

        axios
            .patch(route('projects.update-sections', project.id), {
                theme_settings: { theme: tId, color: t.accentPrimary, font: t.fontHeading, spacing },
                theme: tId,
            })
            .then(() => {
                if (reqSeq === themeReqSeqRef.current) {
                    hasUnsavedThemeRef.current = false;
                    setSaveError(false);
                    setSaveStatus(hasUnsavedContentRef.current ? 'Theme saved · Unsaved content edits' : 'Theme saved');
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
        const needsSave = hasUnsavedContentRef.current || hasUnsavedThemeRef.current || pendingThemeCountRef.current > 0;

        if (needsSave) {
            setSaveError(false);
            setIsSaving(true);
            setSaveStatus('Saving changes...');
            themeReqSeqRef.current += 1;

            router.patch(route('projects.update-sections', project.id), buildSavePayload(), {
                preserveScroll: true,
                onSuccess: () => {
                    hasUnsavedContentRef.current = false;
                    hasUnsavedThemeRef.current = false;
                    setIsDirty(false);
                    setIsSaving(false);
                    router.visit(route('projects.publish', project.id));
                },
                onError: () => {
                    setIsSaving(false);
                    setSaveError(true);
                    setSaveStatus('Save failed — please retry before publishing');
                },
            });
        } else {
            router.visit(route('projects.publish', project.id));
        }
    };

    // Assign an image to a target slot while automatically preventing duplicate placement
    const assignImageToSlot = (img: ImageAsset, target: NonNullable<typeof pickingImageFor>) => {
        pushUndo();

        // Remove this URL from any other slot to enforce uniqueness
        if (target.type !== 'hero' && heroImage === img.url) {
            setHeroImage(null);
        }
        if (target.type !== 'gallery') {
            setGallery((prev) => prev.filter((g) => g.url !== img.url));
        }
        setOfferings((prev) =>
            prev.map((o, idx) =>
                target.type === 'offering' && idx === target.index
                    ? { ...o, image: img.url }
                    : o.image === img.url
                        ? { ...o, image: null }
                        : o
            )
        );
        if (productShowcase?.categories) {
            setProductShowcase((prev: any) => ({
                ...prev,
                categories: prev.categories.map((c: any, idx: number) =>
                    target.type === 'showcase' && idx === target.index
                        ? { ...c, image_url: img.url }
                        : c.image_url === img.url
                            ? { ...c, image_url: null }
                            : c
                ),
            }));
        }

        if (target.type === 'hero') {
            setHeroImage(img.url);
        } else if (target.type === 'gallery') {
            if (!gallery.some((g) => g.url === img.url)) {
                setGallery((prev) => [...prev, img]);
            }
        }

        setPickingImageFor(null);
        markDirty();
    };

    // Reordering & Section Management
    const handleReorder = (name: string, delta: number) => {
        const curIndex = sections.indexOf(name);
        const nextIndex = curIndex + delta;
        if (nextIndex < 0 || nextIndex >= sections.length) return;
        pushUndo();
        const copy = [...sections];
        copy.splice(curIndex, 1);
        copy.splice(nextIndex, 0, name);
        setSections(copy);
        markDirty();
    };

    const toggleVisibility = (name: string) => {
        pushUndo();
        setHiddenSections((prev) =>
            prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
        );
        markDirty();
    };

    const handleAddSection = (newSection: string) => {
        if (!sections.includes(newSection)) {
            pushUndo();
            setSections([...sections, newSection]);
            setSelectedSection(newSection);
            markDirty();
        }
    };

    const handleDeleteSection = (name: string) => {
        if (sections.length <= 1) return;
        pushUndo();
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

        router.post(route('projects.images.store', project.id), formData, {
            preserveScroll: true,
            onSuccess: () => {
                setIsUploading(false);
                setSaveStatus('Image uploaded & analyzed');
                if (fileInputRef.current) fileInputRef.current.value = '';
            },
            onError: () => {
                setIsUploading(false);
                setSaveError(true);
                setSaveStatus('Upload failed — check file type/size');
            },
        });
    };

    const livePreviewData = {
        id: project.id,
        name: project.name,
        city: project.city,
        category: project.category,
        address,
        phone,
        description: project.description,
        slug: project.slug,
        theme_settings: { theme: activeTheme, color, font, spacing },
        sections_data: {
            ...(project.sections_data || {}),
            sections,
            hidden: hiddenSections,
            headline,
            subheadline,
            hero_badge: heroBadge,
            hero_image: heroImage,
            hero_image_position: heroImagePos,
            hero_image_fit: heroImageFit,
            cta,
            hero: {
                ...(project.sections_data?.hero || {}),
                heading: headline,
                subheading: subheadline,
                hero_badge: heroBadge,
                cta_primary: cta,
                image: heroImage,
            },
            story_title: storyTitle,
            story_body: storyBody,
            about: {
                ...(project.sections_data?.about || {}),
                heading: storyTitle,
                story_body: storyBody,
            },
            offerings,
            services: offerings,
            product_showcase: productShowcase,
            amenities,
            gallery,
            policies,
            faqs,
            location_transit: locationTransit,
            operating_hours: operatingHours,
            address,
            phone,
            contact: {
                ...(project.sections_data?.contact || {}),
                name: project.name,
                phone,
                address,
                city: project.city,
                hours: operatingHours,
            },
        },
        image_assets,
    };

    const isOfferingsSection = ['Accommodations', 'Offerings', 'Services', 'Menu & Specialties', 'Featured Products', 'Our Services'].includes(selectedSection);
    const isContactSection = ['Contact', 'Location & Transit', 'Hours & Location'].includes(selectedSection);

    return (
        <div className="min-h-screen bg-slate-900 font-sans text-slate-100 flex flex-col">
            <Head title={`Website Editor — ${project.name}`} />

            {/* TOP TOOLBAR */}
            <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-950 px-4 lg:px-6 z-30 gap-2">
                <div className="flex items-center gap-3 min-w-0">
                    <Link
                        href={route('dashboard')}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 transition"
                        title="Back to dashboard"
                    >
                        <BrandSymbol className="h-5 w-5" themeMode="dark" />
                    </Link>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                            <span className="font-semibold text-slate-100 truncate max-w-[180px] sm:max-w-xs">{project.name}</span>
                            {isDirty && (
                                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 border border-amber-500/30">
                                    Unsaved
                                </span>
                            )}
                        </div>
                        <p className={`text-[11px] truncate ${saveError ? 'text-rose-400 font-medium' : 'text-slate-400'}`}>
                            {saveStatus}
                        </p>
                    </div>
                </div>

                {/* Viewport Switcher */}
                <div className="hidden md:flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1">
                    {(['Desktop', 'Tablet', 'Mobile'] as const).map((d) => (
                        <button
                            key={d}
                            type="button"
                            onClick={() => setDevice(d)}
                            className={`flex h-7 items-center gap-1 px-2.5 rounded text-xs font-medium transition-colors ${
                                device === d ? 'bg-amber-600 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            <span>{d === 'Desktop' ? '🖥️' : d === 'Tablet' ? '📱' : '📲'}</span>
                            <span>{d}</span>
                        </button>
                    ))}
                </div>

                {/* Actions: Undo, Redo, Save, Preview, Publish */}
                <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 p-0.5">
                        <button
                            type="button"
                            onClick={handleUndo}
                            disabled={undoStack.length === 0}
                            title="Undo"
                            className="h-7 px-2 text-xs text-slate-300 hover:text-white disabled:opacity-30"
                        >
                            ↶ Undo
                        </button>
                        <button
                            type="button"
                            onClick={handleRedo}
                            disabled={redoStack.length === 0}
                            title="Redo"
                            className="h-7 px-2 text-xs text-slate-300 hover:text-white disabled:opacity-30 border-l border-slate-800"
                        >
                            ↷ Redo
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={isSaving}
                        className="inline-flex h-8 items-center justify-center rounded-lg bg-slate-800 px-3 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-50 border border-slate-700"
                    >
                        {isSaving ? 'Saving…' : 'Save'}
                    </button>
                    <button
                        type="button"
                        onClick={() => setPreviewMode(!previewMode)}
                        className="inline-flex h-8 items-center rounded-lg bg-slate-800 px-3 text-xs font-medium text-slate-200 hover:bg-slate-700 border border-slate-700"
                    >
                        {previewMode ? 'Edit' : 'Preview'}
                    </button>
                    <button
                        type="button"
                        onClick={handleGoToPublish}
                        disabled={isSaving}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                        <span>{isSaving ? 'Saving…' : 'Publish'}</span>
                        <span>↗</span>
                    </button>
                </div>
            </header>

            {/* WORKSPACE */}
            <div className="flex-1 flex overflow-hidden">
                {/* LIVE PREVIEW */}
                <div className="flex-1 bg-slate-950/80 p-4 sm:p-6 overflow-y-auto flex flex-col items-center justify-start">
                    <div
                        className={`transition-all duration-300 overflow-hidden shadow-2xl flex flex-col ${
                            device === 'Mobile'
                                ? 'w-[390px] rounded-[36px] border-[10px] border-slate-800 my-4 bg-slate-900 ring-1 ring-slate-700/50 shrink-0'
                                : device === 'Tablet'
                                    ? 'w-[768px] rounded-2xl border-4 border-slate-800 my-3 bg-slate-900 ring-1 ring-slate-700/50 shrink-0'
                                    : 'w-full max-w-[1240px] rounded-xl border border-slate-800 bg-slate-900'
                        }`}
                    >
                        <div className="flex h-9 items-center justify-between border-b border-slate-800 bg-slate-900 px-4 text-xs text-slate-400 shrink-0">
                            <div className="flex gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
                                <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" />
                                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
                            </div>
                            <div className="rounded bg-slate-950 px-3 py-0.5 text-[11px] text-slate-300 border border-slate-800 truncate max-w-xs">
                                🔒 /sites/{project.slug}
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">{device}</span>
                        </div>

                        <div className="max-h-[82vh] overflow-y-auto overflow-x-hidden bg-white">
                            <PublicSiteView
                                project={livePreviewData}
                                viewportMode={device.toLowerCase() as 'desktop' | 'tablet' | 'mobile'}
                                onSelectSection={(sec) => {
                                    setSelectedSection(sec);
                                    setActiveTab('content');
                                }}
                            />
                        </div>
                    </div>
                </div>

                {/* RIGHT EDITOR PANEL */}
                {!previewMode && (
                    <aside className="w-[400px] shrink-0 border-l border-slate-800 bg-slate-900 flex flex-col overflow-hidden">
                        {/* Tabs */}
                        <div className="flex border-b border-slate-800 bg-slate-950 text-xs font-semibold">
                            {([
                                ['content', 'Edit'],
                                ['media', `Media (${image_assets.length})`],
                                ['theme', 'Style'],
                                ['structure', 'Sections'],
                            ] as const).map(([key, label]) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => { setActiveTab(key); setPickingImageFor(null); }}
                                    className={`flex-1 py-3 text-center transition-colors border-b-2 ${
                                        activeTab === key
                                            ? 'border-amber-500 text-amber-400 bg-slate-900/60'
                                            : 'border-transparent text-slate-400 hover:text-slate-200'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        {/* TAB 1: CONTENT & SMART TIPS */}
                        {activeTab === 'content' && (
                            <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
                                {/* Contextual Smart Tips */}
                                {suggestions.length > 0 && (
                                    <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                                                💡 Helpful Tips ({suggestions.length})
                                            </span>
                                        </div>
                                        {suggestions.map((tip) => (
                                            <div key={tip.id} className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-1.5">
                                                <div className="flex items-start justify-between gap-2">
                                                    <p className="font-semibold text-slate-100 leading-snug">{tip.title}</p>
                                                    <button
                                                        type="button"
                                                        onClick={() => dismissTip(tip.id)}
                                                        className="text-[10px] text-slate-500 hover:text-slate-300 shrink-0"
                                                        title="Dismiss tip"
                                                    >
                                                        Dismiss
                                                    </button>
                                                </div>
                                                <p className="text-[11px] text-slate-400">{tip.reason}</p>
                                                {tip.actionLabel && tip.onApply && (
                                                    <button
                                                        type="button"
                                                        onClick={tip.onApply}
                                                        className="mt-1 inline-flex items-center rounded bg-amber-600/90 hover:bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-white"
                                                    >
                                                        {tip.actionLabel}
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Section Quick Pills */}
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                                        Choose a Section to Edit
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {sections.filter((s) => !hiddenSections.includes(s)).map((s) => (
                                            <button
                                                key={s}
                                                type="button"
                                                onClick={() => { setSelectedSection(s); setPickingImageFor(null); }}
                                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors border ${
                                                    selectedSection === s
                                                        ? 'bg-amber-600 text-white border-amber-500 font-semibold'
                                                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                                                }`}
                                            >
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Inline Image Picker Overlay */}
                                {pickingImageFor && (
                                    <div className="rounded-xl border border-amber-500/40 bg-slate-950 p-3 space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold text-amber-300">Select an Image</span>
                                            <button
                                                type="button"
                                                onClick={() => setPickingImageFor(null)}
                                                className="text-slate-400 hover:text-white text-[11px]"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                        {image_assets.length === 0 ? (
                                            <p className="text-slate-400 text-[11px]">No uploaded images yet. Upload one in the Media tab.</p>
                                        ) : (
                                            <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                                                {image_assets.map((img) => {
                                                    const usedIn = imageUsageMap[img.url] || [];
                                                    return (
                                                        <button
                                                            key={img.id}
                                                            type="button"
                                                            onClick={() => assignImageToSlot(img, pickingImageFor)}
                                                            className="text-left rounded-lg border border-slate-800 bg-slate-900 hover:border-amber-500 overflow-hidden transition"
                                                        >
                                                            <img src={img.url} alt={img.file_name} className="h-20 w-full object-cover" />
                                                            <div className="p-1.5">
                                                                <p className="text-[10px] text-slate-200 truncate">{img.title || img.file_name}</p>
                                                                <p className="text-[9px] text-slate-400 truncate">
                                                                    {usedIn.length > 0 ? `Moves from: ${usedIn.join(', ')}` : (img.sub_category || img.category || 'Available')}
                                                                </p>
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* HERO */}
                                {selectedSection === 'Hero' && (
                                    <div className="space-y-3.5">
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Main Headline</label>
                                            <input
                                                type="text"
                                                value={headline}
                                                onChange={(e) => { setHeadline(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:border-amber-500 focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Description</label>
                                            <textarea
                                                rows={3}
                                                value={subheadline}
                                                onChange={(e) => { setSubheadline(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:border-amber-500 focus:outline-none"
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="block font-semibold text-slate-300 mb-1">Top Badge</label>
                                                <input
                                                    type="text"
                                                    value={heroBadge}
                                                    onChange={(e) => { setHeroBadge(e.target.value); markDirty(); }}
                                                    className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:border-amber-500 focus:outline-none"
                                                />
                                            </div>
                                            <div>
                                                <label className="block font-semibold text-slate-300 mb-1">Button Text</label>
                                                <input
                                                    type="text"
                                                    value={cta}
                                                    onChange={(e) => { setCta(e.target.value); markDirty(); }}
                                                    className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:border-amber-500 focus:outline-none"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Hero Photo</label>
                                            {heroImage ? (
                                                <div className="space-y-2">
                                                    <div className="relative rounded-lg overflow-hidden border border-slate-700">
                                                        <img
                                                            src={heroImage}
                                                            alt="Hero"
                                                            className={`h-32 w-full ${heroImageFit === 'contain' ? 'object-contain bg-slate-950' : 'object-cover'} ${
                                                                heroImagePos === 'top' ? 'object-top' : heroImagePos === 'bottom' ? 'object-bottom' : 'object-center'
                                                            }`}
                                                        />
                                                        <div className="absolute top-2 right-2 flex gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => setPickingImageFor({ type: 'hero' })}
                                                                className="rounded bg-black/75 px-2 py-1 text-[10px] text-white hover:bg-black"
                                                            >
                                                                Replace
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => { pushUndo(); setHeroImage(null); markDirty(); }}
                                                                className="rounded bg-red-900/85 px-2 py-1 text-[10px] text-white hover:bg-red-800"
                                                            >
                                                                Remove
                                                            </button>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center justify-between gap-2 text-[11px]">
                                                        <div className="flex items-center gap-1">
                                                            <span className="text-slate-400">Crop:</span>
                                                            {(['top', 'center', 'bottom'] as const).map((pos) => (
                                                                <button
                                                                    key={pos}
                                                                    type="button"
                                                                    onClick={() => { setHeroImagePos(pos); markDirty(); }}
                                                                    className={`px-2 py-0.5 rounded capitalize ${
                                                                        heroImagePos === pos ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300'
                                                                    }`}
                                                                >
                                                                    {pos}
                                                                </button>
                                                            ))}
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => { setHeroImageFit(heroImageFit === 'cover' ? 'contain' : 'cover'); markDirty(); }}
                                                            className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
                                                        >
                                                            {heroImageFit === 'cover' ? 'Fill Frame' : 'Fit Whole'}
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => setPickingImageFor({ type: 'hero' })}
                                                    className="w-full py-2.5 rounded-lg border border-dashed border-slate-700 bg-slate-950 text-slate-300 hover:border-amber-500"
                                                >
                                                    + Choose Hero Photo
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* STORY */}
                                {selectedSection === 'Story' && (
                                    <div className="space-y-3.5">
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Section Title</label>
                                            <input
                                                type="text"
                                                value={storyTitle}
                                                onChange={(e) => { setStoryTitle(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:border-amber-500 focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Business Story</label>
                                            <textarea
                                                rows={6}
                                                value={storyBody}
                                                onChange={(e) => { setStoryBody(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:border-amber-500 focus:outline-none"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* PRODUCT SHOWCASE */}
                                {selectedSection === 'Product Showcase' && productShowcase?.categories && (
                                    <div className="space-y-3">
                                        <p className="font-semibold text-slate-300">Product Categories ({productShowcase.categories.length})</p>
                                        {productShowcase.categories.map((cat: any, idx: number) => (
                                            <div key={idx} className="p-3 rounded-lg border border-slate-800 bg-slate-950 space-y-2">
                                                <input
                                                    type="text"
                                                    value={cat.category_name}
                                                    onChange={(e) => {
                                                        const cats = [...productShowcase.categories];
                                                        cats[idx] = { ...cats[idx], category_name: e.target.value };
                                                        setProductShowcase({ ...productShowcase, categories: cats });
                                                        markDirty();
                                                    }}
                                                    className="w-full font-bold text-white bg-transparent border-b border-slate-700 pb-1 focus:outline-none"
                                                />
                                                <textarea
                                                    rows={2}
                                                    value={cat.description || ''}
                                                    onChange={(e) => {
                                                        const cats = [...productShowcase.categories];
                                                        cats[idx] = { ...cats[idx], description: e.target.value };
                                                        setProductShowcase({ ...productShowcase, categories: cats });
                                                        markDirty();
                                                    }}
                                                    className="w-full bg-slate-900 border border-slate-800 p-1.5 rounded text-slate-300"
                                                />
                                                <div className="flex items-center gap-2">
                                                    {cat.image_url && (
                                                        <img src={cat.image_url} alt={cat.category_name} className="h-12 w-16 rounded object-cover border border-slate-700" />
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => setPickingImageFor({ type: 'showcase', index: idx })}
                                                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
                                                    >
                                                        {cat.image_url ? 'Replace Photo' : '+ Add Photo'}
                                                    </button>
                                                    {cat.image_url && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                pushUndo();
                                                                const cats = [...productShowcase.categories];
                                                                cats[idx] = { ...cats[idx], image_url: null };
                                                                setProductShowcase({ ...productShowcase, categories: cats });
                                                                markDirty();
                                                            }}
                                                            className="px-2 py-1 rounded bg-red-950/70 text-red-300 text-[11px]"
                                                        >
                                                            Remove
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* OFFERINGS / ACCOMMODATIONS / SERVICES */}
                                {isOfferingsSection && (
                                    <div className="space-y-3.5">
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold text-slate-300">{selectedSection} ({offerings.length})</span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    pushUndo();
                                                    setOfferings([
                                                        ...offerings,
                                                        {
                                                            title: categoryKey === 'lodging' ? 'New Room Type' : 'New Item',
                                                            desc: 'Describe this offering using verified details.',
                                                            badge: 'Featured',
                                                            features: [],
                                                            image: null,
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
                                                <div className="flex items-center justify-between gap-2">
                                                    <input
                                                        type="text"
                                                        value={item.title}
                                                        onChange={(e) => {
                                                            const copy = [...offerings];
                                                            copy[idx] = { ...copy[idx], title: e.target.value };
                                                            setOfferings(copy);
                                                            markDirty();
                                                        }}
                                                        className="font-bold text-white bg-transparent border-b border-slate-700 pb-1 focus:outline-none flex-1"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            pushUndo();
                                                            setOfferings(offerings.filter((_, i) => i !== idx));
                                                            markDirty();
                                                        }}
                                                        className="text-red-400 hover:text-red-300 px-1"
                                                        title="Remove item"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                                <input
                                                    type="text"
                                                    value={item.badge || ''}
                                                    placeholder="Label (e.g. Popular)"
                                                    onChange={(e) => {
                                                        const copy = [...offerings];
                                                        copy[idx] = { ...copy[idx], badge: e.target.value };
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
                                                        copy[idx] = { ...copy[idx], desc: e.target.value };
                                                        setOfferings(copy);
                                                        markDirty();
                                                    }}
                                                    className="w-full bg-slate-900 border border-slate-800 p-1.5 rounded text-slate-300"
                                                />
                                                <div className="flex items-center gap-2 pt-1">
                                                    {item.image && (
                                                        <img src={item.image} alt={item.title} className="h-12 w-16 rounded object-cover border border-slate-700" />
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => setPickingImageFor({ type: 'offering', index: idx })}
                                                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
                                                    >
                                                        {item.image ? 'Replace Photo' : '+ Choose Photo'}
                                                    </button>
                                                    {item.image && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                pushUndo();
                                                                const copy = [...offerings];
                                                                copy[idx] = { ...copy[idx], image: null };
                                                                setOfferings(copy);
                                                                markDirty();
                                                            }}
                                                            className="px-2 py-1 rounded bg-red-950/70 text-red-300 text-[11px]"
                                                        >
                                                            Remove
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* GALLERY */}
                                {selectedSection === 'Gallery' && (
                                    <div className="space-y-3.5">
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold text-slate-300">Gallery Photos ({gallery.length})</span>
                                            <button
                                                type="button"
                                                onClick={() => setPickingImageFor({ type: 'gallery' })}
                                                className="text-amber-400 hover:underline font-semibold"
                                            >
                                                + Add Photo
                                            </button>
                                        </div>
                                        {gallery.length === 0 ? (
                                            <p className="text-slate-400 p-4 border border-dashed border-slate-800 rounded-lg text-center">
                                                No photos in gallery. Add an unused photo from your Media Library.
                                            </p>
                                        ) : (
                                            <div className="space-y-2">
                                                {gallery.map((img, gIdx) => (
                                                    <div key={img.id || gIdx} className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-800 bg-slate-950">
                                                        <img src={img.url} alt={img.title || img.file_name} className="h-12 w-16 rounded object-cover shrink-0" />
                                                        <input
                                                            type="text"
                                                            value={img.title || img.file_name}
                                                            onChange={(e) => {
                                                                const copy = [...gallery];
                                                                copy[gIdx] = { ...copy[gIdx], title: e.target.value };
                                                                setGallery(copy);
                                                                markDirty();
                                                            }}
                                                            className="flex-1 min-w-0 bg-transparent border-b border-slate-800 pb-0.5 text-slate-200 focus:outline-none"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                pushUndo();
                                                                setGallery(gallery.filter((_, i) => i !== gIdx));
                                                                markDirty();
                                                            }}
                                                            className="text-red-400 hover:text-red-300 px-1"
                                                            title="Remove from gallery"
                                                        >
                                                            ✕
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* AMENITIES */}
                                {selectedSection === 'Amenities' && (
                                    <div className="space-y-3.5">
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold text-slate-300">Amenities ({amenities.length})</span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    pushUndo();
                                                    setAmenities([...amenities, { name: 'New Amenity', desc: 'Facility details.' }]);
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
                                                            copy[idx] = { ...copy[idx], name: e.target.value };
                                                            setAmenities(copy);
                                                            markDirty();
                                                        }}
                                                        className="font-bold text-white bg-transparent border-b border-slate-700 pb-1 focus:outline-none flex-1 mr-2"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => { pushUndo(); setAmenities(amenities.filter((_, i) => i !== idx)); markDirty(); }}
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
                                                        copy[idx] = { ...copy[idx], desc: e.target.value };
                                                        setAmenities(copy);
                                                        markDirty();
                                                    }}
                                                    className="w-full bg-slate-900 border border-slate-800 p-1.5 rounded text-slate-300"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* POLICIES */}
                                {selectedSection === 'Policies' && (
                                    <div className="space-y-3.5">
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Check-in Time</label>
                                            <input
                                                type="text"
                                                value={policies.check_in || ''}
                                                onChange={(e) => { setPolicies({ ...policies, check_in: e.target.value }); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Check-out Time</label>
                                            <input
                                                type="text"
                                                value={policies.check_out || ''}
                                                onChange={(e) => { setPolicies({ ...policies, check_out: e.target.value }); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Policy Notes</label>
                                            <textarea
                                                rows={3}
                                                value={policies.cancellation || ''}
                                                onChange={(e) => { setPolicies({ ...policies, cancellation: e.target.value }); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* FAQS */}
                                {selectedSection === 'FAQs' && (
                                    <div className="space-y-3.5">
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold text-slate-300">Questions ({faqs.length})</span>
                                            <button
                                                type="button"
                                                onClick={() => { pushUndo(); setFaqs([...faqs, { q: 'New Question?', a: 'Verified answer.' }]); markDirty(); }}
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
                                                            copy[idx] = { ...copy[idx], q: e.target.value };
                                                            setFaqs(copy);
                                                            markDirty();
                                                        }}
                                                        className="font-bold text-white bg-transparent border-b border-slate-700 pb-1 focus:outline-none flex-1 mr-2"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => { pushUndo(); setFaqs(faqs.filter((_, i) => i !== idx)); markDirty(); }}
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
                                                        copy[idx] = { ...copy[idx], a: e.target.value };
                                                        setFaqs(copy);
                                                        markDirty();
                                                    }}
                                                    className="w-full bg-slate-900 border border-slate-800 p-1.5 rounded text-slate-300"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* CONTACT & LOCATION */}
                                {isContactSection && (
                                    <div className="space-y-3.5">
                                        <div>
                                            <label className="block font-semibold text-slate-300 mb-1">Phone Number</label>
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
                                            <label className="block font-semibold text-slate-300 mb-1">Opening Hours</label>
                                            <input
                                                type="text"
                                                value={operatingHours}
                                                placeholder="e.g. Mon–Sun: 9:00 AM – 9:00 PM"
                                                onChange={(e) => { setOperatingHours(e.target.value); markDirty(); }}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white focus:outline-none"
                                            />
                                        </div>
                                        {selectedSection === 'Location & Transit' && (
                                            <div>
                                                <label className="block font-semibold text-slate-300 mb-1">Arrival & Landmark Note</label>
                                                <textarea
                                                    rows={2}
                                                    value={locationTransit?.transit_note || ''}
                                                    onChange={(e) => {
                                                        setLocationTransit({ ...locationTransit, transit_note: e.target.value });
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

                        {/* TAB 2: SMART MEDIA LIBRARY */}
                        {activeTab === 'media' && (
                            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h4 className="font-bold uppercase tracking-wider text-slate-300">Media Library</h4>
                                        <p className="text-[11px] text-slate-400">Each photo is kept unique across sections.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={isUploading}
                                        className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-500 disabled:opacity-50"
                                    >
                                        {isUploading ? 'Uploading…' : '+ Upload'}
                                    </button>
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleImageUpload}
                                        accept="image/jpeg,image/png,image/webp"
                                        className="hidden"
                                    />
                                </div>

                                {image_assets.length === 0 ? (
                                    <div className="p-6 text-center border border-dashed border-slate-800 rounded-xl text-slate-500">
                                        No images available yet. Upload a business photo above.
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {image_assets.map((img) => {
                                            const usedIn = imageUsageMap[img.url] || [];
                                            const isUsed = usedIn.length > 0;
                                            return (
                                                <div key={img.id} className="p-3 rounded-xl border border-slate-800 bg-slate-950 space-y-2">
                                                    <div className="relative h-28 w-full rounded-lg overflow-hidden bg-slate-900">
                                                        <img src={img.url} alt={img.title || img.file_name} className="h-full w-full object-cover" />
                                                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-black/80 text-amber-300">
                                                            {img.sub_category || img.category || 'photo'}
                                                        </span>
                                                        <span className={`absolute top-1.5 right-1.5 px-2 py-0.5 rounded text-[10px] font-semibold ${
                                                            isUsed ? 'bg-emerald-900/90 text-emerald-200' : 'bg-slate-800/90 text-slate-300'
                                                        }`}>
                                                            {isUsed ? `Used: ${usedIn[0]}` : 'Unused'}
                                                        </span>
                                                    </div>

                                                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                                                        <span className="truncate max-w-[200px] text-slate-200 font-medium">{img.title || img.file_name}</span>
                                                        {img.width && img.height ? <span>{img.width}×{img.height}</span> : null}
                                                    </div>

                                                    <div className="flex gap-1.5 pt-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => assignImageToSlot(img, { type: 'hero' })}
                                                            disabled={heroImage === img.url}
                                                            className="flex-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[10px] font-semibold"
                                                        >
                                                            {heroImage === img.url ? 'In Hero' : 'Use in Hero'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => assignImageToSlot(img, { type: 'gallery' })}
                                                            disabled={isUsed}
                                                            title={isUsed ? `Already used in ${usedIn.join(', ')}` : 'Add to Gallery'}
                                                            className="flex-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[10px] font-semibold"
                                                        >
                                                            {gallery.some((g) => g.url === img.url) ? 'In Gallery' : isUsed ? 'Assigned' : 'Add to Gallery'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (confirm(`Delete "${img.file_name}"?`)) {
                                                                    router.delete(route('projects.images.destroy', [project.id, img.id]), {
                                                                        preserveScroll: true,
                                                                        onSuccess: () => {
                                                                            setGallery((prev) => prev.filter((g) => g.id !== img.id));
                                                                            if (heroImage === img.url) setHeroImage(null);
                                                                            setSaveStatus('Image deleted');
                                                                        },
                                                                    });
                                                                }
                                                            }}
                                                            className="px-2.5 py-1.5 rounded bg-red-950/70 hover:bg-red-900 border border-red-800/60 text-red-300 text-[10px] font-semibold"
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* TAB 3: STYLE / THEMES */}
                        {activeTab === 'theme' && (
                            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
                                <div>
                                    <h4 className="font-bold uppercase tracking-wider text-slate-400 mb-1">Website Style</h4>
                                    <p className="text-[11px] text-slate-500 mb-3">Switch colors and typography with one click.</p>
                                    <div className="space-y-2.5">
                                        {(['elegant-premium', 'modern-minimal', 'warm-classic', 'bold-contemporary'] as WebsiteThemeId[]).map((tId) => {
                                            const t = WEBSITE_THEMES[tId];
                                            const isSelected = normalizeThemeId(activeTheme) === normalizeThemeId(tId);
                                            return (
                                                <div
                                                    key={tId}
                                                    onClick={() => handleThemeSelect(tId)}
                                                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                                                        isSelected
                                                            ? 'border-amber-500 bg-slate-800 ring-2 ring-amber-500/30'
                                                            : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between mb-1">
                                                        <span className="font-bold text-white text-sm">{t.name}</span>
                                                        {isSelected && <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500 text-slate-950">Active</span>}
                                                    </div>
                                                    <p className="text-[11px] text-slate-400 mb-2">{t.tagline}</p>
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="h-3.5 w-3.5 rounded-full border border-black/20" style={{ backgroundColor: t.bgCanvas }} />
                                                        <span className="h-3.5 w-3.5 rounded-full border border-black/20" style={{ backgroundColor: t.accentPrimary }} />
                                                        <span className="h-3.5 w-3.5 rounded-full border border-black/20" style={{ backgroundColor: t.textPrimary }} />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 4: SECTIONS ORDER & VISIBILITY */}
                        {activeTab === 'structure' && (
                            <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <h4 className="font-bold uppercase tracking-wider text-slate-400">Page Sections</h4>
                                        <span className="text-[11px] text-slate-500">{sections.length} total</span>
                                    </div>
                                    <div className="space-y-1.5">
                                        {sections.map((s, idx) => {
                                            const isHidden = hiddenSections.includes(s);
                                            return (
                                                <div
                                                    key={s}
                                                    className={`flex items-center justify-between p-2 rounded-lg border ${
                                                        isHidden
                                                            ? 'border-slate-800/60 bg-slate-950/40 text-slate-500'
                                                            : selectedSection === s
                                                                ? 'border-amber-500 bg-slate-800 text-white'
                                                                : 'border-slate-800 bg-slate-950 text-slate-200'
                                                    }`}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => { setSelectedSection(s); setActiveTab('content'); }}
                                                        className="flex-1 text-left truncate font-medium"
                                                    >
                                                        {s} {isHidden && <span className="text-[10px] text-slate-500">(Hidden)</span>}
                                                    </button>
                                                    <div className="flex items-center gap-1">
                                                        <button type="button" onClick={() => handleReorder(s, -1)} disabled={idx === 0} className="p-1 hover:text-white disabled:opacity-30" title="Move up">▲</button>
                                                        <button type="button" onClick={() => handleReorder(s, 1)} disabled={idx === sections.length - 1} className="p-1 hover:text-white disabled:opacity-30" title="Move down">▼</button>
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleVisibility(s)}
                                                            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px]"
                                                        >
                                                            {isHidden ? 'Show' : 'Hide'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteSection(s)}
                                                            className="p-1 hover:text-red-400"
                                                            title="Remove section"
                                                        >
                                                            ✕
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {categoryDefaultSections.some((ds) => !sections.includes(ds)) && (
                                        <div className="pt-4 border-t border-slate-800 mt-4">
                                            <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Restore Section</h5>
                                            <div className="grid grid-cols-2 gap-2">
                                                {categoryDefaultSections
                                                    .filter((ds) => !sections.includes(ds))
                                                    .map((ds) => (
                                                        <button
                                                            key={ds}
                                                            type="button"
                                                            onClick={() => handleAddSection(ds)}
                                                            className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-amber-300 text-left border border-slate-700"
                                                        >
                                                            + {ds}
                                                        </button>
                                                    ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </aside>
                )}
            </div>
        </div>
    );
}
