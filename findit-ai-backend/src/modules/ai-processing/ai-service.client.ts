import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service';

export interface ExtractInput {
  text: string;
  language?: 'en' | 'hi' | 'auto';
  referenceTimestamp?: string;
  timezone?: string;
}

export interface ExtractedFields {
  intent:
    | 'lost_item_search'
    | 'found_item_search'
    | 'report_lost'
    | 'report_found'
    | 'unknown';
  category: string | null;
  item_type: string | null;
  brand: string | null;
  model: string | null;
  color: string | null;
  distinctive_features: string[];
  location: string | null;
  date_iso: string | null;
  time_period: 'morning' | 'afternoon' | 'evening' | 'night' | null;
  language: 'en' | 'hi';
}

export interface ExtractResponse {
  original_query: string;
  extracted: ExtractedFields;
  model_name: string;
  model_version: string;
  latency_ms: number;
  degraded: boolean;
  degraded_reason: string | null;
}

export interface TextEmbedInput {
  texts: string[];
  normalize?: boolean;
}

export interface TextEmbedResponse {
  embeddings: number[][];
  dimension: number;
  model_name: string;
  model_version: string;
  latency_ms: number;
}

export interface RerankInput {
  query: string;
  candidates: { id: string; text: string; metadata?: Record<string, unknown> }[];
  top_k?: number;
}

export interface RerankResponse {
  results: { id: string; score: number; rank: number }[];
  model_name: string;
  model_version: string;
  latency_ms: number;
}

/**
 * Thin HTTP client for the Python AI service.
 *
 * - Attaches the internal token.
 * - Applies a timeout.
 * - Throws ServiceUnavailableException on network / 5xx to let callers
 *   decide whether to degrade (fallback path) or fail the request.
 */
@Injectable()
export class AIServiceClient {
  private readonly logger = new Logger(AIServiceClient.name);

  constructor(private readonly cfg: AppConfigService) {}

  private get baseUrl(): string {
    return this.cfg.ai.url.replace(/\/+$/, '');
  }

  async extract(input: ExtractInput): Promise<ExtractResponse> {
    return this.post<ExtractResponse>('/ai/extract', {
      text: input.text,
      language: input.language ?? 'auto',
      reference_timestamp: input.referenceTimestamp,
      timezone: input.timezone,
    });
  }

  async embedText(input: TextEmbedInput): Promise<TextEmbedResponse> {
    return this.post<TextEmbedResponse>('/ai/embed/text', {
      texts: input.texts,
      normalize: input.normalize,
    });
  }

  async rerank(input: RerankInput): Promise<RerankResponse> {
    return this.post<RerankResponse>('/ai/rerank', input);
  }

  async embedImagesByBytes(files: { buffer: Buffer; filename?: string; mimeType?: string }[]): Promise<TextEmbedResponse> {
    const form = new FormData();
    for (const f of files) {
      // Wrap in a fresh Uint8Array to detach from Buffer's ArrayBufferLike typing
      // (Node 22 lib.dom narrowed BlobPart to ArrayBufferView<ArrayBuffer>).
      const blob = new Blob([new Uint8Array(f.buffer)], { type: f.mimeType ?? 'application/octet-stream' });
      form.append('files', blob, f.filename ?? 'image.bin');
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), this.cfg.ai.timeoutMs);
    try {
      const res = await fetch(`${this.baseUrl}/ai/embed/image/bytes`, {
        method: 'POST',
        headers: { 'X-Internal-Token': this.cfg.ai.internalToken },
        body: form,
        signal: ctrl.signal,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new ServiceUnavailableException(`AI image embed failed: ${res.status} ${text.slice(0, 200)}`);
      }
      return (await res.json()) as TextEmbedResponse;
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        throw new ServiceUnavailableException('AI image embed timed out');
      }
      throw err instanceof ServiceUnavailableException ? err : new ServiceUnavailableException((err as Error).message);
    } finally {
      clearTimeout(t);
    }
  }

  async embedImageText(text: string): Promise<TextEmbedResponse> {
    return this.post<TextEmbedResponse>('/ai/embed/image/text', { text });
  }

  async ping(): Promise<boolean> {
    try {
      const r = await fetch(`${this.baseUrl}/health/ready`, { method: 'GET' });
      return r.ok;
    } catch {
      return false;
    }
  }

  private async post<T>(path: string, body: unknown): Promise<T> {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), this.cfg.ai.timeoutMs);
    try {
      const res = await fetch(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'X-Internal-Token': this.cfg.ai.internalToken,
        },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        if (res.status >= 500) {
          this.logger.warn({ path, status: res.status, text: text.slice(0, 500) }, 'AI service 5xx');
          throw new ServiceUnavailableException(`AI service returned ${res.status}`);
        }
        throw new ServiceUnavailableException(`AI call ${path} failed: ${res.status} ${text.slice(0, 200)}`);
      }

      return (await res.json()) as T;
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        throw new ServiceUnavailableException(`AI call ${path} timed out`);
      }
      if (err instanceof ServiceUnavailableException) throw err;
      this.logger.warn({ err, path }, 'AI call failed');
      throw new ServiceUnavailableException(`AI call ${path} unreachable`);
    } finally {
      clearTimeout(t);
    }
  }
}
