# Chapter 12 — Google Gemini AI Integration

## Learning Objective
Understand how VerityWeb integrates Google Gemini 1.5 Flash. Learn what an API is, how system instructions enforce zero-hallucination copy, how structured JSON responses are parsed, and how exponential backoff handles rate limits.

---

## 1. What is an API?

An **API (Application Programming Interface)** is a digital messenger that allows two different computer programs to talk to each other over the internet.
- **Analogy:** Imagine sitting in a restaurant. You (the Laravel backend) want food from the kitchen (Google's AI supercomputers). You cannot walk into the kitchen yourself. Instead, the waiter (the Gemini API) takes your order (the prompt), brings it to the kitchen, and delivers the cooked meal (the generated website text) back to your table.

---

## 2. Model & Endpoint Configuration

VerityWeb uses **Google Gemini 1.5 Flash** (`gemini-1.5-flash`), configured in `config/services.php`:

```php
'gemini' => [
    'api_key' => env('GEMINI_API_KEY'),
    'model' => env('GEMINI_MODEL', 'gemini-1.5-flash'),
    'timeout' => env('GEMINI_TIMEOUT', 30),
],
```

### Why Gemini 1.5 Flash?
- **Speed:** Sub-2-second generation time for complete website layouts.
- **Multimodal Support:** Capable of reading text, structured JSON, and image attachments.
- **Cost-Efficiency:** Extremely low cost per token, well within free-tier quotas on Google AI Studio.

---

## 3. The Grounding System Prompt

How do we stop Gemini from making up fake phone numbers or fake reviews?
By using a **strict, legally enforceable System Instruction**:

```text
You are VerityWeb's Grounded Website Synthesis Engine.
Your highest imperative is: NEVER INVENT BUSINESS FACTS.
- You must strictly base all statements on the provided confirmed business facts.
- Do NOT fabricate phone numbers, email addresses, street addresses, opening hours, prices, awards, certifications, ratings, or customer reviews.
- If a detail is missing or unknown, leave it omitted. Do not invent placeholders.
- Maintain professional, authentic copy suitable for the business category.
- Output JSON adhering strictly to the requested section format.
```

### The Prompt Payload:
We pass **only confirmed facts**:
```json
Confirmed Business Facts:
{
  "name": "Golden Crust Bakery",
  "category": "Artisan Bakery",
  "city": "Austin, TX",
  "phone": "(512) 555-0199",
  "products": ["Country Sourdough Loaf", "Cinnamon Brioche", "Almond Croissant"]
}
```
Notice what is absent: there are no awards, no customer reviews, and no dinner hours. Because they are not in the facts, the system instruction commands Gemini to **omit those sections completely**.

---

## 4. Structured JSON Output & Response Cleaning

In `GeminiService.php@generateStructuredContent`, we configure Gemini to return raw JSON:

```php
$generationConfig = [
    'temperature' => 0.1, // Low temperature means deterministic, factual responses
    'maxOutputTokens' => 3072,
    'responseMimeType' => 'application/json',
];
```

### Cleaning Stray Markdown Fences:
Sometimes LLMs wrap JSON inside markdown code blocks (` ```json ... ``` `). If you pass that directly to `json_decode()`, PHP will throw a syntax error.
`GeminiService` strips away stray code fences before decoding:

```php
$cleanJson = trim($rawResponse);
if (str_starts_with($cleanJson, '```json')) {
    $cleanJson = substr($cleanJson, 7);
} elseif (str_starts_with($cleanJson, '```')) {
    $cleanJson = substr($cleanJson, 3);
}
if (str_ends_with($cleanJson, '```')) {
    $cleanJson = substr($cleanJson, 0, -3);
}
$cleanJson = trim($cleanJson);

$decoded = json_decode($cleanJson, true);
```

---

## 5. Rate Limits & Exponential Backoff

Public AI APIs occasionally return **HTTP 429 (Too Many Requests)** or **HTTP 503 (Service Unavailable)** when busy.
Rather than crashing the user's screen, `GeminiService.php` implements **exponential backoff**:

```php
$maxRetries = 2;
$attempt = 0;
$delayMs = 1000; // Start with 1 second delay

while ($attempt <= $maxRetries) {
    $attempt++;
    $response = Http::timeout($this->timeout)->post($endpoint, $payload);
    $status = $response->status();

    if ($response->successful()) {
        return $response->json()['candidates'][0]['content']['parts'][0]['text'];
    }

    if (in_array($status, [429, 503]) && $attempt <= $maxRetries) {
        usleep($delayMs * 1000); // Sleep for delayMs milliseconds
        $delayMs *= 2;          // Double delay to 2000ms for next attempt
        continue;
    }
    
    // Log failure and break
    break;
}
```
If attempt 1 fails with 429, the server sleeps for 1 second and retries. If attempt 2 fails, it sleeps for 2 seconds and retries. This resolves 95% of transient rate-limit spikes automatically.

---

## 6. Key Takeaway

VerityWeb treats Gemini not as an uncontrolled oracle, but as a **grounded copywriting engine**: low temperature, strict system instructions, structured JSON schemas, and exponential retry backoff ensure safe, predictable outputs.

---

## 7. Quick Self-Check Questions

1. Why do we set `temperature: 0.1` when calling Gemini?
2. What happens if Gemini wraps its JSON response in ` ```json ... ``` ` code blocks?
3. How does exponential backoff work when Gemini returns an HTTP 429 rate limit error?
4. What does the system instruction tell Gemini to do if a piece of information is missing?
