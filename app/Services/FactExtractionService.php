<?php

namespace App\Services;

use App\Models\BusinessEvidence;
use App\Models\BusinessFact;
use App\Models\BusinessProject;
use Illuminate\Support\Str;

class FactExtractionService
{
    /**
     * Ingest base facts from the user's direct intake submission.
     */
    public function syncIntakeFacts(BusinessProject $project): void
    {
        // 1. Business Name
        BusinessFact::updateOrCreate(
            ['business_project_id' => $project->id, 'fact_key' => 'name', 'source_label' => 'Direct Owner Intake'],
            [
                'fact_type' => 'identity',
                'fact_value' => $project->name,
                'status' => 'confirmed',
                'confidence' => 1.0,
                'user_confirmed' => true,
            ]
        );

        // 2. City
        BusinessFact::updateOrCreate(
            ['business_project_id' => $project->id, 'fact_key' => 'city', 'source_label' => 'Direct Owner Intake'],
            [
                'fact_type' => 'location',
                'fact_value' => $project->city,
                'status' => 'confirmed',
                'confidence' => 1.0,
                'user_confirmed' => true,
            ]
        );

        // 3. Category
        if ($project->category) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'category', 'source_label' => 'Direct Owner Intake'],
                [
                    'fact_type' => 'identity',
                    'fact_value' => $project->category,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        // 4. Street Address
        if ($project->address) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'address', 'source_label' => 'Direct Owner Intake'],
                [
                    'fact_type' => 'location',
                    'fact_value' => $project->address,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        // 5. Phone
        if ($project->phone) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'phone', 'source_label' => 'Direct Owner Intake'],
                [
                    'fact_type' => 'contact',
                    'fact_value' => $project->phone,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        // 6. Description / Overview
        if ($project->description) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'description', 'source_label' => 'Direct Owner Intake'],
                [
                    'fact_type' => 'description',
                    'fact_value' => $project->description,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        // 7. Operating Hours (if already present in sections_data)
        $existingHours = $project->sections_data['operating_hours'] ?? null;
        if ($existingHours) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'operating_hours', 'source_label' => 'Owner Confirmed Schedule'],
                [
                    'fact_type' => 'schedule',
                    'fact_value' => $existingHours,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        // 8. Identity Disambiguation Check (PRD FR-06)
        $this->checkIdentityDisambiguation($project);
    }

