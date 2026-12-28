/* global URL, Worker */
export function createBaker() {
  const worker = new Worker(new URL('./bake-worker.js', import.meta.url), { type: 'module' });
  const jobs = new Map();
  let last = 0;
  const failAll = (error) => {
    for (const { reject } of jobs.values()) reject(error);
    jobs.clear();
  };
  worker.onmessage = ({ data: { id, part, sheet, error } }) => {
    const job = jobs.get(id);
    if (!job) return;
    if (part !== undefined) return job.progress?.(part);
    jobs.delete(id);
    if (error) job.reject(new Error(error));
    else job.resolve(sheet);
  };
  worker.onerror = (e) => failAll(new Error(e.message || 'the bake worker could not start'));
  return {
    bake(config, { progress, ...options } = {}) {
      return new Promise((resolve, reject) => {
        const id = ++last;
        jobs.set(id, { resolve, reject, progress });
        worker.postMessage({ id, config, ...options });
      });
    },
    stop() {
      worker.terminate();
      failAll(new Error('stopped'));
    },
  };
}
