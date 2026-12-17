// about 3 seconds of snapshots
const SAMPLE_COUNT = 100;

// converts server timestamps to performance.now() clock
export class ServerClock {
  private offsets: number[] = [];
  private offset = 0;

  sync(serverTime: number, arrivedAt: number) {
    this.offsets.push(arrivedAt - serverTime);
    if (this.offsets.length > SAMPLE_COUNT) this.offsets.shift();
    this.offset = Math.min(...this.offsets);
  }

  toLocal(serverTime: number) {
    return serverTime + this.offset;
  }

  reset() {
    this.offsets = [];
  }
}
