import { useEffect, useRef } from "react";
import type { Requests, Results, WorkerRequest, WorkerResponse } from "./protocol";
import SaveWorker from "./worker?worker&inline";

interface PendingRequest {
    resolve: (result: Results[keyof Results]) => void;
    reject: (error: Error) => void;
}

export function useSaveWorker() {
    const workerRef = useRef<Worker | null>(null);
    const nextId = useRef(0);
    const pending = useRef(new Map<number, PendingRequest>());

    function stop(message: string) {
        workerRef.current?.terminate();
        workerRef.current = null;
        for (const request of pending.current.values()) request.reject(new Error(message));
        pending.current.clear();
    }

    useEffect(() => () => stop("The save worker was stopped."), []);

    function getWorker(): Worker {
        if (workerRef.current) return workerRef.current;
        const worker = new SaveWorker();
        worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
            const request = pending.current.get(data.id);
            if (!request) return;
            pending.current.delete(data.id);
            if (data.ok) request.resolve(data.result);
            else request.reject(new Error(data.error));
        };
        worker.onerror = () => stop("The save worker could not finish. Try opening the archive again.");
        worker.onmessageerror = () => stop("The browser could not read the save worker’s reply. Try again.");
        workerRef.current = worker;
        return worker;
    }

    return function request<K extends keyof Requests>(kind: K, input: Requests[K]): Promise<Results[K]> {
        return new Promise((resolve, reject) => {
            const worker = getWorker();
            const id = nextId.current++;
            pending.current.set(id, { resolve: (result) => resolve(result as Results[K]), reject });
            try {
                worker.postMessage({ id, kind, input } as WorkerRequest);
            } catch (error) {
                pending.current.delete(id);
                reject(error);
            }
        });
    };
}
