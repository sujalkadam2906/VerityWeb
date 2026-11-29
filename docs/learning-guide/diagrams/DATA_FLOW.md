# Data Flow & Transformation Diagram

This diagram shows how raw business data transforms through the system, from unstructured inputs to atomic facts and structured JSON website layouts.

```mermaid
flowchart LR
    subgraph Inputs ["1. Unstructured Evidence"]
        URL["Business URL (HTML)"]
        PDF["Digital PDF (Document)"]
        Form["Profile (Name, City, Category)"]
    end

    subgraph Processing ["2. Extraction & Safety"]
        SSRF["Anti-SSRF Filter & HTML Cleaner"]
        Parser["PDF Stream Text Extractor"]
    end

    subgraph AtomicFacts ["3. Discrete Business Facts"]
        Fact1["Fact: Name (Confidence 1.0)"]
        Fact2["Fact: Phone (Confidence 0.95)"]
        Fact3["Fact: Hours (Status: Conflicting)"]
        Fact4["Fact: Products (Confidence 0.90)"]
    end

    subgraph HumanGate ["4. Owner Verification Gate"]
        Confirm["Owner Confirms Truth & Resolves Conflicts"]
    end

    subgraph OutputSchema ["5. Structured Website JSON"]
        Hero["Hero Section (Headline, Subheadline, CTA)"]
        Story["Story Section (About Text)"]
        Services["Services Array (Titles & Descriptions)"]
        Hours["Hours Block"]
        Contact["Contact Block (Phone & Address)"]
    end

    URL --> SSRF
    PDF --> Parser
    Form --> Fact1

    SSRF --> Fact2
    SSRF --> Fact3
    Parser --> Fact3
    Parser --> Fact4

    Fact1 & Fact2 & Fact3 & Fact4 --> Confirm
    Confirm --> Hero & Story & Services & Hours & Contact
```
