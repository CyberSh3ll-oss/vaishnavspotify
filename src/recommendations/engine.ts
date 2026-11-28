import { aggregateRecommendations } from './aggregator';
import type { RecommendationInput, RecommendationOutput } from './types';

let workerInstance: Worker | null = null;
let seq = 0;
let lastCacheKey = '';
let lastOutput: RecommendationOutput | null = null;

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  if (!workerInstance) {
    try {
      workerInstance = new Worker(
        new URL('./recommendation.worker.ts', import.meta.url),
        { type: 'module' }
      );
    } catch {
      return null;
    }
  }
  return workerInstance;
}

function buildCacheKey(input: RecommendationInput): string {
  return JSON.stringify({
    n: input.candidates.length,
    first: input.candidates[0]?.id,
    taste: input.tasteProfile.updatedAt,
    favs: input.favourites.length,
    stats: Object.keys(input.behavior.songStats).length,
    sessionTop: input.sessionTracks[0]?.id,
    weights: input.weights,
    enabled: input.personalizationEnabled,
  });
}

/**
 * Computes recommendations asynchronously in a Web Worker (with automatic main-thread
 * fallback) and caches identical inputs to avoid redundant battery/CPU work.
 */
export async function computeRecommendations(
  input: RecommendationInput,
  force = false
): Promise<RecommendationOutput> {
  const key = buildCacheKey(input);
  if (!force && lastOutput && key === lastCacheKey) {
    return lastOutput;
  }

  const worker = getWorker();
  if (!worker) {
    const result = await aggregateRecommendations(input, false);
    lastCacheKey = key;
    lastOutput = result;
    return result;
  }

  const requestId = ++seq;
  return new Promise<RecommendationOutput>((resolve) => {
    const handleMessage = (e: MessageEvent<{ requestId: number; ok: boolean; result?: RecommendationOutput }>) => {
      if (e.data.requestId !== requestId) return;
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      if (e.data.ok && e.data.result) {
        lastCacheKey = key;
        lastOutput = e.data.result;
        resolve(e.data.result);
      } else {
        aggregateRecommendations(input, false).then((fallback) => {
          lastCacheKey = key;
          lastOutput = fallback;
          resolve(fallback);
        });
      }
    };

    const handleError = () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      aggregateRecommendations(input, false).then((fallback) => {
        lastCacheKey = key;
        lastOutput = fallback;
        resolve(fallback);
      });
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);
    worker.postMessage({ requestId, payload: input });
  });
}

export function invalidateRecommendationCache(): void {
  lastCacheKey = '';
  lastOutput = null;
}
