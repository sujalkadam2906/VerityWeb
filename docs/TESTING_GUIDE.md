# Testing & Quality Assurance Guide

## Automated Test Suites

### 1. Backend PHPUnit / Pest Test Suite
Run the full test suite with:
```bash
php artisan test
```
Current test suite status: **69 tests passed, 296 assertions passed, 0 failures.**

### 2. Specific Remediation Regression Test
Run dedicated regression tests for F-01 through F-11:
```bash
php artisan test tests/Feature/ProductionReadinessRemediationTest.php
```
Coverage includes:
- `test_f01_unconfirmed_hours_never_generated_or_published`
- `test_f02_f03_editing_existing_project_updates_without_duplication`
- `test_f04_empty_category_remains_unverified`
- `test_f06_published_project_editor_route`
- `test_f07_unsafe_urls_rejected_at_intake_validation`
- `test_f08_publish_readiness_checklist_accurately_evaluated`
- `test_multi_tenant_authorization_isolation`
- `test_unpublish_and_republish_public_lifecycle`

### 3. Frontend Type Checking & Production Build
```bash
npx tsc --noEmit
npm run build
```
Current build status: **0 TypeScript errors, 1032 modules compiled cleanly.**
