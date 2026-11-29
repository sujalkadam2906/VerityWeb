# AI Generation & Grounding Flow Diagram

This diagram visualizes how confirmed facts are processed by the dual-tier generation engine to produce grounded website copy.

```mermaid
flowchart TD
    Start([User Clicks 'Generate Website']) --> FetchFacts["Fetch Confirmed Facts from Database (is_confirmed = true)"]
    FetchFacts --> CheckAPI{"Is GEMINI_API_KEY Configured & Active?"}

    CheckAPI -->|Yes| BuildPrompt["Build Structured System Instruction\n('NEVER INVENT FACTS')"]
    BuildPrompt --> CallGemini["Send HTTP POST to Gemini 1.5 Flash API\n(temperature: 0.1, responseMimeType: application/json)"]
    
    CallGemini --> EvalResponse{"API Response Status"}
    
    EvalResponse -->|200 OK| CleanJSON["Clean Stray Markdown Fences (```json)"]
    CleanJSON --> GroundingCheck{"Programmatic Grounding Check\n(Did model invent unconfirmed phone/review?)"}
    GroundingCheck -->|Passed| SaveDB["Save sections_data to Database\n(business_projects)"]

    EvalResponse -->|429 Rate Limit / 503| Retry{"Attempt <= 2?"}
    Retry -->|Yes| Backoff["Exponential Backoff Sleep (1s, 2s)"] --> CallGemini
    Retry -->|No / Timeout| Fallback["Activate Built-in Deterministic Fallback Engine"]

    CheckAPI -->|No| Fallback
    GroundingCheck -->|Failed Validation| StripUngrounded["Strip Hallucinated Fields"] --> SaveDB

    Fallback --> AssembleRules["Assemble Rule-Based Grounded Layout\n(Using exact confirmed values)"]
    AssembleRules --> SaveDB

    SaveDB --> RedirectEditor([Redirect User to Live Website Editor])
```
