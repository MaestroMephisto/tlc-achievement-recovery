import type { Requests, Results, WorkerRequest } from "./protocol";
import { executeJob } from "./worker-api";

// Only the self-contained HTML build uses this adapter. Run the exact same jobs
// in the page so local files never have to cross a file: origin boundary.
export function useSaveWorker() {
    return async function request<K extends keyof Requests>(kind: K, input: Requests[K]): Promise<Results[K]> {
        return await executeJob({ id: 0, kind, input } as WorkerRequest) as Results[K];
    };
}
