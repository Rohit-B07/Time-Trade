/// <reference path="../types.d.ts" />

// ============================================================================
// TimeTrade - Supabase Edge Function: analyze-certificate
// Multimodal document analysis & explainable scoring for academic certificates
// using Google Gemini API with robust text extraction & string normalization.
// ============================================================================

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface RequestPayload {
  skillId: string;
  skillTitle: string;
  skillCategory?: string;
  certificateFilePath?: string;
  certificateUrl?: string;
}

// Default verified Gemini model for multimodal document analysis
const DEFAULT_GEMINI_MODEL = "gemini-2.0-flash";

// Verified fallback models supporting multimodal document input and TEXT/JSON output
const VERIFIED_FALLBACK_MODELS = [
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
];

// Generic modifier words that shouldn't inflate domain matches on their own
const GENERIC_MODIFIERS = new Set([
  "system", "systems", "management", "concept", "concepts",
  "introduction", "introductory", "advanced", "foundation", "foundations",
  "fundamental", "fundamentals", "basic", "basics", "principle", "principles",
  "technology", "technologies", "engineering", "application", "applications",
  "study", "studies", "course", "overview"
]);

// Helper for bounded exponential backoff
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Safe diagnostic logger: logs status, model, timing, and error type.
// Strictly excludes API keys, certificate text, and base64 contents.
function logSafeDiagnostic(message: string, meta?: Record<string, unknown>) {
  if (meta) {
    const sanitized: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(meta)) {
      const lower = k.toLowerCase();
      if (
        lower.includes("key") ||
        lower.includes("secret") ||
        lower.includes("auth") ||
        lower.includes("base64") ||
        lower.includes("data") ||
        lower.includes("binary") ||
        lower.includes("token")
      ) {
        sanitized[k] = "[REDACTED]";
      } else {
        sanitized[k] = v;
      }
    }
    console.log(`[analyze-certificate] ${message}`, JSON.stringify(sanitized));
  } else {
    console.log(`[analyze-certificate] ${message}`);
  }
}

// Validate that a model name is strictly a text/multimodal model and NOT an audio/TTS model
function isSafeModelName(name?: string): boolean {
  if (!name || typeof name !== "string") return false;
  const lower = name.toLowerCase().trim();
  if (lower.length === 0) return false;

  // Never allow text-to-speech, audio-only, speech, embedding, or media-generation models
  if (
    lower.includes("tts") ||
    lower.includes("audio") ||
    lower.includes("speech") ||
    lower.includes("embed") ||
    lower.includes("imagen") ||
    lower.includes("veo") ||
    lower.includes("whisper")
  ) {
    return false;
  }

  // Do not allow assumed 1.5-flash
  if (lower.includes("1.5-flash")) {
    return false;
  }

  return true;
}

