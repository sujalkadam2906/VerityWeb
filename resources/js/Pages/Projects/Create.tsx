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
    };
    existingFiles?: Array<{
        id: number;
        name: string;
        type: string;
        size: number;
    }>;
    isEditing?: boolean;
}

export default function Create({ project, existingFiles = [], isEditing = false }: CreateProps) {
    const [step, setStep] = useState(0);
    const [currentProjectId, setCurrentProjectId] = useState<number | null>(project?.id || null);
    const [savingDraft, setSavingDraft] = useState(false);
    const [draftFeedback, setDraftFeedback] = useState<{
        status: 'idle' | 'saving' | 'saved' | 'error';
        message?: string;
        timestamp?: string;
    }>({ status: 'idle' });

    const { data, setData, post, processing, errors } = useForm<{
        name: string;
        city: string;
        category: string;
        address: string;
        phone: string;
        description: string;
        links: string[];
        files: File[];
    }>({
        name: project?.name || '',
        city: project?.city || '',
        category: project?.category || '',
        address: project?.address || '',
        phone: project?.phone || '',
        description: project?.description || '',
        links: project?.links && project.links.length > 0 ? project.links : ['', '', ''],
        files: [],
    });

    const updateLink = (index: number, value: string) => {
        const next = [...data.links];
        next[index] = value;
        setData('links', next);
    };

    const addLink = () => {
        setData('links', [...data.links, '']);
    };

    const handleFileDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const dropped = Array.from(e.dataTransfer.files).filter((f) =>
            /\.(pdf|jpe?g|png|webp)$/i.test(f.name)
        );
        setData('files', [...data.files, ...dropped]);
    };

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        const selected = Array.from(e.target.files);
        setData('files', [...data.files, ...selected]);
    };

    const removeFile = (index: number) => {
        setData('files', data.files.filter((_, i) => i !== index));
    };

    const handleSaveDraft = async () => {
        setSavingDraft(true);
        setDraftFeedback({ status: 'saving', message: 'Saving draft to database…' });

        try {
            const formData = new FormData();
            if (currentProjectId) {
                formData.append('project_id', currentProjectId.toString());
            }
            formData.append('name', data.name);
            formData.append('city', data.city);
            formData.append('category', data.category);
            formData.append('address', data.address);
            formData.append('phone', data.phone);
            formData.append('description', data.description);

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
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: formData,
            });

            const json = await res.json();
            if (res.ok && json.success) {
                if (json.project_id) {
                    setCurrentProjectId(json.project_id);
                }
                // Reset file list to avoid re-uploading the same files on next draft save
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

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const submitOptions = {
            forceFormData: true,
            onError: (errs: Record<string, string>) => {
                if (errs.name || errs.city || errs.category || errs.address || errs.phone || errs.description) {
                    setStep(0);
                } else if (Object.keys(errs).some((k) => k.startsWith('links'))) {
                    setStep(1);
                } else if (Object.keys(errs).some((k) => k.startsWith('files'))) {
                    setStep(2);
                }
            },
        };

        const targetId = currentProjectId || project?.id;
        if ((isEditing && project) || targetId) {
            post(route('projects.update', targetId), {
                ...submitOptions,
                headers: { 'X-HTTP-Method-Override': 'PUT' },
            });
        } else {
            post(route('projects.store'), submitOptions);
        }
    };

    const stepHasError = (i: number): boolean => {
        if (i === 0) return Boolean(errors.name || errors.city || errors.category || errors.address || errors.phone || errors.description);
        if (i === 1) return Object.keys(errors).some((k) => k.startsWith('links'));
        if (i === 2) return Object.keys(errors).some((k) => k.startsWith('files'));
        return false;
    };

    const hasAnyErrors = Object.keys(errors).length > 0;

    const canContinue = () => {
        if (step === 0) return Boolean(data.name.trim() && data.city.trim());
        if (step === 1) {
            return !data.links.some((l) => l && !/^https?:\/\/.+\..+/.test(l));
        }
        return true;
    };

    const pageTitle = isEditing ? 'Edit business information' : 'Create website';
    const breadcrumbLabel = isEditing ? 'Edit intake' : 'Create website';

    return (
        <AppLayout title={pageTitle} breadcrumb={breadcrumbLabel}>
            <Head title={`${pageTitle} - VerityWeb`} />

            <div className="mx-auto max-w-3xl">
                {/* 4-Step Progress Stepper */}
                <div className="mb-8 grid grid-cols-4 border-b border-slate-200">
                    {['Business identity', 'Online presence', 'Upload files', 'Review'].map(
                        (label, i) => (
                            <button
                                key={label}
                                type="button"
                                onClick={() => i < step && setStep(i)}
                                disabled={i > step}
                                className={`flex min-h-16 flex-col items-center justify-center gap-1.5 border-b-2 pb-3 text-xs sm:text-sm font-medium transition-colors ${
                                    i <= step
                                        ? 'border-indigo-600 text-indigo-700'
                                        : 'border-transparent text-slate-400'
                                }`}
                            >
                                <span
                                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                                        stepHasError(i)
                                            ? 'bg-red-100 text-red-700 ring-2 ring-red-400 font-bold'
                                            : i < step
                                            ? 'bg-emerald-600 text-white'
                                            : i === step
                                            ? 'bg-indigo-600 text-white shadow-sm'
                                            : 'bg-slate-100 text-slate-500'
                                    }`}
                                >
                                    {stepHasError(i) ? '!' : (i < step ? '✓' : i + 1)}
                                </span>
                                <span>{label}</span>
                            </button>
                        )
                    )}
                </div>

                {/* Form Card */}
                <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
                    {hasAnyErrors && (
                        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 shadow-sm animate-in fade-in duration-200">
                            <div className="flex items-center gap-2 font-semibold text-red-900">
                                <span>⚠️ Form Submission Errors</span>
                            </div>
                            <p className="mt-1 text-xs text-red-700">
                                Please resolve the issues below before continuing:
                            </p>
                            <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-red-700 font-medium">
                                {Object.entries(errors).map(([k, msg]) => (
                                    <li key={k}>{msg}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="mb-7">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                            Step {step + 1} of 4
                        </p>
                        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                            {[
                                'Tell us about your business',
                                'Where can we find you online?',
                                'Add your business files',
                                'Review your information',
                            ][step]}
                        </h2>
                        <p className="mt-1.5 text-sm text-slate-500">
                            {[
                                'Start with the basics. We’ll use this to discover and ground your website.',
                                'Add links to your existing presence. You do not need to provide every field.',
                                'Menus, price lists, brochures, logos — anything with facts about your business.',
                                'Review the gathered information before we begin factual verification.',
                            ][step]}
                        </p>
                    </div>

                    <form onSubmit={handleSubmit}>
                        {/* Step 1: Business Identity */}
                        {step === 0 && (
                            <div className="space-y-5">
                                <div>
                                    <label htmlFor="name" className="block text-sm font-medium text-slate-700">
                                        Business name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="name"
                                        name="name"
                                        type="text"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        placeholder="e.g. Bloom & Bean Café"
                                        className="mt-2 min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                        required
                                    />
                                    {errors.name && (
                                        <p className="mt-1 text-xs text-red-600">{errors.name}</p>
                                    )}
                                </div>

                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="city" className="block text-sm font-medium text-slate-700">
                                            City <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            id="city"
                                            name="city"
                                            type="text"
                                            value={data.city}
                                            onChange={(e) => setData('city', e.target.value)}
                                            placeholder="e.g. Portland"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                            required
                                        />
                                        {errors.city && (
                                            <p className="mt-1 text-xs text-red-600">{errors.city}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="category" className="block text-sm font-medium text-slate-700">
                                            Category <span className="text-xs text-slate-400 font-normal">· Optional</span>
                                        </label>
                                        <input
                                            id="category"
                                            name="category"
                                            type="text"
                                            value={data.category}
                                            onChange={(e) => setData('category', e.target.value)}
                                            placeholder="e.g. Café & coffee shop"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                        />
                                        {errors.category && (
                                            <p className="mt-1 text-xs text-red-600">{errors.category}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
                                            Phone number <span className="text-xs text-slate-400 font-normal">· Optional</span>
                                        </label>
                                        <input
                                            id="phone"
                                            name="phone"
                                            type="text"
                                            value={data.phone}
                                            onChange={(e) => setData('phone', e.target.value)}
                                            placeholder="e.g. (503) 555-0142"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                        />
                                        {errors.phone && (
                                            <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="address" className="block text-sm font-medium text-slate-700">
                                            Street address <span className="text-xs text-slate-400 font-normal">· Optional</span>
                                        </label>
                                        <input
                                            id="address"
                                            name="address"
                                            type="text"
                                            value={data.address}
                                            onChange={(e) => setData('address', e.target.value)}
                                            placeholder="e.g. 124 Maple Street"
                                            className="mt-2 min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                        />
                                        {errors.address && (
                                            <p className="mt-1 text-xs text-red-600">{errors.address}</p>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="description" className="block text-sm font-medium text-slate-700">
                                        Short description <span className="text-xs text-slate-400 font-normal">· Optional</span>
                                    </label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        value={data.description}
                                        onChange={(e) => setData('description', e.target.value)}
                                        placeholder="What makes your business special? What do you offer?"
                                        rows={3}
                                        className="mt-2 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                    />
                                    {errors.description && (
                                        <p className="mt-1 text-xs text-red-600">{errors.description}</p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Step 2: Online Presence */}
                        {step === 1 && (
                            <div className="space-y-5">
                                {data.links.map((link, idx) => {
                                    const labels = [
                                        'Existing website',
                                        'Google Business profile URL',
                                        'Instagram profile URL',
                                    ];
                                    const label = labels[idx] || `Source URL ${idx + 1}`;
                                    const isInvalid =
                                        link && !/^https?:\/\/.+\..+/.test(link);

                                    return (
                                        <div key={idx}>
                                            <label className="block text-sm font-medium text-slate-700">
                                                {label} <span className="text-xs text-slate-400 font-normal">· Optional</span>
                                            </label>
                                            <div className="mt-2 flex items-center gap-2">
                                                <input
                                                    type="url"
                                                    value={link}
                                                    onChange={(e) => updateLink(idx, e.target.value)}
                                                    placeholder="https://"
                                                    className={`min-h-11 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                                                        isInvalid
                                                            ? 'border-red-300 ring-1 ring-red-300'
                                                            : 'border-slate-200'
                                                    }`}
                                                />
                                            </div>
                                            {isInvalid && (
                                                <p className="mt-1 text-xs text-red-600">
                                                    Please enter a valid URL starting with https://
                                                </p>
                                            )}
                                            {errors[`links.${idx}`] && (
                                                <p className="mt-1 text-xs text-red-600 font-medium">
                                                    {errors[`links.${idx}`]}
                                                </p>
                                            )}
                                            {idx === 0 && errors.links && (
                                                <p className="mt-1 text-xs text-red-600 font-medium">
                                                    {errors.links}
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}

                                <button
                                    type="button"
                                    onClick={addLink}
                                    className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    <Icon name="plus" className="h-4 w-4" />
                                    Add another source link
                                </button>
                            </div>
                        )}

                        {/* Step 3: Upload Business Files */}
                        {step === 2 && (
                            <div className="space-y-5">
                                <div className="rounded-lg bg-emerald-50 p-4 border border-emerald-200 text-xs text-emerald-800 leading-relaxed">
                                    <strong>Evidence Ingestion:</strong> Documents uploaded here are securely processed by VerityWeb's Evidence Engine. Text-based PDFs and business menus are extracted to ground your business facts.
                                </div>

                                {existingFiles.length > 0 && (
                                    <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
                                        <h4 className="text-xs font-semibold text-slate-800 mb-2 flex items-center gap-1.5">
                                            <Icon name="check" className="h-4 w-4 text-emerald-600" />
                                            Already Saved Documents & Images ({existingFiles.length})
                                        </h4>
                                        <div className="divide-y divide-slate-200/60 max-h-44 overflow-y-auto bg-white rounded-md border border-slate-200 px-3">
                                            {existingFiles.map((ef) => (
                                                <div key={ef.id} className="py-2 flex items-center justify-between text-xs">
                                                    <span className="truncate text-slate-700 font-medium">{ef.name}</span>
                                                    <span className="text-slate-400 shrink-0 ml-2">{(ef.size / 1024).toFixed(0)} KB · Saved in project</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <label
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={handleFileDrop}
                                    className="flex min-h-52 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-6 text-center transition-colors hover:bg-indigo-50/70"
                                >
                                    <Icon name="upload" className="mb-3 h-8 w-8 text-indigo-600" />
                                    <span className="text-sm font-medium text-slate-900">
                                        Drop your business files here, or{' '}
                                        <span className="text-indigo-600 underline">browse files</span>
                                    </span>
                                    <span className="mt-1.5 text-xs text-slate-500">
                                        Supports PDF, JPG, PNG, or WebP (Menus, price lists, brochures)
                                    </span>
                                    <input
                                        type="file"
                                        multiple
                                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                                        className="sr-only"
                                        onChange={handleFileInput}
                                    />
                                </label>
                                {errors.files && (
                                    <p className="text-xs text-red-600 font-medium">{errors.files}</p>
                                )}

                                {data.files.length === 0 ? (
                                    <p className="text-center text-xs text-slate-500">
                                        No files attached yet. You can also skip this and add them later.
                                    </p>
                                ) : (
                                    <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                                        {data.files.map((file, idx) => (
                                            <div
                                                key={idx}
                                                className="flex flex-col p-3.5 space-y-1"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <Icon name="file" className="h-5 w-5 text-indigo-600 shrink-0" />
                                                        <div className="truncate">
                                                            <p className="truncate text-sm font-medium text-slate-800">
                                                                {file.name}
                                                            </p>
                                                            <p className="text-xs text-slate-400">
                                                                {(file.size / 1024).toFixed(0)} KB · Ready to upload & extract
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeFile(idx)}
                                                        className="flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                                        title="Remove"
                                                    >
                                                        ×
                                                    </button>
                                                </div>
                                                {errors[`files.${idx}`] && (
                                                    <p className="text-xs text-red-600 font-medium">
                                                        {errors[`files.${idx}`]}
                                                    </p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Step 4: Review Information */}
                        {step === 3 && (
                            <div className="space-y-4">
                                {[
                                    {
                                        title: 'Business identity',
                                        stepIndex: 0,
                                        items: [
                                            { label: 'Name', val: data.name },
                                            { label: 'City', val: data.city },
                                            { label: 'Category', val: data.category || 'Not specified' },
                                            { label: 'Address', val: data.address || 'Not specified' },
                                            { label: 'Phone', val: data.phone || 'Not specified' },
                                        ],
                                    },
                                    {
                                        title: 'Online sources',
                                        stepIndex: 1,
                                        summary:
                                            data.links.filter(Boolean).join(', ') ||
                                            'No online links provided',
                                    },
                                    {
                                        title: 'Business files',
                                        stepIndex: 2,
                                        summary:
                                            [
                                                ...existingFiles.map((f) => `${f.name} (saved)`),
                                                ...data.files.map((f: File) => f.name),
                                            ].join(', ') || 'No documents uploaded',
                                    },
                                ].map((sec) => (
                                    <div
                                        key={sec.title}
                                        className="rounded-lg border border-slate-200 p-4 bg-white"
                                    >
                                        <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                                            <h3 className="text-sm font-semibold text-slate-900">
                                                {sec.title}
                                            </h3>
                                            <button
                                                type="button"
                                                onClick={() => setStep(sec.stepIndex)}
                                                className="text-xs font-medium text-indigo-600 hover:underline"
                                            >
                                                Edit
                                            </button>
                                        </div>
                                        {sec.items ? (
                                            <dl className="grid gap-2 text-xs sm:grid-cols-2">
                                                {sec.items.map((it) => (
                                                    <div key={it.label}>
                                                        <dt className="text-slate-400">{it.label}</dt>
                                                        <dd className="font-medium text-slate-800">
                                                            {it.val}
                                                        </dd>
                                                    </div>
                                                ))}
                                            </dl>
                                        ) : (
                                            <p className="text-xs text-slate-600">{sec.summary}</p>
                                        )}
                                    </div>
                                ))}

                                {hasAnyErrors && (
                                    <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                                        <p className="text-xs font-semibold text-red-900">
                                            ⚠️ Form errors must be resolved before proceeding:
                                        </p>
                                        <ul className="mt-1.5 list-disc list-inside space-y-1 text-xs text-red-700">
                                            {Object.entries(errors).map(([k, m]) => (
                                                <li key={k}>{m}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                <div className="rounded-lg bg-indigo-50/60 border border-indigo-100 p-4">
                                    <p className="text-xs leading-5 text-indigo-900 font-medium">
                                        🛡️ Truth-First Guarantee: We will only extract and verify factual information from these sources. No details will be invented.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Navigation Actions */}
                        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6">
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => (step > 0 ? setStep(step - 1) : window.history.back())}
                                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Back
                                </button>

                                <button
                                    type="button"
                                    disabled={savingDraft || processing}
                                    onClick={handleSaveDraft}
                                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
                                    title="Save your progress as a draft and resume anytime"
                                >
                                    {savingDraft ? (
                                        <>
                                            <svg className="h-4 w-4 animate-spin text-slate-500" viewBox="0 0 24 24" fill="none">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                                            </svg>
                                            <span>Saving draft…</span>
                                        </>
                                    ) : (
                                        <>
                                            <Icon name="file" className="h-4 w-4 text-slate-500" />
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
                                {step < 3 ? (
                                    <button
                                        key={`continue-step-${step}`}
                                        type="button"
                                        disabled={!canContinue()}
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setStep((prev) => Math.min(prev + 1, 3));
                                        }}
                                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Continue
                                        <Icon name="arrow" className="h-4 w-4" />
                                    </button>
                                ) : (
                                    <button
                                        key="submit-step-final"
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                                    >
                                        {processing ? 'Saving & Analyzing…' : (isEditing || currentProjectId ? 'Save Changes & Review' : 'Start Research & Verification')}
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
