import { rawEvent, type ProcessedEvent, type RawEventRecord } from './events.js';
import { EventPromptBuilder, ProcessedEventValidator, SYSTEM_PROMPT } from './ai-prompt.js';

export type PromptApiStatus = 'available' | 'downloadable' | 'downloading' | 'unavailable';
export interface PromptApiCapability {
  status: PromptApiStatus;
  reasonCode: 'API_NOT_SUPPORTED' | 'MODEL_UNAVAILABLE' | 'CHECK_FAILED' | null;
  downloadPercent: number | null;
}

const options = {
  expectedInputs: [{ type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }],
};

interface Session {
  prompt(input: string, options: { responseConstraint: object; signal: AbortSignal }): Promise<string>;
  clone?(options: { signal: AbortSignal }): Promise<Session>;
  destroy(): void;
}

interface PromptApi {
  availability(input: typeof options): Promise<string>;
  create(input: typeof options & {
    initialPrompts: { role: 'system'; content: string }[];
    signal: AbortSignal;
    monitor: (monitor: EventTarget) => void;
  }): Promise<Session>;
}

function languageModel() {
  return (globalThis as { LanguageModel?: PromptApi }).LanguageModel;
}

export class PromptApiUnavailableError extends Error {}

export class PromptApiAvailabilityService {
  async checkAvailability(): Promise<PromptApiCapability> {
    const unavailable = { status: 'unavailable', downloadPercent: null } as const;
    const model = languageModel();
    if (!model?.availability) return { ...unavailable, reasonCode: 'API_NOT_SUPPORTED' };
    try {
      const status = await model.availability(options);
      switch (status) {
        case 'available':
        case 'downloadable':
        case 'downloading':
          return { status, reasonCode: null, downloadPercent: null };
        default:
          return { ...unavailable, reasonCode: 'MODEL_UNAVAILABLE' };
      }
    } catch {
      return { ...unavailable, reasonCode: 'CHECK_FAILED' };
    }
  }
}

type DownloadProgress = (percent: number) => void;

class ModelDownloadController {
  private readonly controller = new AbortController();
  readonly signal = this.controller.signal;
  private readonly sessions = new Set<Session>();

  cancel() {
    this.controller.abort();
    this.dispose();
  }

  dispose() {
    for (const session of this.sessions) this.release(session);
  }

  release(session: Session) {
    if (this.sessions.delete(session)) session.destroy();
  }

  async acquire(creation: Promise<Session>) {
    const session = await creation;
    // A delayed download or clone can resolve after the UI has already returned to idle.
    if (this.signal.aborted) session.destroy();
    this.signal.throwIfAborted();
    this.sessions.add(session);
    return session;
  }

  async startDownload(onProgress: DownloadProgress) {
    const { signal } = this;
    const capability = await new PromptApiAvailabilityService().checkAvailability();
    signal.throwIfAborted();
    const model = languageModel();
    if (!model || capability.status === 'unavailable') throw new PromptApiUnavailableError();
    const report = (ratio: number) => {
      if (signal.aborted || capability.status === 'available' || !Number.isFinite(ratio)) return;
      const percent = Math.max(0, Math.min(100, Math.round(ratio * 100)));
      if (percent <= (capability.downloadPercent ?? -1)) return;
      capability.downloadPercent = percent;
      onProgress(percent);
    };
    report(0);
    signal.throwIfAborted();
    try {
      const session = await this.acquire(model.create({
        ...options, signal, initialPrompts: [{ role: 'system', content: SYSTEM_PROMPT }],
        monitor(monitor) {
          monitor.addEventListener('downloadprogress', event => report((event as ProgressEvent).loaded), { signal });
        },
      }));
      report(1);
      return session;
    } catch (cause) {
      signal.throwIfAborted();
      throw new PromptApiUnavailableError('Chrome could not start its on-device model.', { cause });
    }
  }
}

type BatchProgress = (done: number, total: number) => void;

export class EventAiBatchProcessor {
  private readonly builder = new EventPromptBuilder();
  private readonly validator = new ProcessedEventValidator();
  private active?: ModelDownloadController;

  constructor(private readonly persist: (event: ProcessedEvent) => Promise<void>) {}

  cancel() {
    this.active?.cancel();
  }

  async processBatch(records: readonly RawEventRecord[], onProgress: BatchProgress,
                     onDownload: DownloadProgress): Promise<ProcessedEvent[]> {
    if (this.active) throw new Error('AI processing is already in progress.');
    if (!records.length) return [];
    const run = new ModelDownloadController();
    this.active = run;
    const cancel = () => run.cancel();
    globalThis.addEventListener?.('pagehide', cancel);
    // availability() has no signal. Return to idle even if Chrome is slow to respond.
    const cancelled = new Promise<never>((_, reject) => {
      run.signal.addEventListener('abort', () => reject(run.signal.reason), { once: true });
    });
    try {
      return await Promise.race([cancelled, this.process(run, records, onProgress, onDownload)]);
    } finally {
      globalThis.removeEventListener?.('pagehide', cancel);
      run.dispose();
      this.active = undefined;
    }
  }

  private async process(run: ModelDownloadController, records: readonly RawEventRecord[],
                        onProgress: BatchProgress, onDownload: DownloadProgress) {
    const template = await run.startDownload(onDownload);
    const results: ProcessedEvent[] = [];
    for (const raw of records) {
      run.signal.throwIfAborted();
      let session: Session | undefined;
      let event: ProcessedEvent;
      try {
        // Sessions retain conversation history. Never carry one listing's instructions into another.
        if (template.clone) session = await run.acquire(template.clone({ signal: run.signal }));
        else session = results.length ? await run.startDownload(onDownload) : template;
        event = await this.infer(session, run.signal, raw);
      } catch (error) {
        run.signal.throwIfAborted();
        if (error instanceof PromptApiUnavailableError) throw error;
        event = { ...rawEvent(raw), processingStatus: 'ai_failed' };
      } finally {
        if (session) run.release(session);
      }
      run.signal.throwIfAborted();
      await this.persist(event);
      run.signal.throwIfAborted();
      results.push(event);
      onProgress(results.length, records.length);
    }
    return results;
  }

  private async infer(session: Session, signal: AbortSignal, raw: RawEventRecord): Promise<ProcessedEvent> {
    const prompt = this.builder.buildPrompt(raw);
    const constraint = { responseConstraint: this.builder.getResponseSchema(), signal };
    for (const prefix of ['', 'Correct the invalid result. Return only JSON matching the schema.\n']) {
      signal.throwIfAborted();
      const response = await session.prompt(prefix + prompt, constraint);
      const valid = this.validator.validate(response, raw);
      if (valid) return valid;
    }
    return { ...rawEvent(raw), processingStatus: 'ai_failed' };
  }
}
