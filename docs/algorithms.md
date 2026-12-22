# Algorithm Specifications & Formulas — OS Lab Studio

All 10 algorithms below execute natively in C11 (`engine/src/`) and in the browser via Emscripten WebAssembly.

## 1. CPU Scheduling (`engine/src/cpu/`)

- **Priority Convention:** Smaller integer = higher priority (e.g., priority `1` outranks `3`).
- **Simulation Clock:** Begins at `t = 0`. When no process is ready at `t`, an explicit `IDLE` segment (`pid = -1`) is emitted up to the earliest next arrival. `makespan = max(CT)`.
- **Zero-Duration Guarantee:** Zero-duration Gantt segments are never emitted.

### Standard Formulas (Calculated in C)
- `TAT = CT - AT` (Turnaround Time)
- `WT = TAT - BT` (Waiting Time)
- `RT = FirstStart - AT` (Response Time)
- `CPU Utilization = (TotalBusyTime / Makespan) * 100%`
- `Throughput = CompletedProcesses / Makespan`

### Algorithms & Deterministic Tie-Breaking
1. **FCFS (`fcfs.c`):** Non-preemptive. Ordered by `(arrival_time ASC, input_index ASC)`.
2. **SJF (`sjf.c`):** Non-preemptive. Among ready processes (`AT <= t`), chooses `(burst_time ASC, arrival_time ASC, input_index ASC)`.
3. **Priority (`priority.c`):** Non-preemptive. Among ready processes (`AT <= t`), chooses `(priority ASC, arrival_time ASC, input_index ASC)`.
4. **Round Robin (`round_robin.c`):** Preemptive with FIFO ready queue and time quantum `Q`. On slice `[t, t + min(remaining, Q)]`, newly arriving processes (`AT <= t + slice`) are enqueued in `(AT ASC, input_index ASC)` order **before** re-enqueuing the preempted process if `remaining > 0`.

---

## 2. Memory Management (`engine/src/memory/`)

- **Model:** Strict **Fixed-Partition Memory Allocation** (each partition holds at most one process; partitions are never split or coalesced).
- **Internal Fragmentation:** `Allocated Partition Size - Process Size` (0 for unallocated processes or free partitions).
- **External Fragmentation:** Deliberately not reported, as it does not apply to fixed partitions.
- **Memory Utilization:** `(TotalUsedProcessMemory / TotalMemoryPool) * 100%`.

### Algorithms & Deterministic Tie-Breaking
1. **First Fit (`first_fit.c`):** Lowest index `j` where partition `j` is free and `partition_size[j] >= process_size[i]`.
2. **Best Fit (`best_fit.c`):** Free fitting partition minimizing `partition_size[j] - process_size[i]` (tie-break: lowest index `j`).
3. **Worst Fit (`worst_fit.c`):** Free fitting partition maximizing `partition_size[j] - process_size[i]` (tie-break: lowest index `j`).

---

## 3. Page Replacement (`engine/src/paging/`)

- **Empty Frames:** Filled sequentially from frame index `0` to `num_frames - 1`.
- **Metrics:**
  - `Hit Ratio = Page Hits / Total References`
  - `Fault Ratio = Page Faults / Total References`

### Algorithms & Deterministic Tie-Breaking
1. **FIFO (`fifo.c`):** Evicts the resident page with the earliest load step. Demonstrates Belady's Anomaly on `[1,2,3,4,1,2,5,1,2,3,4,5]` (9 faults with 3 frames vs 10 faults with 4 frames).
2. **LRU (`lru.c`):** Evicts the resident page with the smallest `last_used_step`. Stack algorithm immune to Belady's Anomaly.
3. **Optimal (`optimal.c`):** Evicts the resident page whose next reference `k > step` is farthest in the future (or `INT32_MAX` if never referenced again; ties among never-referenced pages break deterministically by oldest load step).
