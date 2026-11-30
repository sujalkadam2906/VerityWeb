# VerityWeb — Project Decisions

## 1. Project Goal

VerityWeb is an AI-powered website builder that helps small businesses create, customise and publish websites using their business information, online sources and uploaded materials.

The priority was to build a functional end-to-end product rather than just a UI prototype.

---

## 2. Key Technical Decisions

### Laravel for the Backend

**Decision:** Use Laravel as the backend framework.

**Reason:** Laravel provides routing, controllers, validation, database access, authentication support, migrations and a structured application architecture, allowing the project to be developed efficiently.

**Alternative considered:** Building a custom backend using Node.js or another framework.

---

### React + TypeScript for the Frontend

**Decision:** Use React with TypeScript, integrated with Laravel through Inertia.js.

**Reason:** React supports reusable interactive UI components, while TypeScript helps catch type-related errors during development. Inertia allows the frontend to work with Laravel routes without building a completely separate frontend API architecture.

---

### PostgreSQL Instead of MySQL

**Decision:** Use PostgreSQL for the database.

**Reason:** PostgreSQL provides relational database capabilities and flexible JSON data storage, useful for structured business information and generated website content.

**Trade-off:** The assignment specified MySQL. PostgreSQL was used instead, which is a deviation from the original requirement. Laravel supports both, but strict MySQL compliance would require migration and testing.

---

### Gemini for AI-Assisted Generation

**Decision:** Use Google's Gemini API for AI-assisted information processing and website generation.

**Reason:** It provides capabilities for processing business information and generating website content while allowing the application to orchestrate the generation workflow.

**Trade-off:** Generation depends on API availability, rate limits, response quality and external service constraints.

---

### Fact Grounding and Validation

**Decision:** Use business evidence and validation safeguards to reduce unsupported AI-generated claims.

**Reason:** Incorrect addresses, phone numbers, branches, products or other business facts can damage trust. Generated content should be grounded in available business information rather than blindly accepted.

**Trade-off:** Validation can reduce unsupported content but cannot guarantee that every generated statement is correct. Human review remains important.

---

### Shared Website Rendering

**Decision:** Use shared rendering components for published business websites while supporting themes and business-specific content.

**Reason:** Shared components make visual consistency, responsive improvements and maintenance easier without building an entirely separate website implementation for every business.

---

### Deployment

**Decision:** Deploy the application using Render.

**Reason:** It provides a practical deployment workflow for hosting the application without managing dedicated infrastructure.

**Trade-off:** Free-tier or resource-constrained hosting may introduce cold starts, performance limitations and availability constraints.

---

## 3. What Was Prioritised

- End-to-end business website generation workflow.
- Business information intake.
- AI-assisted content generation.
- Website customisation and editing.
- Multiple website themes.
- Public website publishing.
- Responsive presentation.
- Business fact validation and grounding.
- Testing and production deployment.

---

## 4. What Was Cut or Deferred

The following were intentionally excluded or deferred to keep the implementation focused:

- Advanced drag-and-drop website builder.
- Fully custom visual editing of every component.
- Custom domains and domain management.
- Advanced SEO analytics and marketing dashboards.
- E-commerce checkout and payment integration.
- Appointment booking and advanced business integrations.
- Extensive analytics and visitor tracking.
- Full enterprise-level scalability and monitoring.
- Complete elimination of AI hallucinations.
- Support for every possible business type and layout.

These features can be considered in future iterations based on user feedback and priorities.

---

## 5. Known Limitations

- AI-generated information may require manual verification.
- Generation quality depends on available source information.
- External AI services may fail, become rate-limited or be unavailable.
- Hosting resources may affect response time and availability.
- MySQL was specified in the assignment, but PostgreSQL was used.
- The current theme and component system has a defined set of customisation options rather than unrestricted visual editing.

---

## 6. What I Would Improve Next

1. Improve factual verification and source traceability.
2. Strengthen error handling and recovery for AI failures.
3. Improve user feedback during long-running generation.
4. Add additional business-specific website templates.
5. Improve accessibility and responsive design.
6. Add custom-domain support.
7. Expand automated integration and end-to-end tests.
8. Gather feedback from real small-business owners and prioritise improvements based on actual usage.

---

## 7. Development Approach

The project was developed iteratively:

1. Define the problem and core workflow.
2. Implement the application architecture.
3. Build the business information intake.
4. Integrate AI processing and website generation.
5. Implement editing, themes and publishing.
6. Investigate and address factual and UI issues.
7. Run tests and production builds.
8. Deploy and verify the published websites.

The focus was on delivering a usable end-to-end product, testing its core workflow and identifying areas for future improvement.