// Filter models returned by Google Gemini models.list endpoint for document analysis suitability
function isSuitableTextMultimodalModel(m: any): boolean {
  if (!m || typeof m !== "object") return false;
  const rawName = String(m.name || "");
  const baseName = rawName.replace(/^models\//, "");

  if (!isSafeModelName(baseName)) {
    return false;
  }

  // Must support generateContent
  const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
  if (!methods.includes("generateContent")) {
    return false;
  }

  // If response modalities are explicitly declared, TEXT must be supported and cannot be strictly AUDIO
  const respModalities = Array.isArray(m.supportedResponseModalities)
    ? m.supportedResponseModalities.map((r: any) => String(r).toUpperCase())
    : [];
  if (respModalities.length > 0 && !respModalities.includes("TEXT")) {
    return false;
  }

  return true;
}

// Discover available models dynamically from the Google Gemini API for this project
async function getAvailableGeminiModels(apiKey: string, serverConfiguredModel?: string): Promise<string[]> {
  const resultList: string[] = [];

  // 1. If server-side configured model exists and is safe, make it primary
  if (serverConfiguredModel && isSafeModelName(serverConfiguredModel)) {
    resultList.push(serverConfiguredModel);
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "GET",
      headers: { "x-goog-api-key": apiKey },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      logSafeDiagnostic("Model discovery endpoint returned non-200", { status: res.status });
      for (const m of VERIFIED_FALLBACK_MODELS) {
        if (!resultList.includes(m)) resultList.push(m);
      }
      return resultList.length > 0 ? resultList : [DEFAULT_GEMINI_MODEL];
    }

    const data = await res.json();
    if (!data.models || !Array.isArray(data.models)) {
      for (const m of VERIFIED_FALLBACK_MODELS) {
        if (!resultList.includes(m)) resultList.push(m);
      }
      return resultList.length > 0 ? resultList : [DEFAULT_GEMINI_MODEL];
    }

    // Filter strictly for models that support text/JSON output and generateContent
    const suitable = data.models
      .filter(isSuitableTextMultimodalModel)
      .map((m: any) => m.name.replace(/^models\//, ""));

    // Prioritize standard models
    if (suitable.includes("gemini-2.0-flash") && !resultList.includes("gemini-2.0-flash")) {
      resultList.push("gemini-2.0-flash");
    }
    if (suitable.includes("gemini-2.0-flash-lite") && !resultList.includes("gemini-2.0-flash-lite")) {
      resultList.push("gemini-2.0-flash-lite");
    }

    for (const name of suitable) {
      if (!resultList.includes(name)) {
        resultList.push(name);
      }
    }

    return resultList.length > 0 ? resultList : VERIFIED_FALLBACK_MODELS;
  } catch (err) {
    logSafeDiagnostic("Model discovery failed, using verified fallback list", {
      errorType: (err as Error)?.name || "Error",
    });
    for (const m of VERIFIED_FALLBACK_MODELS) {
      if (!resultList.includes(m)) resultList.push(m);
    }
    return resultList.length > 0 ? resultList : [DEFAULT_GEMINI_MODEL];
  }
}

// Normalize academic topic text for robust, explainable title comparison
function normalizeTopic(text: string): string {
  if (!text || typeof text !== "string") return "";

  let s = text.toLowerCase();

  // 1. Replace harmless punctuation and delimiters with single space
  s = s.replace(/[-_/:,.'"`()&]+/g, " ");

  // 2. Canonicalize common domain abbreviations and compound terms
  // "data base" <-> "database", "front end" <-> "frontend", etc.
  s = s.replace(/\bdata\s+base(s)?\b/g, "database$1");
  s = s.replace(/\bfront\s+end\b/g, "frontend");
  s = s.replace(/\bback\s+end\b/g, "backend");
  s = s.replace(/\bfull\s+stack\b/g, "fullstack");
  s = s.replace(/\bmachine\s+learning\b/g, "machinelearning");
  s = s.replace(/\bdeep\s+learning\b/g, "deeplearning");
  s = s.replace(/\bobject\s+oriented\b/g, "objectoriented");
  s = s.replace(/\bweb\s+development\b/g, "webdevelopment");
  s = s.replace(/\bui\s*\/\s*ux\b/g, "ui ux");
  s = s.replace(/\buser\s+interface\b/g, "ui");
  s = s.replace(/\buser\s+experience\b/g, "ux");
  s = s.replace(/\bdbms\b/g, "database management system");

  // 3. Remove common academic filler prefixes
  s = s.replace(/\b(course on|introduction to|fundamentals of|basics of|principles of)\b/g, " ");

  // 4. Normalize common plurals to singular forms
  const words = s.split(/\s+/).filter(Boolean).map((w) => {
    if (w.endsWith("systems") && w.length > 7) return w.slice(0, -1);
    if (w.endsWith("structures") && w.length > 10) return w.slice(0, -1);
    if (w.endsWith("algorithms") && w.length > 10) return w.slice(0, -1);
    if (w.endsWith("concepts") && w.length > 8) return w.slice(0, -1);
    return w;
  });

  return words.join(" ").trim();
}

// Calculate deterministic, explainable relevance benchmark
function calculateDeterministicRelevance(selectedSkill: string, detectedCourseTitle: string): {
  score: number;
  verdict: "ai_matched" | "needs_review" | "not_matched";
  reason: string;
} {
  const normSkill = normalizeTopic(selectedSkill);
  const normCourse = normalizeTopic(detectedCourseTitle);

  if (!normSkill || !normCourse) {
    return {
      score: 50,
      verdict: "needs_review",
      reason: "Course title could not be clearly extracted from certificate; manual moderator review required.",
    };
  }

  // Exact normalized match (e.g. "Database Management System" vs "DATA BASE MANAGEMENT SYSTEM")
  if (normSkill === normCourse) {
    return {
      score: 98,
      verdict: "ai_matched",
      reason: `Direct course-title match: The certificate explicitly certifies "${detectedCourseTitle}", which directly matches the teaching skill "${selectedSkill}".`,
    };
  }

  // Substring containment (e.g. "Advanced Database Management System" or "Database Systems")
  if (normCourse.includes(normSkill) || normSkill.includes(normCourse)) {
    return {
      score: 94,
      verdict: "ai_matched",
      reason: `Strong course-title alignment: The certificate course "${detectedCourseTitle}" directly encompasses the offered skill "${selectedSkill}".`,
    };
  }

  const skillTokens = normSkill.split(" ").filter(Boolean);
  const courseTokens = new Set(normCourse.split(" ").filter(Boolean));

  // Distinguish core domain keywords from generic modifiers
  const coreSkillTokens = skillTokens.filter((t) => !GENERIC_MODIFIERS.has(t));
  const coreMatched = coreSkillTokens.filter((t) => courseTokens.has(t));
  const totalMatched = skillTokens.filter((t) => courseTokens.has(t));

  const coreRatio = coreSkillTokens.length > 0 ? coreMatched.length / coreSkillTokens.length : 1;
  const totalRatio = totalMatched.length / skillTokens.length;

  if (coreRatio >= 1 && totalRatio >= 0.75) {
    return {
      score: 90,
      verdict: "ai_matched",
      reason: `Direct curriculum alignment: Core subject "${coreSkillTokens.join(" ")}" and domain context match certificate course "${detectedCourseTitle}".`,
    };
  } else if (coreRatio >= 0.75) {
    return {
      score: 82,
      verdict: "ai_matched",
      reason: `High topic overlap: Core subject concepts of "${selectedSkill}" are certified by "${detectedCourseTitle}".`,
    };
  } else if (coreRatio >= 0.5) {
    return {
      score: 65,
      verdict: "needs_review",
      reason: `Partial topic overlap: Certificate course "${detectedCourseTitle}" covers related aspects of "${selectedSkill}", requiring moderator review.`,
    };
  } else if (coreRatio === 0 && totalRatio > 0) {
    return {
      score: 25,
      verdict: "not_matched",
      reason: `Superficial keyword overlap: Certificate "${detectedCourseTitle}" shares only generic terms ('${totalMatched.join(", ")}') with "${selectedSkill}", but lacks the primary subject ('${coreSkillTokens.join(", ")}').`,
    };
  } else {
    return {
      score: 5,
      verdict: "not_matched",
      reason: `Unrelated subject: Certificate course "${detectedCourseTitle}" has no topical relation to "${selectedSkill}".`,
    };
  }
}

// Fast, low-memory chunked base64 encoder to prevent Edge Function CPU limit exhaustion
function uint8ToBase64(uint8: Uint8Array): string {
  const CHUNK_SIZE = 0x8000; // 32KB chunks
  const chunks: string[] = [];
  for (let i = 0; i < uint8.length; i += CHUNK_SIZE) {
    const chunk = uint8.subarray(i, i + CHUNK_SIZE);
    chunks.push(String.fromCharCode.apply(null, Array.from(chunk)));
  }
  return btoa(chunks.join(""));
}

// Helper to decompress a deflate stream in Deno using standard DecompressionStream
async function decompressDeflateStream(compressed: Uint8Array): Promise<string | null> {
  try {
    // Standards-compliant copy of byte data into an ArrayBuffer-backed Uint8Array
    // Resolves: Argument of type 'Uint8Array<ArrayBufferLike>' is not assignable to parameter of type 'BufferSource | undefined'
    const arrayBuffer = new ArrayBuffer(compressed.byteLength);
    const safeBytes = new Uint8Array(arrayBuffer);
    safeBytes.set(compressed);

    const ds = new DecompressionStream("deflate");
    const writer = ds.writable.getWriter();
    await writer.write(safeBytes);
    await writer.close();
    const res = new Response(ds.readable);
    const buf = await res.arrayBuffer();
    return new TextDecoder("latin1").decode(buf);
  } catch {
    return null;
  }
}

// Helper to extract text streams and literals from PDF binary bytes (enrichment)
async function extractTextFromPdf(uint8: Uint8Array): Promise<string> {
  try {
    const raw = new TextDecoder("latin1").decode(uint8);
    const textChunks: string[] = [];

    // 1. Extract and decompress Flate streams
    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let streamMatch;
    let decompressedCount = 0;
    while ((streamMatch = streamRegex.exec(raw)) !== null && decompressedCount < 25) {
      const streamStr = streamMatch[1];
      const streamBuffer = new ArrayBuffer(streamStr.length);
      const streamBytes = new Uint8Array(streamBuffer);
      for (let i = 0; i < streamStr.length; i++) {
        streamBytes[i] = streamStr.charCodeAt(i) & 0xff;
      }

      const decompressed = await decompressDeflateStream(streamBytes);
      const textToScan = decompressed || streamStr;

      // Match Tj operators: (Text) Tj
      const tjRegex = /\(([^()]{2,})\)\s*(?:Tj|'|")/g;
      let tjMatch;
      while ((tjMatch = tjRegex.exec(textToScan)) !== null) {
        if (tjMatch[1] && tjMatch[1].trim().length > 1) {
          textChunks.push(tjMatch[1].replace(/\\([()\\])/g, "$1").trim());
        }
      }

      // Match array text operators: [(Chunk1) -10 (Chunk2)] TJ
      const arrayTjRegex = /\[([^\]]+)\]\s*TJ/g;
      let atjMatch;
      while ((atjMatch = arrayTjRegex.exec(textToScan)) !== null) {
        const inner = atjMatch[1];
        const partRegex = /\(([^()]+)\)/g;
        let partMatch;
        let combined = "";
        while ((partMatch = partRegex.exec(inner)) !== null) {
          combined += partMatch[1].replace(/\\([()\\])/g, "$1");
        }
        if (combined.trim().length > 1) {
          textChunks.push(combined.trim());
        }
      }

      if (decompressed) decompressedCount++;
    }

    // 2. Also scan literal strings from the entire PDF body
    const literalTjRegex = /\(([^()]{3,})\)\s*(?:Tj|'|")/g;
    let litMatch;
    while ((litMatch = literalTjRegex.exec(raw)) !== null) {
      const clean = litMatch[1].replace(/\\([()\\])/g, "$1").trim();
      if (clean.length > 2 && !textChunks.includes(clean)) {
        textChunks.push(clean);
      }
    }

    return textChunks.join(" ").slice(0, 4000);
  } catch {
    return "";
  }
}

interface GeminiCallResult {
  ok: boolean;
  status: number;
  data?: any;
  error?: string;
  errorType?: "TEMPORARY_UPSTREAM_ERROR" | "RATE_LIMITED" | "AUTHENTICATION_FAILED" | "INVALID_PAYLOAD" | "MODEL_UNAVAILABLE" | "UNSUPPORTED_MODALITY" | "UNKNOWN";
  details?: string;
  model: string;
}

// Bounded retry execution for a specific model with exponential backoff for transient failures
async function callGeminiWithRetry(
  modelName: string,
  apiKey: string,
  payload: any
): Promise<GeminiCallResult> {
  const maxAttempts = 3;
  const timeoutMs = 30000; // 30s per attempt
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const startTime = Date.now();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      logSafeDiagnostic("Invoking Gemini API", {
        model: modelName,
        attempt,
        maxAttempts,
      });

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const elapsedMs = Date.now() - startTime;
      const status = response.status;

      logSafeDiagnostic("Gemini API response received", {
        model: modelName,
        attempt,
        status,
        elapsedMs,
      });

      // 1. Success
      if (response.ok) {
        const data = await response.json();
        return {
          ok: true,
          status,
          data,
          model: modelName,
        };
      }

      // Read response body safely for diagnostic classification
      const errText = await response.text();
      let parsedMessage = "";
      try {
        const errObj = JSON.parse(errText);
        parsedMessage = errObj.error?.message || "";
      } catch {
        parsedMessage = errText.slice(0, 300);
      }

      // Check specifically for unsupported response modalities (e.g. TTS model error)
      if (
        parsedMessage.includes("response modalities") ||
        parsedMessage.includes("AUDIO") ||
        parsedMessage.includes("modalities (TEXT) is not supported")
      ) {
        return {
          ok: false,
          status,
          model: modelName,
          errorType: "UNSUPPORTED_MODALITY",
          error: `Model '${modelName}' does not support TEXT response modality: ${parsedMessage}`,
          details: parsedMessage,
        };
      }

      // 2. Authentication failure (401 / 403) -> Do not retry
      if (status === 401 || status === 403) {
        return {
          ok: false,
          status,
          model: modelName,
          errorType: "AUTHENTICATION_FAILED",
          error: `Gemini API authentication failed (HTTP ${status}): ${parsedMessage || "Verify GEMINI_API_KEY in Supabase secrets."}`,
          details: parsedMessage,
        };
      }

      // 3. Model unavailable (404) -> Do not retry same model, return for fallback
      if (status === 404) {
        return {
          ok: false,
          status,
          model: modelName,
          errorType: "MODEL_UNAVAILABLE",
          error: `Gemini model '${modelName}' is not available or does not support generateContent: ${parsedMessage}`,
          details: parsedMessage,
        };
      }

      // 4. Rate limit / Quota exceeded (429) -> Bounded backoff
      if (status === 429) {
        logSafeDiagnostic("Rate limit reached", { model: modelName, status, attempt });
        if (attempt < maxAttempts) {
          const delay = 1500 * Math.pow(2, attempt - 1) + Math.random() * 400;
          await sleep(delay);
          continue;
        }
        return {
          ok: false,
          status,
          model: modelName,
          errorType: "RATE_LIMITED",
          error: `Gemini API quota or rate limit exceeded: ${parsedMessage || "Quota reached for this API key."}`,
          details: parsedMessage,
        };
      }

      // 5. Bad request / Invalid payload (400) -> Do not retry
      if (status === 400) {
        return {
          ok: false,
          status,
          model: modelName,
          errorType: "INVALID_PAYLOAD",
          error: `Gemini API bad request (HTTP 400): ${parsedMessage || "Invalid request payload structure or MIME type."}`,
          details: parsedMessage,
        };
      }

      // 6. Transient upstream errors (500, 502, 503, 504) -> Retry with exponential backoff
      const isTransient = status >= 500 && status < 600;
      if (isTransient && attempt < maxAttempts) {
        const backoffDelay = 1000 * Math.pow(2, attempt - 1) + Math.random() * 400;
        logSafeDiagnostic(`Transient upstream error (${status}), retrying with exponential backoff`, {
          model: modelName,
          attempt,
          nextAttemptInMs: Math.round(backoffDelay),
        });
        await sleep(backoffDelay);
        continue;
      }

      return {
        ok: false,
        status,
        model: modelName,
        errorType: "TEMPORARY_UPSTREAM_ERROR",
        error: `Gemini API temporary upstream error (model: ${modelName}, HTTP ${status}): ${parsedMessage || "Google service temporarily unavailable."}`,
        details: parsedMessage,
      };
    } catch (networkErr) {
      clearTimeout(timeoutId);
      const elapsedMs = Date.now() - startTime;
      const isTimeout = (networkErr as Error)?.name === "AbortError" || (networkErr as Error)?.name === "TimeoutError";
      const errName = isTimeout ? "TimeoutError" : (networkErr as Error)?.name || "NetworkError";
      const errMsg = (networkErr as Error)?.message || "Connection failed";

      logSafeDiagnostic("Fetch error during Gemini invocation", {
        model: modelName,
        attempt,
        elapsedMs,
        errorType: errName,
      });

      if (attempt < maxAttempts) {
        const backoffDelay = 1000 * Math.pow(2, attempt - 1) + Math.random() * 400;
        logSafeDiagnostic(`Retrying after transient network failure (${errName})`, {
          model: modelName,
          attempt,
          nextAttemptInMs: Math.round(backoffDelay),
        });
        await sleep(backoffDelay);
        continue;
      }

      return {
        ok: false,
        status: 502,
        model: modelName,
        errorType: "TEMPORARY_UPSTREAM_ERROR",
        error: isTimeout
          ? `Gemini API request timed out after ${timeoutMs / 1000}s on model ${modelName}.`
          : `Gemini API network connection failure (model: ${modelName}): ${errMsg}`,
        details: errMsg,
      };
    }
  }

  return {
    ok: false,
    status: 502,
    model: modelName,
    errorType: "TEMPORARY_UPSTREAM_ERROR",
    error: `Gemini API failed after ${maxAttempts} retry attempts.`,
  };
}

serve(async (req: Request) => {
  // 1. Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // 2. Validate Authorization Header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing Authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || supabaseAnonKey;

    // Supabase client with caller's auth context
    const supabaseCaller = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: userError,
    } = await supabaseCaller.auth.getUser(token);

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: Invalid or expired token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Parse and validate body
    const body: RequestPayload = await req.json();
    const { skillId, skillTitle, skillCategory = "General", certificateFilePath, certificateUrl } = body;

    if (!skillId || !skillTitle) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: skillId and skillTitle" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Evidence ownership check: certificate file must belong to this authenticated user
    if (certificateFilePath && !certificateFilePath.startsWith(`${user.id}/`)) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: Evidence file path does not belong to the authenticated user" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 4. CHECK FOR GEMINI API KEY & MODEL CONFIGURATION (Server-Side Secrets)
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    const configuredModel = Deno.env.get("GEMINI_MODEL")?.trim();

    if (!geminiApiKey || geminiApiKey.trim() === "" || geminiApiKey === "placeholder") {
      return new Response(
        JSON.stringify({
          configured: false,
          status: "unconfigured",
          error: "GEMINI_API_KEY_NOT_CONFIGURED",
          message:
            "Gemini API key is not configured in Supabase Edge Function secrets. Configure GEMINI_API_KEY in Supabase Edge Function secrets to enable automated AI certificate relevance analysis.",
          skillId,
          timestamp: new Date().toISOString(),
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // 5. DOWNLOAD CERTIFICATE & PREPARE MULTIMODAL INLINEDATA
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    let base64Data = "";
    let mimeType = "application/pdf";
    let isPdf = false;
    let extractedText = "";

    if (certificateFilePath) {
      const lower = certificateFilePath.toLowerCase();
      isPdf = lower.endsWith(".pdf");

      if (lower.endsWith(".png")) {
        mimeType = "image/png";
      } else if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
        mimeType = "image/jpeg";
      } else if (lower.endsWith(".webp")) {
        mimeType = "image/webp";
      } else {
        mimeType = "application/pdf";
      }

      try {
        const { data: fileBlob, error: downloadError } = await supabaseAdmin.storage
          .from("certificates")
          .download(certificateFilePath);

        if (!downloadError && fileBlob) {
          // Only override mimeType if fileBlob.type is a recognized specific image/pdf type,
          // NOT generic application/octet-stream
          if (
            fileBlob.type &&
            fileBlob.type !== "application/octet-stream" &&
            fileBlob.type !== "binary/octet-stream"
          ) {
            mimeType = fileBlob.type;
          }
          const arrayBuffer = await fileBlob.arrayBuffer();
          const uint8 = new Uint8Array(arrayBuffer);
          base64Data = uint8ToBase64(uint8);

          if (isPdf) {
            extractedText = await extractTextFromPdf(uint8);
          }
        } else {
          console.warn("Storage download failed:", downloadError);
        }
      } catch (dlErr) {
        console.warn("Could not download certificate from storage:", dlErr);
      }
    }

    const promptText = `Analyze the attached certificate document against the target tutoring skill for TOPICAL/CURRICULUM RELEVANCE:

Target Tutoring Skill: "${skillTitle}" (Category: "${skillCategory}")
Certificate Source: "${certificateFilePath || certificateUrl || "Uploaded certificate document"}"
${extractedText ? `\nExtracted Document Text Streams:\n"""${extractedText}"""\n` : ""}

CRITICAL INSTRUCTIONS:
1. RELEVANCE IS STRICTLY NOT AUTHENTICITY:
   Assess topic/curriculum relevance between what the certificate certifies and what the student offers to tutor. Do NOT lower the score because the certificate cannot be cryptographically verified or legally accredited.

2. DO NOT CONFUSE COURSE MARKS / GRADES WITH RELEVANCE:
   NPTEL, Swayam, Coursera, and university certificates frequently print examination scores, assignment marks, or grades (e.g., "Assignment Score: 20/25", "20%", "Proctored Exam: 40/75", "Consolidated Score: 72%", "Elite").
   DO NOT use or confuse these marks, exam percentages, or numbers printed on the certificate as the relevance score! Relevance score measures whether the SUBJECT of the course matches the teaching skill.

3. NORMALIZE COURSE TITLES & COMPOUND TERMS:
   Normalize case, whitespace, harmless punctuation, and compound word variations:
   - "DATA BASE MANAGEMENT SYSTEM" and "Database Management System" are an EXACT textual and conceptual match.
   - "Database Management Systems" (plural) and "Database Management System" (singular) are an EXACT match.
   - "Front End" and "Frontend" are an EXACT match.
   - "Programming in Python" and "Python Programming" are an EXACT match.

4. EXPLAINABLE SCORING RUBRIC:
   - 95-100%: Direct course title match (exact or normalized match on course name, e.g. "DATA BASE MANAGEMENT SYSTEM" vs "Database Management System"). Set match_verdict to "ai_matched".
   - 85-94%: Strong specialization or direct course subset (e.g. "Advanced Database Systems" for "Database Management System"). Set match_verdict to "ai_matched".
   - 60-84%: Related domain or partial syllabus overlap (e.g. "SQL and Relational Databases" for "Database Management System"). Set match_verdict to "needs_review".
   - 20-45%: Superficial keyword overlap only (e.g. "Hospital Management System" for "Database Management System" - shares generic "Management System" words but lacks database curriculum). Set match_verdict to "not_matched".
   - 0-19%: Completely unrelated subject (e.g. "Photography Basics" for "Database Management System"). Set match_verdict to "not_matched".

5. EXTRACT CONCRETE EVIDENCE:
   Extract the exact course title, student name, issuing institution (e.g. NPTEL / IIT / Swayam), issue date, credential ID, and a verbatim sentence/snippet proving course completion.

Return a valid JSON object matching EXACTLY this structure:
{
  "match_verdict": "ai_matched" | "needs_review" | "not_matched",
  "relevance_score": <integer 0-100>,
  "confidence_score": <integer 0-100, identical to relevance_score>,
  "selected_skill": "${skillTitle}",
  "detected_course_title": "<exact course title printed on certificate>",
  "certificate_metadata": {
    "title": "<exact course title printed on certificate>",
    "recipient": "<extracted student name or 'Student'>",
    "issuer": "<extracted issuer or 'Academic Platform'>",
    "issue_date": "<extracted date or 'Unknown'>",
    "certificate_id": "<extracted id or 'None'>",
    "topics": ["<topic 1>", "<topic 2>"],
    "evidence_text": "<verbatim excerpt proving completion of this course>"
  },
  "evidence": {
    "course_title_found": "<exact course title printed on certificate>",
    "matching_topics": ["<topic 1>", "<topic 2>"],
    "raw_evidence_snippet": "<verbatim excerpt from certificate, e.g. 'This is to certify that ... has completed the course DATA BASE MANAGEMENT SYSTEM'>"
  },
  "relevance_reason": "<factual explanation justifying the score>",
  "explanation": "<detailed explanation explaining why this score was assigned according to the rubric>",
  "limitations": "Relevance analysis evaluates topical alignment based on document text. It does not authenticate cryptographic validity or institutional accreditation."
}`;

    // Build Gemini contents array (multimodal inlineData + prompt text)
    const parts: any[] = [];

    if (base64Data && base64Data.trim() !== "") {
      parts.push({
        inlineData: {
          mimeType: mimeType,
          data: base64Data,
        },
      });
    }

    parts.push({
      text: promptText,
    });

    const geminiPayload = {
      systemInstruction: {
        parts: [
          {
            text: "You are a strict, objective academic and technical certificate relevance analyzer for TimeTrade peer tutoring. Assess topic relevance between the certificate and the teaching skill. Normalize case, whitespace, and compound terms (e.g., 'DATA BASE' is identical to 'Database'). Return strictly valid JSON.",
          },
        ],
      },
      contents: [
        {
          parts: parts,
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
      },
    };

    // 6. MODEL SELECTION & BOUNDED RETRY EXECUTION
    const availableModels = await getAvailableGeminiModels(geminiApiKey, configuredModel);
    logSafeDiagnostic("Available candidate models", {
      configuredModel: configuredModel || "none (using default)",
      models: availableModels,
    });

    let finalResult: GeminiCallResult | null = null;
    let activeModel = availableModels[0] || DEFAULT_GEMINI_MODEL;

    for (const modelName of availableModels) {
      // Extra safety check: never send text requests to TTS/audio models
      if (!isSafeModelName(modelName)) {
        logSafeDiagnostic(`Skipping unsuitable model ${modelName}`);
        continue;
      }

      activeModel = modelName;
      const callResult = await callGeminiWithRetry(modelName, geminiApiKey, geminiPayload);
      finalResult = callResult;

      if (callResult.ok) {
        break;
      }

      // If model not found (404) or unsupported response modality (e.g. audio-only), continue to next verified candidate model
      if (
        callResult.errorType === "MODEL_UNAVAILABLE" ||
        callResult.errorType === "UNSUPPORTED_MODALITY"
      ) {
        logSafeDiagnostic(`Model ${modelName} unsuitable (${callResult.errorType}), attempting fallback model...`);
        continue;
      }

      // If authentication failed or bad request payload, do not continue trying models
      if (
        callResult.errorType === "AUTHENTICATION_FAILED" ||
        callResult.errorType === "INVALID_PAYLOAD"
      ) {
        break;
      }
    }

    if (!finalResult || !finalResult.ok) {
      const httpStatus = finalResult?.status && finalResult.status >= 400 && finalResult.status < 600
        ? finalResult.status
        : 502;

      const errorMessage = finalResult?.error || `Gemini API unavailable (model: ${activeModel}, HTTP ${httpStatus})`;

      return new Response(
        JSON.stringify({
          configured: true,
          status: "failed",
          model: activeModel,
          error_type: finalResult?.errorType || "TEMPORARY_UPSTREAM_ERROR",
          error: errorMessage,
          details: finalResult?.details || "Failed to receive a valid response from the Gemini API after retries.",
        }),
        {
          status: httpStatus,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const geminiData = finalResult.data;
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return new Response(
        JSON.stringify({
          configured: true,
          status: "failed",
          model: activeModel,
          error: "Gemini returned an empty response or document content was filtered by safety settings",
        }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let cleanJson = rawText.trim();
    if (cleanJson.startsWith("```json")) {
      cleanJson = cleanJson.replace(/^```json\s*/, "").replace(/\s*```$/, "");
    } else if (cleanJson.startsWith("```")) {
      cleanJson = cleanJson.replace(/^```\s*/, "").replace(/\s*```$/, "");
    }

    let parsedAnalysis: any;
    try {
      parsedAnalysis = JSON.parse(cleanJson);
    } catch (parseErr) {
      logSafeDiagnostic("Failed to parse Gemini JSON output", { error: (parseErr as Error).message });
      return new Response(
        JSON.stringify({
          configured: true,
          status: "failed",
          model: activeModel,
          error: "Failed to parse structured JSON from Gemini response",
          details: cleanJson.slice(0, 500),
        }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Extract detected title
    const detectedCourseTitle =
      parsedAnalysis.detected_course_title ||
      parsedAnalysis.certificate_metadata?.title ||
      "";

    // Run deterministic relevance benchmark on normalized strings
    const deterministic = calculateDeterministicRelevance(skillTitle, detectedCourseTitle);

    let finalScore = typeof parsedAnalysis.relevance_score === "number"
      ? parsedAnalysis.relevance_score
      : typeof parsedAnalysis.confidence_score === "number"
      ? parsedAnalysis.confidence_score
      : deterministic.score;

    let finalVerdict = parsedAnalysis.match_verdict || deterministic.verdict;
    let finalReason = parsedAnalysis.relevance_reason || deterministic.reason;
    let finalExplanation = parsedAnalysis.explanation || deterministic.reason;

    // Safety validation:
    // Detect anomalous low scores on direct course title matches
    // (e.g. if LLM mistakenly extracted student's assignment score "20/25" as relevance, or missed casing)
    const normSkill = normalizeTopic(skillTitle);
    const normCourse = normalizeTopic(detectedCourseTitle);
    const isDirectMatch = normSkill === normCourse || normCourse.includes(normSkill) || normSkill.includes(normCourse);

    if (isDirectMatch && finalScore < 70) {
      logSafeDiagnostic("Recalibrating anomalous score for direct title match", {
        rawScore: finalScore,
        calibratedScore: deterministic.score,
        skill: normSkill,
      });
      finalScore = deterministic.score;
      finalVerdict = deterministic.verdict;
      finalReason = deterministic.reason;
      finalExplanation = `Direct course title match: The certificate explicitly certifies "${detectedCourseTitle}", which directly matches the teaching skill "${skillTitle}" (normalized: "${normSkill}"). Score verified against curriculum alignment rubric.`;
    }

    // Clamp score to 0-100
    finalScore = Math.max(0, Math.min(100, Math.round(finalScore)));

    const resultPayload = {
      configured: true,
      status: "completed",
      model: activeModel,
      match_verdict: finalVerdict,
      relevance_score: finalScore,
      confidence_score: finalScore,
      selected_skill: skillTitle,
      detected_course_title: detectedCourseTitle || "Unknown Course Title",
      certificate_metadata: {
        title: detectedCourseTitle || "Unknown",
        recipient: parsedAnalysis.certificate_metadata?.recipient || "Student",
        issuer: parsedAnalysis.certificate_metadata?.issuer || "Academic Platform",
        issue_date: parsedAnalysis.certificate_metadata?.issue_date || "Unknown",
        certificate_id: parsedAnalysis.certificate_metadata?.certificate_id || "None",
        topics: parsedAnalysis.certificate_metadata?.topics || [],
        evidence_text: parsedAnalysis.certificate_metadata?.evidence_text || parsedAnalysis.evidence?.raw_evidence_snippet || "",
      },
      evidence: {
        course_title_found: detectedCourseTitle || "Unknown",
        matching_topics: parsedAnalysis.evidence?.matching_topics || parsedAnalysis.certificate_metadata?.topics || [],
        raw_evidence_snippet: parsedAnalysis.evidence?.raw_evidence_snippet || parsedAnalysis.certificate_metadata?.evidence_text || "",
      },
      relevance_reason: finalReason,
      explanation: finalExplanation,
      limitations: "Relevance analysis evaluates topical alignment based on document text. It does not authenticate cryptographic validity or institutional accreditation.",
      analyzed_at: new Date().toISOString(),
      file_path: certificateFilePath || null,
    };

    // 7. PERSIST ANALYSIS INTO DATABASE (Using service role client to ensure reliable write)
    await supabaseAdmin
      .from("teacher_skills")
      .upsert(
        {
          teacher_id: user.id,
          skill_id: skillId,
          ai_analysis: resultPayload,
          ai_analysis_status: resultPayload.match_verdict,
          ai_analyzed_at: resultPayload.analyzed_at,
        },
        { onConflict: "teacher_id,skill_id" }
      );

    return new Response(JSON.stringify(resultPayload), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    logSafeDiagnostic("Unhandled server error", { error: (error as Error)?.message });
    return new Response(
      JSON.stringify({ error: (error as Error).message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
