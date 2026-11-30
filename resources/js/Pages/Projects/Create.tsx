import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Icon from '@/Components/Icon';

interface CreateProps {
    project?: {
        id: number;
        name: string;
        city: string;
        category: string;
        address: string;
        phone: string;
        description: string;
        links: string[];
        status?: string;
        onboarding_mode?: 'hybrid' | 'upload_first' | 'guided_first';
        profile_data?: any;
    };
    existingFiles?: Array<{
        id: number;
        name: string;
        type: string;
        size: number;
    }>;
    isEditing?: boolean;
}

interface ProductItem {
    name: string;
    desc: string;
    price: string;
    category: string;
    is_specialty: boolean;
}

type OnboardingMode = 'hybrid' | 'upload_first' | 'guided_first';

export default function Create({ project, existingFiles = [], isEditing = false }: CreateProps) {
    const existingProfile = project?.profile_data || {};

    const [mode, setMode] = useState<OnboardingMode>(
        project?.onboarding_mode || 'hybrid'
    );
    const [step, setStep] = useState(0);
    const [currentProjectId, setCurrentProjectId] = useState<number | null>(project?.id || null);
    const [savingDraft, setSavingDraft] = useState(false);
    const [draftFeedback, setDraftFeedback] = useState<{
        status: 'idle' | 'saving' | 'saved' | 'error';
        message?: string;
        timestamp?: string;
    }>({ status: 'idle' });

    // Unified Form State holding all data across all modes
    const { data, setData, post, processing, errors } = useForm({
        // Onboarding mode
        onboarding_mode: (project?.onboarding_mode || 'hybrid') as OnboardingMode,

        // Step 1: Identity
        name: project?.name || existingProfile.identity?.name || '',
        category: project?.category || existingProfile.identity?.category || '',
        description: project?.description || existingProfile.identity?.description || '',
        founded_year: existingProfile.identity?.founded_year || '',

        // Step 2: Location
        address: project?.address || existingProfile.location?.address || '',
        city: project?.city || existingProfile.location?.city || '',
        state: existingProfile.location?.state || '',
        pincode: existingProfile.location?.pincode || '',
        service_areas: existingProfile.location?.service_areas || '',

        // Step 3: Contact
        phone: project?.phone || existingProfile.contact?.phone || '',
        whatsapp: existingProfile.contact?.whatsapp || '',
        email: existingProfile.contact?.email || '',
        links: project?.links && project.links.length > 0 ? project.links : ['', '', ''],

        // Step 4: Products & Services
        products_services: (existingProfile.products_services || [
            { name: '', desc: '', price: '', category: '', is_specialty: false },
        ]) as ProductItem[],

        // Step 5: Operations
        hours: existingProfile.operations?.hours || '',
        delivery_available: Boolean(existingProfile.operations?.delivery_available),
        booking_available: Boolean(existingProfile.operations?.booking_available),
        payment_methods: (existingProfile.operations?.payment_methods || ['Cash', 'UPI / QR', 'Cards']) as string[],
        facilities: (existingProfile.operations?.facilities || []) as string[],

        // Step 6: Brand Identity
        preferred_colors: existingProfile.brand?.preferred_colors || 'Neutral & Warm',
        preferred_theme: existingProfile.brand?.preferred_theme || 'elegant-premium',

        // Step 7: Website Objectives
        objectives: (existingProfile.objectives || ['Showcase products & services', 'Generate inquiries']) as string[],

        // Uploaded files
        files: [] as File[],
    });

    // Dynamic Step Definitions based on chosen mode
    const getStepTitles = (): { title: string; subtitle: string; label: string }[] => {
        if (mode === 'upload_first') {
            return [
                {
                    label: 'Business Basics',
                    title: 'Start with your business identity',
                    subtitle: 'Tell us your business name and city to establish your web presence.',
                },
                {
                    label: 'Upload Files & Links',
                    title: 'Add your documents, menus, photos and links',
                    subtitle: 'Our AI will inspect and extract verified business details automatically.',
                },
                {
                    label: 'Review & Verify',
                    title: 'Review all gathered information',
                    subtitle: 'Verify extracted facts before our grounded synthesis engine builds your site.',
                },
            ];
        }

        if (mode === 'guided_first') {
            return [
                {
                    label: 'Identity',
                    title: 'Step 1: Tell us about your business',
                    subtitle: 'Establish your core business identity, name, and heritage.',
                },
                {
                    label: 'Location',
                    title: 'Step 2: Business location & address',
                    subtitle: 'Help local customers and transit find your physical or service location.',
                },
                {
                    label: 'Contact',
                    title: 'Step 3: How should customers reach you?',
                    subtitle: 'Phone numbers, WhatsApp, email, and social profiles.',
                },
                {
                    label: 'Offerings',
                    title: 'Step 4: Products & services list',
                    subtitle: 'Add the items, specialties, or packages you want showcased on your site.',
                },
                {
                    label: 'Operations',
                    title: 'Step 5: Business hours & policies',
                    subtitle: 'Opening times, payment options, delivery, and customer facilities.',
                },
                {
                    label: 'Brand & Style',
                    title: 'Step 6: Visual identity & theme preference',
                    subtitle: 'Select your preferred visual style, colors, and upload your logo if available.',
                },
                {
                    label: 'Objectives',
                    title: 'Step 7: Website goals',
                    subtitle: 'What should this website accomplish for your business?',
                },
                {
                    label: 'Review',
                    title: 'Step 8: Final profile review',
                    subtitle: 'Inspect your complete profile before we generate your website.',
                },
            ];
        }

        // Default: Hybrid (Recommended)
        return [
            {
                label: 'Business Identity',
                title: 'Business identity & overview',
                subtitle: 'Start with your business name, category, and background.',
            },
            {
                label: 'Documents & Links',
                title: 'Upload documents & existing links',
                subtitle: 'Upload PDFs, photos, menus, or URLs. AI will extract known details to save you time.',
            },
            {
                label: 'Location & Contact',
                title: 'Location & contact details',
                subtitle: 'Physical address, phone, WhatsApp, and operating channels.',
            },
            {
                label: 'Products & Operations',
                title: 'Products, specialties & schedule',
                subtitle: 'Highlight your top offerings, pricing, and operating hours.',
            },
            {
                label: 'Review & Goals',
                title: 'Review profile & goals',
                subtitle: 'Review consolidated data from your inputs and uploads before website generation.',
            },
        ];
    };

    const steps = getStepTitles();
    const currentStep = Math.min(step, steps.length - 1);

    // Switch onboarding mode without losing any entered data
    const handleSwitchMode = (newMode: OnboardingMode) => {
        setMode(newMode);
        setData('onboarding_mode', newMode);
        setStep(0);
    };

    // Helper functions for link handling
    const updateLink = (index: number, value: string) => {
        const next = [...data.links];
        next[index] = value;
        setData('links', next);
    };

    const addLink = () => {
        setData('links', [...data.links, '']);
    };

    // PHP max_file_uploads is set to 50 in docker/verityweb.ini.
    // We enforce a matching client-side cap so users get a clear message
    // rather than a silent truncation from PHP.
    const MAX_FILES = 40;

    // Helper functions for file handling
    const handleFileDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const dropped = Array.from(e.dataTransfer.files).filter((f) =>
            /\.(pdf|jpe?g|png|webp)$/i.test(f.name)
        );
        const merged = [...data.files, ...dropped];
        if (merged.length > MAX_FILES) {
            alert(`You can upload at most ${MAX_FILES} files at once. Please remove some files and try again.`);
            return;
        }
        setData('files', merged);
    };

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        const selected = Array.from(e.target.files);
        const merged = [...data.files, ...selected];
        if (merged.length > MAX_FILES) {
            alert(`You can upload at most ${MAX_FILES} files at once. Please remove some files and try again.`);
            // Reset the input so the same files can be re-selected after removal
            e.target.value = '';
            return;
        }
        setData('files', merged);
    };

    const removeFile = (index: number) => {
        setData('files', data.files.filter((_, i) => i !== index));
    };

    // Products & Services repeater helpers
    const addProduct = () => {
        setData('products_services', [
            ...data.products_services,
            { name: '', desc: '', price: '', category: '', is_specialty: false },
        ]);
    };

    const updateProduct = (index: number, field: keyof ProductItem, value: any) => {
        const updated = [...data.products_services];
        updated[index] = { ...updated[index], [field]: value };
        setData('products_services', updated);
    };

    const removeProduct = (index: number) => {
        if (data.products_services.length <= 1) {
            setData('products_services', [{ name: '', desc: '', price: '', category: '', is_specialty: false }]);
        } else {
            setData('products_services', data.products_services.filter((_, i) => i !== index));
        }
    };

    // Payment methods toggling
    const togglePayment = (method: string) => {
        const current = [...data.payment_methods];
        const idx = current.indexOf(method);
        if (idx >= 0) {
            current.splice(idx, 1);
        } else {
            current.push(method);
        }
        setData('payment_methods', current);
    };

    // Facilities toggling
    const toggleFacility = (facility: string) => {
        const current = [...data.facilities];
        const idx = current.indexOf(facility);
        if (idx >= 0) {
            current.splice(idx, 1);
        } else {
            current.push(facility);
        }
        setData('facilities', current);
    };

    // Website objectives toggling
    const toggleObjective = (obj: string) => {
        const current = [...data.objectives];
        const idx = current.indexOf(obj);
        if (idx >= 0) {
            current.splice(idx, 1);
        } else {
            current.push(obj);
        }
        setData('objectives', current);
    };

    // Package profile data object
    const compileProfileData = () => ({
        identity: {
            name: data.name,
            category: data.category,
            description: data.description,
            founded_year: data.founded_year,
        },
        location: {
            address: data.address,
            city: data.city,
            state: data.state,
            pincode: data.pincode,
            service_areas: data.service_areas,
        },
        contact: {
            phone: data.phone,
            whatsapp: data.whatsapp,
            email: data.email,
        },
        products_services: data.products_services.filter((p) => p.name.trim().length > 0),
        operations: {
            hours: data.hours,
            delivery_available: data.delivery_available,
            booking_available: data.booking_available,
            payment_methods: data.payment_methods,
            facilities: data.facilities,
        },
        brand: {
            preferred_colors: data.preferred_colors,
            preferred_theme: data.preferred_theme,
        },
        objectives: data.objectives,
    });

    // Save Draft implementation
    const handleSaveDraft = async () => {
        setSavingDraft(true);
        setDraftFeedback({ status: 'saving', message: 'Saving draft to database…' });

        try {
            const formData = new FormData();
            if (currentProjectId) {
                formData.append('project_id', currentProjectId.toString());
            }
            formData.append('onboarding_mode', mode);
            formData.append('name', data.name);
            formData.append('city', data.city);
            formData.append('category', data.category);
            formData.append('address', data.address);
            formData.append('phone', data.phone);
            formData.append('description', data.description);
            formData.append('profile_data', JSON.stringify(compileProfileData()));

            data.links.forEach((link, idx) => {
                if (link && link.trim()) {
                    formData.append(`links[${idx}]`, link.trim());
                }
            });

            data.files.forEach((file) => {
                formData.append('files[]', file);
            });

            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

            const res = await fetch(route('projects.save-draft'), {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': csrfToken,
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: formData,
            });

            const json = await res.json();
            if (res.ok && json.success) {
                if (json.project_id) {
                    setCurrentProjectId(json.project_id);
                }
                if (data.files.length > 0) {
                    setData('files', []);
                }
                setDraftFeedback({
                    status: 'saved',
                    message: `Draft saved at ${json.saved_at || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
                    timestamp: json.saved_at,
                });
            } else {
                setDraftFeedback({
                    status: 'error',
                    message: json.message || 'Failed to save draft. Please check form fields.',
                });
            }
        } catch (err: any) {
            setDraftFeedback({
                status: 'error',
                message: 'Network issue while saving draft. Please try again.',
            });
        } finally {
            setSavingDraft(false);
        }
    };

    // Final Form Submission
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const profileDataPayload = compileProfileData();

        const submitOptions: any = {
            forceFormData: true,
            onError: (errs: Record<string, string>) => {
                if (errs.name || errs.city) {
                    setStep(0);
                }
            },
        };

        const targetId = currentProjectId || project?.id;

        (data as any).profile_data = profileDataPayload;

        if ((isEditing && project) || targetId) {
            post(route('projects.update', targetId), {
                ...submitOptions,
                headers: { 'X-HTTP-Method-Override': 'PUT' },
            });
        } else {
            post(route('projects.store'), submitOptions);
        }
    };

    // Validation for Next / Continue button
    const canContinue = () => {
        if (currentStep === 0) {
            return Boolean(data.name.trim() && data.city.trim());
        }
        return true;
    };

    const hasAnyErrors = Object.keys(errors).length > 0;
    const pageTitle = isEditing ? 'Edit business profile' : 'Create business website';

    return (
        <AppLayout title={pageTitle} breadcrumb="Business Onboarding">
            <Head title={`${pageTitle} - VerityWeb`} />

            <div className="mx-auto max-w-3xl">
                {/* Mode Selector Tabs (Switch anytime without losing data) */}
                <div className="mb-6 rounded-2xl border border-app-border bg-app-elevated p-2 shadow-xs">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                        <div className="flex w-full sm:w-auto items-center gap-1.5 p-1 bg-app-surface rounded-xl border border-app-border shadow-xs">
                            <button
                                type="button"
                                onClick={() => handleSwitchMode('hybrid')}
                                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                                    mode === 'hybrid'
                                        ? 'bg-app-accent text-app-accent-text shadow-sm'
                                        : 'text-app-secondary hover:text-app-primary hover:bg-app-elevated'
                                }`}
                            >
                                <span className="text-sm">✨</span>
                                <span>Hybrid (Recommended)</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleSwitchMode('upload_first')}
                                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                                    mode === 'upload_first'
                                        ? 'bg-app-accent text-app-accent-text shadow-sm'
                                        : 'text-app-secondary hover:text-app-primary hover:bg-app-elevated'
                                }`}
                            >
                                <span className="text-sm">📄</span>
                                <span>Upload-first</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleSwitchMode('guided_first')}
                                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                                    mode === 'guided_first'
                                        ? 'bg-app-accent text-app-accent-text shadow-sm'
                                        : 'text-app-secondary hover:text-app-primary hover:bg-app-elevated'
                                }`}
                            >
                                <span className="text-sm">📝</span>
                                <span>Guided-first</span>
                            </button>
                        </div>

                        <span className="text-xs text-app-secondary font-medium px-2 text-center sm:text-right">
                            {mode === 'hybrid' && 'Upload files + interactive questions for missing facts'}
                            {mode === 'upload_first' && 'Fastest if you already have brochures, menus & URLs'}
                            {mode === 'guided_first' && 'Step-by-step setup without needing any files'}
                        </span>
                    </div>
                </div>

                {/* Progress Stepper */}
                <div className="mb-6 flex overflow-x-auto border-b border-app-border pb-3 scrollbar-none">
                    <div className="flex items-center min-w-full justify-between gap-1">
                        {steps.map((st, i) => (
                            <button
                                key={st.label}
                                type="button"
                                onClick={() => i < currentStep && setStep(i)}
                                disabled={i > currentStep}
                                className={`flex flex-col items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors shrink-0 ${
                                    i === currentStep
                                        ? 'text-app-accent font-semibold'
                                        : i < currentStep
                                        ? 'text-app-primary hover:text-app-accent'
                                        : 'text-app-secondary/80'
                                }`}
                            >
                                <span
                                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-all ${
                                        i < currentStep
                                            ? 'bg-emerald-600 text-white'
                                            : i === currentStep
                                            ? 'bg-app-accent text-app-accent-text shadow-sm ring-2 ring-app-accent/30'
                                            : 'bg-app-elevated text-app-secondary border border-app-border'
                                    }`}
                                >
                                    {i < currentStep ? '✓' : i + 1}
                                </span>
                                <span className="whitespace-nowrap">{st.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Main Form Card */}
                <section className="rounded-2xl border border-app-border bg-app-elevated p-6 sm:p-8 shadow-sm">
                    {hasAnyErrors && (
                        <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400 shadow-sm animate-in fade-in duration-200">
                            <div className="flex items-center gap-2 font-semibold text-red-300">
                                <span>⚠️ Required details missing</span>
                            </div>
                            <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-red-300 font-medium">
                                {Object.entries(errors).map(([k, msg]) => (
                                    <li key={k}>{msg}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Step Header */}
                    <div className="mb-7">
                        <p className="text-xs font-semibold uppercase tracking-wider text-app-accent">
                            Step {currentStep + 1} of {steps.length} · {steps[currentStep].label}
                        </p>
                        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-app-primary">
                            {steps[currentStep].title}
                        </h2>
                        <p className="mt-1.5 text-sm text-app-secondary">
                            {steps[currentStep].subtitle}
                        </p>
                    </div>

                    <form onSubmit={handleSubmit}>
                        {/* ============================================================== */}
                        {/* STEP: Business Identity (Common across all modes)               */}
                        {/* ============================================================== */}
                        {currentStep === 0 && (
                            <div className="space-y-5">
                                <div>
                                    <label htmlFor="name" className="block text-sm font-semibold text-app-primary">
                                        Business name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="name"
                                        name="name"
                                        type="text"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        placeholder="e.g. Hindustan Bakery"
                                        className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3.5 text-sm text-app-primary placeholder:text-app-muted/70 outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent transition-colors"
                                        required
                                    />
                                    {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
                                </div>

                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="city" className="block text-sm font-semibold text-app-primary">
                                            City <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            id="city"
                                            name="city"
                                            type="text"
                                            value={data.city}
                                            onChange={(e) => setData('city', e.target.value)}
                                            placeholder="e.g. Kolhapur"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3.5 text-sm text-app-primary placeholder:text-app-muted/70 outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent transition-colors"
                                            required
                                        />
                                        {errors.city && <p className="mt-1 text-xs text-red-500">{errors.city}</p>}
                                    </div>

                                    <div>
                                        <label htmlFor="category" className="block text-sm font-semibold text-app-primary">
                                            Category <span className="text-xs text-app-muted font-normal ml-1">· Optional</span>
                                        </label>
                                        <input
                                            id="category"
                                            name="category"
                                            type="text"
                                            value={data.category}
                                            onChange={(e) => setData('category', e.target.value)}
                                            placeholder="e.g. Bakery & Confectionery"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3.5 text-sm text-app-primary placeholder:text-app-muted/70 outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent transition-colors"
                                        />
                                    </div>
                                </div>

                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="founded_year" className="block text-sm font-semibold text-app-primary">
                                            Year established <span className="text-xs text-app-muted font-normal ml-1">· Optional</span>
                                        </label>
                                        <input
                                            id="founded_year"
                                            name="founded_year"
                                            type="text"
                                            value={data.founded_year}
                                            onChange={(e) => setData('founded_year', e.target.value)}
                                            placeholder="e.g. 1959"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3.5 text-sm text-app-primary placeholder:text-app-muted/70 outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent transition-colors"
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="phone_step0" className="block text-sm font-semibold text-app-primary">
                                            Phone number <span className="text-xs text-app-muted font-normal ml-1">· Optional</span>
                                        </label>
                                        <input
                                            id="phone_step0"
                                            name="phone"
                                            type="text"
                                            value={data.phone}
                                            onChange={(e) => setData('phone', e.target.value)}
                                            placeholder="e.g. +91 91560 87986"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3.5 text-sm text-app-primary placeholder:text-app-muted/70 outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent transition-colors"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="description" className="block text-sm font-semibold text-app-primary">
                                        Short business description <span className="text-xs text-app-muted font-normal ml-1">· Optional</span>
                                    </label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        value={data.description}
                                        onChange={(e) => setData('description', e.target.value)}
                                        placeholder="Brief overview of your business heritage, signature crafts, or services."
                                        rows={3}
                                        className="mt-2 w-full rounded-lg border border-app-border bg-app-elevated p-3 text-sm text-app-primary placeholder:text-app-muted/70 outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent transition-colors"
                                    />
                                </div>
                            </div>
                        )}

                        {/* ============================================================== */}
                        {/* UPLOAD-FIRST: Step 1 = Documents & Links                        */}
                        {/* ============================================================== */}
                        {mode === 'upload_first' && currentStep === 1 && (
                            <div className="space-y-6">
                                {/* Upload Dropzone */}
                                <div
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={handleFileDrop}
                                    className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-app-accent/40 bg-app-elevated/40 p-8 text-center transition hover:border-app-accent"
                                >
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-app-accent-light text-app-accent mb-3">
                                        <Icon name="file" className="h-6 w-6" />
                                    </div>
                                    <p className="text-sm font-semibold text-app-primary">
                                        Drop your business PDFs, menus, brochures, or photos here
                                    </p>
                                    <p className="mt-1 text-xs text-app-secondary">
                                        Supports PDF, JPG, PNG, WEBP up to 10MB each
                                    </p>
                                    <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-app-accent px-4 py-2 text-xs font-semibold text-app-accent-text shadow-xs hover:bg-app-accent-hover transition-colors">
                                        <span>Browse files</span>
                                        <input
                                            type="file"
                                            multiple
                                            accept=".pdf,.jpg,.jpeg,.png,.webp"
                                            onChange={handleFileInput}
                                            className="hidden"
                                        />
                                    </label>
                                </div>

                                {/* Attached Files List */}
                                {data.files.length > 0 && (
                                    <div className="space-y-2">
                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-app-secondary">
                                            Files ready to process ({data.files.length})
                                        </h4>
                                        <div className="divide-y divide-app-border rounded-lg border border-app-border bg-app-elevated">
                                            {data.files.map((file, idx) => (
                                                <div key={idx} className="flex items-center justify-between p-3 text-xs">
                                                    <span className="font-medium text-app-primary truncate max-w-sm">
                                                        📄 {file.name}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeFile(idx)}
                                                        className="text-red-400 hover:text-red-300 font-medium"
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Online Links */}
                                <div className="space-y-3 pt-4 border-t border-app-border">
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-app-secondary">
                                        Online presence & social links
                                    </h4>
                                    {data.links.map((link, idx) => (
                                        <input
                                            key={idx}
                                            type="url"
                                            value={link}
                                            onChange={(e) => updateLink(idx, e.target.value)}
                                            placeholder={['https://yourwebsite.com', 'Google Maps profile URL', 'Instagram profile URL'][idx] || 'https://'}
                                            className="min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3.5 text-sm text-app-primary placeholder:text-app-muted/70 outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent transition-colors"
                                        />
                                    ))}
                                    <button
                                        type="button"
                                        onClick={addLink}
                                        className="text-xs font-semibold text-app-accent hover:underline inline-flex items-center gap-1"
                                    >
                                        + Add another link
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* ============================================================== */}
                        {/* HYBRID: Step 1 = Documents & Links                             */}
                        {/* ============================================================== */}
                        {mode === 'hybrid' && currentStep === 1 && (
                            <div className="space-y-6">
                                <div className="rounded-xl bg-app-accent-light/30 border border-app-accent/30 p-4">
                                    <p className="text-xs text-app-primary font-medium leading-relaxed">
                                        💡 <strong>Hybrid Advantage:</strong> Uploading brochures, menus, or photos allows our AI to pre-fill your business facts automatically. Any details missing from your documents will be requested in the next quick steps.
                                    </p>
                                </div>

                                {/* Drag and Drop Zone */}
                                <div
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={handleFileDrop}
                                    className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-app-accent/40 bg-app-elevated/40 p-8 text-center transition hover:border-app-accent"
                                >
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-app-accent-light text-app-accent mb-3">
                                        <Icon name="file" className="h-6 w-6" />
                                    </div>
                                    <p className="text-sm font-semibold text-app-primary">
                                        Drag & drop PDFs, brochures, photos, or menus
                                    </p>
                                    <p className="mt-1 text-xs text-app-secondary">
                                        PDF, JPG, PNG, WEBP (Max 10MB per file)
                                    </p>
                                    <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-app-accent px-4 py-2 text-xs font-semibold text-app-accent-text shadow-xs hover:bg-app-accent-hover transition-colors">
                                        <span>Browse files</span>
                                        <input
                                            type="file"
                                            multiple
                                            accept=".pdf,.jpg,.jpeg,.png,.webp"
                                            onChange={handleFileInput}
                                            className="hidden"
                                        />
                                    </label>
                                </div>

                                {data.files.length > 0 && (
                                    <div className="divide-y divide-app-border rounded-lg border border-app-border bg-app-elevated">
                                        {data.files.map((file, idx) => (
                                            <div key={idx} className="flex items-center justify-between p-3 text-xs">
                                                <span className="font-medium text-app-primary truncate max-w-sm">
                                                    📄 {file.name}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => removeFile(idx)}
                                                    className="text-red-400 hover:text-red-300 font-medium"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Online Presence Links */}
                                <div className="space-y-3 pt-3">
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-app-secondary">
                                        Existing online links (Optional)
                                    </h4>
                                    {data.links.map((link, idx) => (
                                        <input
                                            key={idx}
                                            type="url"
                                            value={link}
                                            onChange={(e) => updateLink(idx, e.target.value)}
                                            placeholder={['https://yourwebsite.com', 'Google Business URL', 'Instagram URL'][idx] || 'https://'}
                                            className="min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3.5 text-sm text-app-primary placeholder:text-app-muted/70 outline-none focus:border-app-accent focus:ring-1 focus:ring-app-accent transition-colors"
                                        />
                                    ))}
                                    <button
                                        type="button"
                                        onClick={addLink}
                                        className="text-xs font-semibold text-app-accent hover:underline inline-flex items-center gap-1"
                                    >
                                        + Add another link
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* ============================================================== */}
                        {/* GUIDED-FIRST: Step 1 = Location / HYBRID Step 2                 */}
                        {/* ============================================================== */}
                        {((mode === 'guided_first' && currentStep === 1) || (mode === 'hybrid' && currentStep === 2)) && (
                            <div className="space-y-5">
                                <div>
                                    <label htmlFor="address" className="block text-sm font-medium text-app-primary">
                                        Complete street address <span className="text-xs text-app-muted font-normal">· Optional</span>
                                    </label>
                                    <input
                                        id="address"
                                        type="text"
                                        value={data.address}
                                        onChange={(e) => setData('address', e.target.value)}
                                        placeholder="e.g. 3148 'A' Ward, Tarabai Road"
                                        className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary placeholder:text-app-muted outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                    />
                                </div>

                                <div className="grid gap-5 sm:grid-cols-3">
                                    <div>
                                        <label htmlFor="loc_city" className="block text-sm font-medium text-app-primary">
                                            City <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            id="loc_city"
                                            type="text"
                                            value={data.city}
                                            onChange={(e) => setData('city', e.target.value)}
                                            placeholder="e.g. Kolhapur"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary placeholder:text-app-muted outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="state" className="block text-sm font-medium text-app-primary">
                                            State <span className="text-xs text-app-muted font-normal">· Optional</span>
                                        </label>
                                        <input
                                            id="state"
                                            type="text"
                                            value={data.state}
                                            onChange={(e) => setData('state', e.target.value)}
                                            placeholder="e.g. Maharashtra"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary placeholder:text-app-muted outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="pincode" className="block text-sm font-medium text-app-primary">
                                            PIN code <span className="text-xs text-app-muted font-normal">· Optional</span>
                                        </label>
                                        <input
                                            id="pincode"
                                            type="text"
                                            value={data.pincode}
                                            onChange={(e) => setData('pincode', e.target.value)}
                                            placeholder="e.g. 416012"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary placeholder:text-app-muted outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                        />
                                    </div>
                                </div>

                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="phone_loc" className="block text-sm font-medium text-app-primary">
                                            Primary phone number <span className="text-xs text-app-muted font-normal">· Optional</span>
                                        </label>
                                        <input
                                            id="phone_loc"
                                            type="text"
                                            value={data.phone}
                                            onChange={(e) => setData('phone', e.target.value)}
                                            placeholder="e.g. +91 91560 87986"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary placeholder:text-app-muted outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="whatsapp" className="block text-sm font-medium text-app-primary">
                                            WhatsApp number <span className="text-xs text-app-muted font-normal">· Optional</span>
                                        </label>
                                        <input
                                            id="whatsapp"
                                            type="text"
                                            value={data.whatsapp}
                                            onChange={(e) => setData('whatsapp', e.target.value)}
                                            placeholder="e.g. +91 91560 87986"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary placeholder:text-app-muted outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="email" className="block text-sm font-medium text-app-primary">
                                        Business email <span className="text-xs text-app-muted font-normal">· Optional</span>
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        placeholder="e.g. info@hindustanbakery.com"
                                        className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary placeholder:text-app-muted outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                    />
                                </div>
                            </div>
                        )}

                        {/* ============================================================== */}
                        {/* GUIDED-FIRST: Step 2 = Contact Information                      */}
                        {/* ============================================================== */}
                        {mode === 'guided_first' && currentStep === 2 && (
                            <div className="space-y-5">
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="phone_c2" className="block text-sm font-medium text-app-primary">
                                            Primary phone <span className="text-xs text-app-muted font-normal">· Optional</span>
                                        </label>
                                        <input
                                            id="phone_c2"
                                            type="text"
                                            value={data.phone}
                                            onChange={(e) => setData('phone', e.target.value)}
                                            placeholder="e.g. +91 91560 87986"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary placeholder:text-app-muted outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="whatsapp_c2" className="block text-sm font-medium text-app-primary">
                                            WhatsApp number <span className="text-xs text-app-muted font-normal">· Optional</span>
                                        </label>
                                        <input
                                            id="whatsapp_c2"
                                            type="text"
                                            value={data.whatsapp}
                                            onChange={(e) => setData('whatsapp', e.target.value)}
                                            placeholder="e.g. +91 91560 87986"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary placeholder:text-app-muted outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="email_c2" className="block text-sm font-medium text-app-primary">
                                        Email address <span className="text-xs text-app-muted font-normal">· Optional</span>
                                    </label>
                                    <input
                                        id="email_c2"
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        placeholder="e.g. contact@business.com"
                                        className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary placeholder:text-app-muted outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                    />
                                </div>

                                <div className="space-y-3 pt-3">
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-app-secondary">
                                        Social & web links
                                    </h4>
                                    {data.links.map((link, idx) => (
                                        <input
                                            key={idx}
                                            type="url"
                                            value={link}
                                            onChange={(e) => updateLink(idx, e.target.value)}
                                            placeholder={['Website URL', 'Google Business URL', 'Instagram URL'][idx] || 'https://'}
                                            className="min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary placeholder:text-app-muted outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                        />
                                    ))}
                                    <button
                                        type="button"
                                        onClick={addLink}
                                        className="text-xs font-semibold text-app-accent hover:text-app-accent"
                                    >
                                        + Add another link
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* ============================================================== */}
                        {/* GUIDED-FIRST: Step 3 = Products & Services / HYBRID Step 3      */}
                        {/* ============================================================== */}
                        {((mode === 'guided_first' && currentStep === 3) || (mode === 'hybrid' && currentStep === 3)) && (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-semibold text-app-primary">
                                        Products & Services ({data.products_services.length})
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={addProduct}
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-app-accent hover:text-app-accent bg-app-accent-light px-3 py-1.5 rounded-lg border border-app-accent/30"
                                    >
                                        + Add another item
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    {data.products_services.map((prod, pIdx) => (
                                        <div key={pIdx} className="rounded-xl border border-app-border bg-app-elevated p-4 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold uppercase tracking-wider text-app-secondary">
                                                    Item #{pIdx + 1}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => removeProduct(pIdx)}
                                                    className="text-xs text-red-500 hover:text-red-700 font-medium"
                                                >
                                                    Remove
                                                </button>
                                            </div>

                                            <div className="grid gap-3 sm:grid-cols-2">
                                                <div>
                                                    <label className="block text-xs font-medium text-app-primary">
                                                        Item name
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={prod.name}
                                                        onChange={(e) => updateProduct(pIdx, 'name', e.target.value)}
                                                        placeholder="e.g. Classic Milk Bread"
                                                        className="mt-1 min-h-10 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-xs text-app-primary outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-medium text-app-primary">
                                                        Price or range (Optional)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={prod.price}
                                                        onChange={(e) => updateProduct(pIdx, 'price', e.target.value)}
                                                        placeholder="e.g. ₹40 / loaf"
                                                        className="mt-1 min-h-10 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-xs text-app-primary outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                                    />
                                                </div>
                                            </div>

                                            <div className="grid gap-3 sm:grid-cols-2">
                                                <div>
                                                    <label className="block text-xs font-medium text-app-primary">
                                                        Category
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={prod.category}
                                                        onChange={(e) => updateProduct(pIdx, 'category', e.target.value)}
                                                        placeholder="e.g. Fresh Breads"
                                                        className="mt-1 min-h-10 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-xs text-app-primary outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                                    />
                                                </div>

                                                <div className="flex items-center gap-2 pt-5">
                                                    <input
                                                        type="checkbox"
                                                        id={`specialty_${pIdx}`}
                                                        checked={prod.is_specialty}
                                                        onChange={(e) => updateProduct(pIdx, 'is_specialty', e.target.checked)}
                                                        className="h-4 w-4 rounded border-app-border text-app-accent focus:ring-app-accent/30"
                                                    />
                                                    <label htmlFor={`specialty_${pIdx}`} className="text-xs font-medium text-app-primary cursor-pointer">
                                                        Highlight as Signature Specialty
                                                    </label>
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-medium text-app-primary">
                                                    Short description
                                                </label>
                                                <input
                                                    type="text"
                                                    value={prod.desc}
                                                    onChange={(e) => updateProduct(pIdx, 'desc', e.target.value)}
                                                    placeholder="e.g. Golden-crusted sandwich loaf baked daily at 6 AM."
                                                    className="mt-1 min-h-10 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-xs text-app-primary outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Operations Quick Inputs */}
                                <div className="space-y-4 pt-4 border-t border-app-border-subtle">
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-app-secondary">
                                        Operating hours & schedule
                                    </h4>
                                    <div>
                                        <label className="block text-xs font-medium text-app-primary">
                                            Opening hours
                                        </label>
                                        <input
                                            type="text"
                                            value={data.hours}
                                            onChange={(e) => setData('hours', e.target.value)}
                                            placeholder="e.g. Daily: 7:00 AM – 9:30 PM"
                                            className="mt-1 min-h-10 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ============================================================== */}
                        {/* GUIDED-FIRST: Step 4 = Operations & Policies                    */}
                        {/* ============================================================== */}
                        {mode === 'guided_first' && currentStep === 4 && (
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-app-primary">
                                        Weekly operating hours
                                    </label>
                                    <input
                                        type="text"
                                        value={data.hours}
                                        onChange={(e) => setData('hours', e.target.value)}
                                        placeholder="e.g. Monday - Sunday: 7:00 AM - 9:30 PM"
                                        className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                    />
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <label className="flex items-center gap-3 p-3.5 rounded-xl border border-app-border bg-app-elevated cursor-pointer hover:bg-app-elevated">
                                        <input
                                            type="checkbox"
                                            checked={data.delivery_available}
                                            onChange={(e) => setData('delivery_available', e.target.checked)}
                                            className="h-4 w-4 rounded border-app-border text-app-accent focus:ring-app-accent/30"
                                        />
                                        <div>
                                            <span className="text-xs font-semibold text-app-primary block">Home delivery available</span>
                                            <span className="text-[11px] text-app-secondary">Customers can order for delivery</span>
                                        </div>
                                    </label>

                                    <label className="flex items-center gap-3 p-3.5 rounded-xl border border-app-border bg-app-elevated cursor-pointer hover:bg-app-elevated">
                                        <input
                                            type="checkbox"
                                            checked={data.booking_available}
                                            onChange={(e) => setData('booking_available', e.target.checked)}
                                            className="h-4 w-4 rounded border-app-border text-app-accent focus:ring-app-accent/30"
                                        />
                                        <div>
                                            <span className="text-xs font-semibold text-app-primary block">Bookings / Appointments</span>
                                            <span className="text-[11px] text-app-secondary">Reservations or advance orders</span>
                                        </div>
                                    </label>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-app-secondary mb-2">
                                        Accepted payment methods
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {['Cash', 'UPI / QR', 'Credit / Debit Cards', 'Net Banking', 'Cash on Delivery'].map((m) => (
                                            <button
                                                key={m}
                                                type="button"
                                                onClick={() => togglePayment(m)}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                                                    data.payment_methods.includes(m)
                                                        ? 'bg-app-accent-light border-app-accent/40 text-app-accent font-semibold'
                                                        : 'bg-app-surface border-app-border text-app-secondary hover:bg-app-elevated'
                                                }`}
                                            >
                                                {data.payment_methods.includes(m) ? '✓ ' : '+ '} {m}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold uppercase tracking-wider text-app-secondary mb-2">
                                        Facilities & amenities
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {['Pure Veg / Eggless Options', 'Parking Available', 'Air Conditioned', 'Wheelchair Accessible', 'Takeaway Counter', 'Wi-Fi'].map((f) => (
                                            <button
                                                key={f}
                                                type="button"
                                                onClick={() => toggleFacility(f)}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                                                    data.facilities.includes(f)
                                                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                                        : 'bg-app-surface border-app-border text-app-secondary hover:bg-app-elevated'
                                                }`}
                                            >
                                                {data.facilities.includes(f) ? '✓ ' : '+ '} {f}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ============================================================== */}
                        {/* GUIDED-FIRST: Step 5 = Brand Identity                          */}
                        {/* ============================================================== */}
                        {mode === 'guided_first' && currentStep === 5 && (
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-app-primary mb-2">
                                        Preferred website theme style
                                    </label>
                                    <div className="grid gap-3 sm:grid-cols-3">
                                        {[
                                            { id: 'elegant-premium', name: 'Elegant Premium', desc: 'Serif headings, warm beige tones' },
                                            { id: 'modern-minimal', name: 'Modern Minimal', desc: 'Clean sans-serif, high contrast' },
                                            { id: 'warm-classic', name: 'Warm Classic', desc: 'Earthy bakery & artisan tones' },
                                            { id: 'bold-contemporary', name: 'Bold Contemporary', desc: 'High visual impact, dark & gold' },
                                            { id: 'midnight', name: 'Midnight', desc: 'Sleek dark theme' },
                                            { id: 'midnight-pro', name: 'Midnight Pro', desc: 'Professional dark aesthetic' },
                                        ].map((thm) => (
                                            <button
                                                key={thm.id}
                                                type="button"
                                                onClick={() => setData('preferred_theme', thm.id)}
                                                className={`p-3.5 rounded-xl border text-left transition ${
                                                    data.preferred_theme === thm.id
                                                        ? 'border-indigo-600 bg-app-accent-light ring-2 ring-app-accent/30'
                                                        : 'border-app-border bg-app-surface hover:bg-app-elevated'
                                                }`}
                                            >
                                                <span className="text-xs font-bold text-app-primary block">
                                                    {thm.name}
                                                </span>
                                                <span className="text-[11px] text-app-secondary mt-1 block">
                                                    {thm.desc}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-app-primary">
                                        Preferred brand color tone
                                    </label>
                                    <input
                                        type="text"
                                        value={data.preferred_colors}
                                        onChange={(e) => setData('preferred_colors', e.target.value)}
                                        placeholder="e.g. Warm amber, gold, and deep brown"
                                        className="mt-2 min-h-11 w-full rounded-lg border border-app-border bg-app-elevated px-3 text-sm text-app-primary outline-none focus-visible:ring-2 focus-visible:ring-app-accent/30"
                                    />
                                </div>

                                <div className="pt-2">
                                    <label className="block text-sm font-medium text-app-primary mb-2">
                                        Upload business photos or logo (Optional)
                                    </label>
                                    <input
                                        type="file"
                                        multiple
                                        accept=".jpg,.jpeg,.png,.webp"
                                        onChange={handleFileInput}
                                        className="block w-full text-xs text-app-secondary file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-app-accent-light file:text-app-accent font-semibold hover:file:bg-app-accent-light"
                                    />
                                </div>
                            </div>
                        )}

                        {/* ============================================================== */}
                        {/* GUIDED-FIRST: Step 6 = Website Objectives                       */}
                        {/* ============================================================== */}
                        {mode === 'guided_first' && currentStep === 6 && (
                            <div className="space-y-4">
                                <p className="text-sm text-app-secondary">
                                    Select the primary goals for your website so the generated layout and call-to-actions are aligned with your business needs:
                                </p>

                                <div className="space-y-3">
                                    {[
                                        { title: 'Showcase products or services', desc: 'Display categorized items with prices and descriptions' },
                                        { title: 'Generate direct phone inquiries', desc: 'Prominent click-to-call buttons and contact cards' },
                                        { title: 'Drive foot traffic to store / office', desc: 'Prominent address, branch list, and Google Map links' },
                                        { title: 'Receive custom orders or bookings', desc: 'Encourage bulk orders or appointments' },
                                        { title: 'Establish digital trust & heritage', desc: 'Highlight founding year, owner story, and genuine photographs' },
                                    ].map((obj) => (
                                        <label
                                            key={obj.title}
                                            className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition ${
                                                data.objectives.includes(obj.title)
                                                    ? 'bg-app-accent-light border-app-accent/40 ring-1 ring-app-accent/30'
                                                    : 'bg-app-surface border-app-border hover:bg-app-elevated'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={data.objectives.includes(obj.title)}
                                                onChange={() => toggleObjective(obj.title)}
                                                className="mt-0.5 h-4 w-4 rounded border-app-border text-app-accent focus:ring-app-accent/30"
                                            />
                                            <div>
                                                <span className="text-sm font-semibold text-app-primary block">
                                                    {obj.title}
                                                </span>
                                                <span className="text-xs text-app-secondary mt-0.5 block">
                                                    {obj.desc}
                                                </span>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* ============================================================== */}
                        {/* FINAL STEP: Review & Summary (Adapts to all 3 modes)            */}
                        {/* ============================================================== */}
                        {currentStep === steps.length - 1 && (
                            <div className="space-y-6">
                                <div className="rounded-xl bg-app-elevated border border-app-border p-5 space-y-4">
                                    <div className="flex items-center justify-between border-b border-app-border pb-3">
                                        <div>
                                            <h3 className="text-base font-bold text-app-primary">{data.name}</h3>
                                            <p className="text-xs text-app-secondary">{[data.category, data.city].filter(Boolean).join(' · ')}</p>
                                        </div>
                                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-app-accent-light text-app-accent font-semibold">
                                            {mode === 'hybrid' ? 'Hybrid Profile' : (mode === 'upload_first' ? 'Upload-first' : 'Guided Profile')}
                                        </span>
                                    </div>

                                    <div className="grid gap-3 text-xs sm:grid-cols-2">
                                        <div>
                                            <span className="text-app-muted block font-medium">Location</span>
                                            <span className="font-semibold text-app-primary">{data.address ? `${data.address}, ${data.city}` : data.city}</span>
                                        </div>
                                        <div>
                                            <span className="text-app-muted block font-medium">Contact Phone</span>
                                            <span className="font-semibold text-app-primary">{data.phone || 'Not provided'}</span>
                                        </div>
                                        <div>
                                            <span className="text-app-muted block font-medium">Products / Offerings</span>
                                            <span className="font-semibold text-app-primary">
                                                {data.products_services.filter((p) => p.name.trim()).length > 0
                                                    ? `${data.products_services.filter((p) => p.name.trim()).length} items entered`
                                                    : 'Deriving from uploaded evidence'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-app-muted block font-medium">Attached Files</span>
                                            <span className="font-semibold text-app-primary">{data.files.length} document(s)</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4">
                                    <p className="text-xs leading-relaxed text-emerald-950 font-medium">
                                        🛡️ <strong>Truth-First & Provenance:</strong> VerityWeb will consolidate your input with uploaded evidence. Every statement on your generated website will be grounded in verified business facts with zero fabricated claims.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Navigation Actions */}
                        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-app-border-subtle pt-6">
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => (currentStep > 0 ? setStep(currentStep - 1) : window.history.back())}
                                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-app-border bg-app-elevated px-4 text-sm font-medium text-app-primary hover:bg-app-elevated"
                                >
                                    Back
                                </button>

                                <button
                                    type="button"
                                    disabled={savingDraft || processing}
                                    onClick={handleSaveDraft}
                                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-app-border bg-app-elevated px-4 text-sm font-medium text-app-primary shadow-xs hover:bg-app-elevated disabled:opacity-50"
                                    title="Save your progress as a draft and resume anytime"
                                >
                                    {savingDraft ? (
                                        <span>Saving draft…</span>
                                    ) : (
                                        <>
                                            <Icon name="file" className="h-4 w-4 text-app-secondary" />
                                            <span>Save Draft</span>
                                        </>
                                    )}
                                </button>

                                {draftFeedback.status === 'saved' && (
                                    <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                                        <Icon name="check" className="h-3.5 w-3.5 text-emerald-600" />
                                        {draftFeedback.message}
                                    </span>
                                )}

                                {draftFeedback.status === 'error' && (
                                    <span className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 px-2.5 py-1 rounded-full">
                                        ⚠️ {draftFeedback.message}
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-3">
                                {currentStep < steps.length - 1 ? (
                                    <button
                                        type="button"
                                        disabled={!canContinue()}
                                        onClick={(e) => {
                                            e.preventDefault();
                                            setStep((prev) => Math.min(prev + 1, steps.length - 1));
                                        }}
                                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-app-accent px-6 text-sm font-medium text-white shadow-xs hover:bg-app-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Continue
                                        <Icon name="arrow" className="h-4 w-4" />
                                    </button>
                                ) : (
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-app-accent px-6 text-sm font-semibold text-white shadow-sm hover:bg-app-accent-hover disabled:opacity-50"
                                    >
                                        {processing ? 'Consolidating & Verifying…' : 'Review & Verify Facts'}
                                        <Icon name="arrow" className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </form>
                </section>
            </div>
        </AppLayout>
    );
}
