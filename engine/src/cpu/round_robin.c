#include "cpu_scheduling.h"

/*
 * Preemptive Round Robin Scheduling.
 *
 * Ready-queue boundary rule (deterministic):
 *   1. Initial arrival order is sorted by (arrival_time ASC, input_index ASC).
 *   2. When a process runs for slice = min(remaining, quantum) over [t, t + slice],
 *      all newly arrived processes with arrival_time <= t + slice are enqueued
 *      in (arrival_time ASC, input_index ASC) order BEFORE re-enqueuing the
 *      preempted process (if remaining > 0).
 */
OsStatus cpu_schedule_round_robin(
    const CpuProcessInput* inputs,
    int32_t n,
    int32_t quantum,
    CpuResult* out
) {
    OsStatus status = cpu_validate_inputs(inputs, n, quantum, 1, out);
    if (status != OS_OK) {
        return status;
    }

    int32_t sorted[OS_MAX_PROCESSES];
    int32_t remaining[OS_MAX_PROCESSES];
    int32_t first_start[OS_MAX_PROCESSES];

    for (int32_t i = 0; i < n; ++i) {
        sorted[i] = i;
        remaining[i] = inputs[i].burst_time;
        first_start[i] = -1;
    }

    /* Stable insertion sort by (arrival_time ASC, input_index ASC) */
    for (int32_t i = 1; i < n; ++i) {
        int32_t key = sorted[i];
        int32_t j = i - 1;
        while (j >= 0 &&
               (inputs[sorted[j]].arrival_time > inputs[key].arrival_time ||
                (inputs[sorted[j]].arrival_time == inputs[key].arrival_time && sorted[j] > key))) {
            sorted[j + 1] = sorted[j];
            --j;
        }
        sorted[j + 1] = key;
    }

    /* Fixed-capacity circular ready queue: at most n processes are queued at once */
    const int32_t q_cap = OS_MAX_PROCESSES + 1;
    int32_t queue[OS_MAX_PROCESSES + 1];
    int32_t q_head = 0;
    int32_t q_tail = 0;
    int32_t q_size = 0;

    int32_t next_arrival_pos = 0;
    int32_t completed_count = 0;
    int32_t current_time = 0;
    out->segment_count = 0;

    while (completed_count < n) {
        /* Enqueue any processes that have arrived by current_time */
        while (next_arrival_pos < n &&
               inputs[sorted[next_arrival_pos]].arrival_time <= current_time) {
            queue[q_tail] = sorted[next_arrival_pos++];
            q_tail = (q_tail + 1) % q_cap;
            q_size++;
        }

        if (q_size == 0) {
            int32_t next_t = inputs[sorted[next_arrival_pos]].arrival_time;
            status = cpu_emit_segment(out, -1, -1, current_time, next_t);
            if (status != OS_OK) {
                return status;
            }
            current_time = next_t;
            while (next_arrival_pos < n &&
                   inputs[sorted[next_arrival_pos]].arrival_time <= current_time) {
                queue[q_tail] = sorted[next_arrival_pos++];
                q_tail = (q_tail + 1) % q_cap;
                q_size++;
            }
        }

        /* Dequeue front process */
        int32_t p = queue[q_head];
        q_head = (q_head + 1) % q_cap;
        q_size--;

        if (first_start[p] < 0) {
            first_start[p] = current_time;
        }

        int32_t slice = (remaining[p] < quantum) ? remaining[p] : quantum;
        int32_t start = current_time;
        int32_t end = start + slice;

        status = cpu_emit_segment(out, inputs[p].pid, p, start, end);
        if (status != OS_OK) {
            return status;
        }

        current_time = end;
        remaining[p] -= slice;

        /* Account for new arrivals during [start, end] BEFORE re-queuing p */
        while (next_arrival_pos < n &&
               inputs[sorted[next_arrival_pos]].arrival_time <= current_time) {
            queue[q_tail] = sorted[next_arrival_pos++];
            q_tail = (q_tail + 1) % q_cap;
            q_size++;
        }

        if (remaining[p] > 0) {
            queue[q_tail] = p;
            q_tail = (q_tail + 1) % q_cap;
            q_size++;
        } else {
            out->processes[p].first_start_time = first_start[p];
            out->processes[p].completion_time = current_time;
            completed_count++;
        }
    }

    cpu_compute_summary(inputs, n, (int64_t)current_time, out);
    return OS_OK;
}
