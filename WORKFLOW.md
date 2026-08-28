# WORKFLOW.md - Automated Land Dispute Monitoring System

## Project Goal
The system monitors authorized regional newspaper content for land/property dispute notices and converts those notices into structured, searchable, actionable information for real-estate clients.

---

## Core Pipeline
The immutable logical pipeline is:

```text
NEWSPAPER SOURCE
       ↓
CONTENT ACQUISITION
       ↓
DOCUMENT / IMAGE STORAGE
       ↓
IMAGE PREPROCESSING
       ↓
OCR
       ↓
TEXT CLEANING
       ↓
LAND-DISPUTE DETECTION
       ↓
AI / NLP ANALYSIS
       ↓
ENTITY EXTRACTION
       ↓
PROPERTY / CLIENT MATCHING
       ↓
RISK / PRIORITY ASSESSMENT
       ↓
DATABASE STORAGE
       ↓
CLIENT DASHBOARD
       ↓
ALERT / NOTIFICATION
```

This logical pipeline must not be removed or bypassed. Individual technologies may be replaced in the future, but the logical workflow must remain intact unless explicitly approved.

---

## Newspaper Acquisition
The system must support authorized acquisition of newspaper content. Potential sources include:
- Licensed digital newspaper editions
- Authorized APIs
- Authorized newspaper subscriptions
- Scanned physical newspapers obtained through legitimate subscriptions

Do NOT implement unauthorized scraping, paywall bypassing, DRM circumvention, or copyright circumvention.

Each newspaper edition should retain metadata:
- Publication name
- Edition
- Date
- Language
- Page number
- Source
- Acquisition timestamp
- Original document/image reference

---

## OCR Pipeline
The OCR module converts newspaper images/PDF pages into machine-readable text. It should support regional Indian languages.

OCR implementation must be modular, adhering to a conceptual interface:
```text
OCRService
 ├── extractText(imagePath)
 ├── extractLayout(imagePath)
 └── getConfidence(imagePath)
```
Do not hard-code OCR functionality into UI components.

---

## AI / NLP Analysis
The system must identify whether extracted newspaper content is relevant to land/property disputes, including:
- Land ownership, boundary, or survey-number disputes
- Encroachment notices
- Court notices or property attachment notices
- Auction/sale-related legal disputes, inheritance claims, or title-related disputes

The AI pipeline performs:
1. **Classification**: Determine if a notice is relevant to land/property disputes.
2. **Entity Extraction**: Extract Survey number, property number, village, taluk, district, state, location, parties, court, case number, authority, notice type, dates, and contact details.
3. **Summarization**: Generate a concise summary of the dispute.
4. **Confidence**: Provide confidence scores for classifications and extractions.

Original notice/source text must be preserved so users can verify the AI result.

---

## Property Matching
Clients register monitored properties containing:
- Property ID, Survey Number, Property Number, Village, Taluk, District, State, Location, Additional Identifiers, Client ID.

Matching compares dispute notices with monitored properties using:
- Survey-number matching
- Property-number matching
- Village, Taluk, District matching
- Geographic proximity or fuzzy/entity matching.

This matching engine must run in a separate backend service, not inside UI components.

---

## Risk / Priority System
Notices matched to properties are scored and assigned a level: `HIGH`, `MEDIUM`, or `LOW`.
Factors include:
- Match confidence (exact vs fuzzy)
- Notice category (e.g. court notice, attachment vs general claim)
- Extraction confidence

Scoring is handled entirely in backend/service layers; the UI only displays the result.

---

## Client Dashboard
A presentation layer displaying monitored properties, disputes, risk details, OCR text, original clipping references, and historical alerts. 

The dashboard can be completely redesigned. A redesign must NOT modify OCR, AI, database, matching, or risk services.

---

## Notification System
Triggers alerts (dashboard, email, SMS) when a dispute notice matches a monitored property. Notification business logic must reside in backend services.

---

## Database
Database logic must be kept separate from the UI. Schema contains:
`User`, `Client`, `Subscription`, `Property`, `Newspaper`, `NewspaperEdition`, `NewspaperPage`, `Document`, `OCRResult`, `DisputeNotice`, `ExtractedEntity`, `PropertyMatch`, `RiskAssessment`, `Notification`, `AuditLog`.

---

## Subscription Model
B2B SaaS structure:
- **Basic**: Limited monitored properties, limited region coverage, dashboard alerts.
- **Professional**: Expanded properties, email notifications, analytics.
- **Enterprise**: Large portfolios, multi-user, API access, custom coverage.

Subscription checks must run on backend/service layers.

---

## API-First Architecture
All functionality must flow:
```text
UI → API / Application Services → Business Logic → Database / External Services
```

---

## UI Independence Rule (Non-Negotiable)
The frontend interface can be completely redesigned at any time without breaking the core processing pipeline. When modifying the UI, do NOT modify backend service layers unless a contract change is explicitly requested.

---

## Design System
Centralize styling tokens (colors, layout, spacing, components) in a modular stylesheet (`main.css`) to allow visual styles to evolve independently.

---

## Change Safety Rule
Before making changes, classify them:
- **UI CHANGE**: Safe to execute, preserves API contracts.
- **API CHANGE**: Verify UI & service contracts.
- **BUSINESS LOGIC CHANGE**: Verify against `WORKFLOW.md`.
- **DATABASE CHANGE**: Manage migrations and compatibility.
- **AI/OCR CHANGE**: Maintain processing pipeline.
- **WORKFLOW CHANGE**: Requires explicit user approval.
