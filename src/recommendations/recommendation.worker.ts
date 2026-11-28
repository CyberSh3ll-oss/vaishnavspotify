/// <reference lib="webworker" />
import { aggregateRecommendations } from './aggregator';
import type { RecommendationInput } from './types';

interface WorkerRequest {
  requestId: number;
  payload: RecommendationInput;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { requestId, payload } = event.data;
  try {
    const result = await aggregateRecommendations(payload, true);
    self.postMessage({ requestId, ok: true, result });
  } catch (err) {
    self.postMessage({
      requestId,
      ok: false,
      error: err instanceof Error ? err.message : 'Recommendation worker failed',
    });
  }
};
