import type { WorkerRequest, WorkerResponse } from "./protocol";
import { errorMessage } from "./recovery";
import { executeJob } from "./worker-api";

const worker = globalThis as unknown as DedicatedWorkerGlobalScope;
worker.addEventListener("message", async ({ data }: MessageEvent<WorkerRequest>) => {
    let response: WorkerResponse;
    try {
        response = { id: data.id, ok: true, result: await executeJob(data) };
    } catch (error) {
        response = { id: data.id, ok: false, error: errorMessage(error) };
    }
    worker.postMessage(response);
});