    /**
     * Check for ambiguous or duplicate business identities in the same locality.
     * Prevents confusing businesses with identical or similar names (FR-06).
     */
    public function checkIdentityDisambiguation(BusinessProject $project): void
    {
        $similar = BusinessProject::where('city', $project->city)
            ->where('id', '!=', $project->id)
            ->where(function ($q) use ($project) {
                $trimmed = strtolower(trim($project->name));
                $q->whereRaw('LOWER(name) = ?', [$trimmed])
                  ->orWhereRaw('LOWER(name) LIKE ?', ['%' . $trimmed . '%']);
            })
            ->first();

        if ($similar) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'identity_disambiguation'],
                [
                    'fact_type' => 'identity',
                    'fact_value' => "Pending Confirmation: Is this business distinct from [{$similar->name}]?",
                    'source_label' => 'Identity Disambiguation Engine',
                    'status' => 'conflicting',
                    'confidence' => 0.7,
                    'conflict_explanation' => "Another business with a similar name ('{$similar->name}') exists in {$project->city}. Please confirm whether this project is a separate entity or a duplicate.",
                    'user_confirmed' => false,
                ]
            );
        }
    }

    /**
     * Extract facts from processed evidence and identify potential conflicts.
     */
    public function extractFromEvidence(BusinessEvidence $evidence): void
    {
        $project = $evidence->project;
        $rawLabel = $evidence->file_type === 'url' ? ($evidence->source_url ?: $evidence->file_name) : "Document: {$evidence->file_name}";
        $sourceLabel = mb_substr(DocumentProcessingService::normalizeToUtf8($rawLabel), 0, 250, 'UTF-8');
        $text = $evidence->extracted_text ?: '';
        $meta = $evidence->metadata ?: [];

        // Check for phone numbers
        $phones = $meta['found_phones'] ?? [];
        if (empty($phones) && !empty($text)) {
            preg_match_all('/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/', $text, $pMatches);
            $phones = array_values(array_unique(array_filter($pMatches[0] ?? [])));
        }

        foreach ($phones as $phone) {
            $existingPhoneFact = BusinessFact::where('business_project_id', $project->id)
                ->where('fact_key', 'phone')
                ->where('status', 'confirmed')
                ->first();

            if ($existingPhoneFact) {
                // If the phone numbers normalize to different digits, flag a conflict
                $normExisting = preg_replace('/\D/', '', $existingPhoneFact->fact_value);
                $normNew = preg_replace('/\D/', '', $phone);

                if ($normExisting !== $normNew && strlen($normNew) >= 7) {
                    $newFact = BusinessFact::create([
                        'business_project_id' => $project->id,
                        'business_evidence_id' => $evidence->id,
                        'fact_type' => 'contact',
                        'fact_key' => 'phone',
                        'fact_value' => $phone,
                        'source_label' => $sourceLabel,
                        'status' => 'conflicting',
                        'confidence' => 0.85,
                        'conflict_with_id' => $existingPhoneFact->id,
                        'conflict_explanation' => "Owner intake lists [{$existingPhoneFact->fact_value}], but {$sourceLabel} states [{$phone}].",
                        'user_confirmed' => false,
                    ]);

                    // Update existing to show conflict status
                    $existingPhoneFact->update([
                        'status' => 'conflicting',
                        'conflict_with_id' => $newFact->id,
                        'conflict_explanation' => "{$sourceLabel} lists an alternate number [{$phone}].",
                    ]);
                    continue;
                }
            } else {
                BusinessFact::create([
                    'business_project_id' => $project->id,
                    'business_evidence_id' => $evidence->id,
                    'fact_type' => 'contact',
                    'fact_key' => 'phone',
                    'fact_value' => $phone,
                    'source_label' => $sourceLabel,
                    'status' => 'needs_review',
                    'confidence' => 0.85,
                    'user_confirmed' => false,
                ]);
            }
        }

        // Check for operating hours patterns (e.g. "Mon-Fri: 9am - 5pm")
        if (!empty($text)) {
            $hoursPattern = '/(?:Monday|Mon|Tue|Wednesday|Wed|Thu|Thursday|Friday|Fri|Saturday|Sat|Sunday|Sun)[\s\w–-]+:\s*\d{1,2}(?::\d{2})?\s*(?:AM|PM|am|pm)\s*[–-]\s*\d{1,2}(?::\d{2})?\s*(?:AM|PM|am|pm)/i';
            if (preg_match($hoursPattern, $text, $hoursMatch)) {
                $foundHours = trim($hoursMatch[0]);

                $existingHoursFact = BusinessFact::where('business_project_id', $project->id)
                    ->where('fact_key', 'operating_hours')
                    ->first();

                if (!$existingHoursFact) {
                    BusinessFact::create([
                        'business_project_id' => $project->id,
                        'business_evidence_id' => $evidence->id,
                        'fact_type' => 'schedule',
                        'fact_key' => 'operating_hours',
                        'fact_value' => $foundHours,
                        'source_label' => $sourceLabel,
                        'status' => 'needs_review',
                        'confidence' => 0.9,
                        'user_confirmed' => false,
                    ]);
                }
            }
        }

        // Check for email addresses
        $emails = $meta['found_emails'] ?? [];
        if (empty($emails) && !empty($text)) {
            preg_match_all('/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/', $text, $eMatches);
            $emails = array_values(array_unique(array_filter($eMatches[0] ?? [])));
        }

        foreach ($emails as $email) {
            $existingEmailFact = BusinessFact::where('business_project_id', $project->id)
                ->where('fact_key', 'email')
                ->first();

            if (!$existingEmailFact) {
                BusinessFact::create([
                    'business_project_id' => $project->id,
                    'business_evidence_id' => $evidence->id,
                    'fact_type' => 'contact',
                    'fact_key' => 'email',
                    'fact_value' => strtolower(trim($email)),
                    'source_label' => $sourceLabel,
                    'status' => 'needs_review',
                    'confidence' => 0.85,
                    'user_confirmed' => false,
                ]);
            }
        }

        // Check for established / founded year
        if (!empty($text)) {
            if (preg_match('/\b(?:founded\s+(?:in\s+)?|since\s+|est(?:ablished)?\.?\s+)(19\d{2}|20\d{2})\b/i', $text, $yMatch)) {
                $foundYear = $yMatch[1];
                $existingYearFact = BusinessFact::where('business_project_id', $project->id)
                    ->where('fact_key', 'founded_year')
                    ->first();

                if (!$existingYearFact) {
                    BusinessFact::create([
                        'business_project_id' => $project->id,
                        'business_evidence_id' => $evidence->id,
                        'fact_type' => 'identity',
                        'fact_key' => 'founded_year',
                        'fact_value' => $foundYear,
                        'source_label' => $sourceLabel,
                        'status' => 'needs_review',
                        'confidence' => 0.9,
                        'user_confirmed' => false,
                    ]);
                }
            }
        }
    }

    /**
     * Ingest and synchronize structured profile facts from Guided or Hybrid onboarding.
     */
    public function syncProfileFacts(BusinessProject $project, array $profileData, string $mode = 'guided'): void
    {
        $sourceLabel = match ($mode) {
            'hybrid' => 'Hybrid Onboarding (User & Evidence)',
            'upload_first' => 'Upload-first Onboarding',
            default => 'Guided Questionnaire',
        };

        // 1. Identity facts
        if (!empty($profileData['identity']['name'])) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'name'],
                [
                    'fact_type' => 'identity',
                    'fact_value' => trim($profileData['identity']['name']),
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        if (!empty($profileData['identity']['category'])) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'category'],
                [
                    'fact_type' => 'identity',
                    'fact_value' => trim($profileData['identity']['category']),
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        if (!empty($profileData['identity']['founded_year'])) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'founded_year'],
                [
                    'fact_type' => 'identity',
                    'fact_value' => trim((string)$profileData['identity']['founded_year']),
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        if (!empty($profileData['identity']['description'])) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'description'],
                [
                    'fact_type' => 'description',
                    'fact_value' => trim($profileData['identity']['description']),
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        // 2. Location facts
        if (!empty($profileData['location']['city'])) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'city'],
                [
                    'fact_type' => 'location',
                    'fact_value' => trim($profileData['location']['city']),
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        if (!empty($profileData['location']['address'])) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'address'],
                [
                    'fact_type' => 'location',
                    'fact_value' => trim($profileData['location']['address']),
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        if (!empty($profileData['location']['pincode'])) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'pincode'],
                [
                    'fact_type' => 'location',
                    'fact_value' => trim((string)$profileData['location']['pincode']),
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        if (!empty($profileData['location']['service_areas'])) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'service_areas'],
                [
                    'fact_type' => 'location',
                    'fact_value' => trim($profileData['location']['service_areas']),
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        // 3. Contact facts
        if (!empty($profileData['contact']['phone'])) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'phone'],
                [
                    'fact_type' => 'contact',
                    'fact_value' => trim($profileData['contact']['phone']),
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        if (!empty($profileData['contact']['whatsapp'])) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'whatsapp'],
                [
                    'fact_type' => 'contact',
                    'fact_value' => trim($profileData['contact']['whatsapp']),
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        if (!empty($profileData['contact']['email'])) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'email'],
                [
                    'fact_type' => 'contact',
                    'fact_value' => trim(strtolower($profileData['contact']['email'])),
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        // 4. Products & Services facts
        if (!empty($profileData['products_services']) && is_array($profileData['products_services'])) {
            $validItems = array_values(array_filter($profileData['products_services'], function ($item) {
                return !empty($item['name']);
            }));

            if (!empty($validItems)) {
                BusinessFact::updateOrCreate(
                    ['business_project_id' => $project->id, 'fact_key' => 'products_services'],
                    [
                        'fact_type' => 'offerings',
                        'fact_value' => json_encode($validItems),
                        'source_label' => $sourceLabel,
                        'status' => 'confirmed',
                        'confidence' => 1.0,
                        'user_confirmed' => true,
                    ]
                );

                foreach ($validItems as $idx => $p) {
                    $pKey = 'product_' . ($idx + 1);
                    $val = $p['name'];
                    if (!empty($p['price'])) {
                        $val .= ' - ' . $p['price'];
                    }
                    if (!empty($p['desc'])) {
                        $val .= ' (' . $p['desc'] . ')';
                    }
                    BusinessFact::updateOrCreate(
                        ['business_project_id' => $project->id, 'fact_key' => $pKey],
                        [
                            'fact_type' => 'offerings',
                            'fact_value' => $val,
                            'source_label' => $sourceLabel,
                            'status' => 'confirmed',
                            'confidence' => 1.0,
                            'user_confirmed' => true,
                        ]
                    );
                }
            }
        }

        // 5. Operations facts
        if (!empty($profileData['operations']['hours'])) {
            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'operating_hours'],
                [
                    'fact_type' => 'schedule',
                    'fact_value' => trim($profileData['operations']['hours']),
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        if (!empty($profileData['operations']['payment_methods'])) {
            $methods = is_array($profileData['operations']['payment_methods'])
                ? implode(', ', $profileData['operations']['payment_methods'])
                : trim($profileData['operations']['payment_methods']);

            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'payment_methods'],
                [
                    'fact_type' => 'operations',
                    'fact_value' => $methods,
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        if (!empty($profileData['operations']['facilities'])) {
            $facilities = is_array($profileData['operations']['facilities'])
                ? implode(', ', $profileData['operations']['facilities'])
                : trim($profileData['operations']['facilities']);

            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'amenities'],
                [
                    'fact_type' => 'facilities',
                    'fact_value' => $facilities,
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }

        // 6. Objectives
        if (!empty($profileData['objectives'])) {
            $objs = is_array($profileData['objectives'])
                ? implode(', ', $profileData['objectives'])
                : trim($profileData['objectives']);

            BusinessFact::updateOrCreate(
                ['business_project_id' => $project->id, 'fact_key' => 'website_objectives'],
                [
                    'fact_type' => 'strategy',
                    'fact_value' => $objs,
                    'source_label' => $sourceLabel,
                    'status' => 'confirmed',
                    'confidence' => 1.0,
                    'user_confirmed' => true,
                ]
            );
        }
    }

    /**
     * Analyze project for missing essential business information and unresolved conflicts.
     * Generates intelligent, non-intrusive assistant guidance for what to ask next.
     */
    public function analyzeMissingAndConflicts(BusinessProject $project): array
    {
        $facts = BusinessFact::where('business_project_id', $project->id)
            ->where('status', 'confirmed')
            ->pluck('fact_value', 'fact_key')
            ->toArray();

        $missing = [];

        // Essential checklist with user-friendly explanations
        $checklist = [
            'name' => [
                'label' => 'Business Name',
                'importance' => 'required',
                'reason' => 'Required to establish your website identity and branding.',
                'step' => 0,
            ],
            'city' => [
                'label' => 'City / Location',
                'importance' => 'required',
                'reason' => 'Required so local customers and search engines know where you operate.',
                'step' => 1,
            ],
            'phone' => [
                'label' => 'Contact Phone Number',
                'importance' => 'high',
                'reason' => 'Enables visitors to call or message your business directly from your hero section.',
                'step' => 2,
            ],
            'address' => [
                'label' => 'Physical Address',
                'importance' => 'high',
                'reason' => 'Provides store/office directions on your Location and Footer sections.',
                'step' => 1,
            ],
            'operating_hours' => [
                'label' => 'Operating Hours',
                'importance' => 'recommended',
                'reason' => 'Informs customers when you are open for visits, inquiries, or deliveries.',
                'step' => 4,
            ],
            'description' => [
                'label' => 'Business Overview & Story',
                'importance' => 'recommended',
                'reason' => 'Powers the About/Heritage section to tell your story and build credibility.',
                'step' => 0,
            ],
            'products_services' => [
                'label' => 'Products or Services List',
                'importance' => 'recommended',
                'reason' => 'Populates the Specialties/Services showcase section with your offerings.',
                'step' => 3,
            ],
            'email' => [
                'label' => 'Business Email',
                'importance' => 'optional',
                'reason' => 'Provides an inquiry channel for formal quotes or customer questions.',
                'step' => 2,
            ],
        ];

        foreach ($checklist as $key => $info) {
            $hasVal = !empty($facts[$key]) || !empty($project->{$key});
            if (!$hasVal) {
                $missing[] = [
                    'key' => $key,
                    'label' => $info['label'],
                    'importance' => $info['importance'],
                    'reason' => $info['reason'],
                    'step' => $info['step'],
                ];
            }
        }

        // Check for genuine images
        $hasLogo = $project->evidences()->where('file_type', 'image')->exists();
        if (!$hasLogo) {
            $missing[] = [
                'key' => 'images',
                'label' => 'Logo & Business Photos',
                'importance' => 'recommended',
                'reason' => 'Visual photographs enhance the hero banner and gallery sections.',
                'step' => 5,
            ];
        }

        // Detect conflicts
        $conflicts = BusinessFact::where('business_project_id', $project->id)
            ->where('status', 'conflicting')
            ->with(['conflictingFact', 'evidence'])
            ->get()
            ->map(function ($cf) {
                return [
                    'id' => $cf->id,
                    'fact_key' => $cf->fact_key,
                    'fact_value' => $cf->fact_value,
                    'source_label' => $cf->source_label,
                    'explanation' => $cf->conflict_explanation,
                    'conflict_with_id' => $cf->conflict_with_id,
                ];
            })
            ->toArray();

        return [
            'missing_fields' => $missing,
            'missing_count' => count($missing),
            'has_essential_missing' => collect($missing)->contains(fn ($m) => in_array($m['importance'], ['required', 'high'])),
            'conflicts' => $conflicts,
            'conflict_count' => count($conflicts),
            'has_conflicts' => count($conflicts) > 0,
        ];
    }

    /**
     * Resolve a conflict by confirming one fact and rejecting the alternative.
     */
    public function resolveConflict(BusinessFact $chosenFact, ?string $editedValue = null): void
    {
        if ($editedValue !== null && trim($editedValue) !== '') {
            $chosenFact->fact_value = trim($editedValue);
        }

        $chosenFact->status = 'confirmed';
        $chosenFact->user_confirmed = true;
        $chosenFact->conflict_explanation = null;

        if ($chosenFact->conflict_with_id) {
            $otherFact = BusinessFact::find($chosenFact->conflict_with_id);
            if ($otherFact) {
                $otherFact->status = 'rejected';
                $otherFact->conflict_explanation = 'Rejected in favor of ' . $chosenFact->source_label;
                $otherFact->save();
            }
        }

        $chosenFact->conflict_with_id = null;
        $chosenFact->save();

        // Update main project column if applicable (e.g. phone or operating_hours)
        $project = $chosenFact->project;
        if ($chosenFact->fact_key === 'phone') {
            $project->phone = $chosenFact->fact_value;
            $project->save();
        } elseif ($chosenFact->fact_key === 'operating_hours') {
            $sections = $project->sections_data ?? [];
            $sections['operating_hours'] = $chosenFact->fact_value;
            $project->sections_data = $sections;
            $project->save();
        }
    }
}
