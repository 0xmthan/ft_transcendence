let samples: number[] = [];

export function recordPing(ms: number) {
  samples = [...samples, ms].slice(-5);
}

export function forgetPings() {
  samples = [];
}

// ms for a message to reach the server and come back
export function roundTripMs(): number {
  return samples.length === 0 ? 0 : Math.min(...samples);
}
