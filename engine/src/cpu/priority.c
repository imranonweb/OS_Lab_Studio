#include "cpu_scheduling.h"

#include <limits.h>

/*
 * Non-preemptive Priority Scheduling.
 * Convention: smaller priority number = higher priority.
 * Tie-breaking: (priority ASC, arrival_time ASC, input_index ASC).
 */
OsStatus cpu_schedule_priority(const CpuProcessInput* inputs, int32_t n, CpuResult* out) {
    OsStatus status = cpu_validate_inputs(inputs, n, 0, 0, out);
    if (status != OS_OK) {
        return status;
    }

    int8_t completed[OS_MAX_PROCESSES] = {0};
    int32_t completed_count = 0;
    int32_t current_time = 0;
    out->segment_count = 0;

    while (completed_count < n) {
        int32_t best = -1;
        for (int32_t i = 0; i < n; ++i) {
            if (completed[i] || inputs[i].arrival_time > current_time) {
                continue;
            }
            if (best < 0 ||
                inputs[i].priority < inputs[best].priority ||
                (inputs[i].priority == inputs[best].priority &&
                 inputs[i].arrival_time < inputs[best].arrival_time) ||
                (inputs[i].priority == inputs[best].priority &&
                 inputs[i].arrival_time == inputs[best].arrival_time &&
                 i < best)) {
                best = i;
            }
        }

        if (best < 0) {
            int32_t next_arrival = INT32_MAX;
            for (int32_t i = 0; i < n; ++i) {
                if (!completed[i] && inputs[i].arrival_time < next_arrival) {
                    next_arrival = inputs[i].arrival_time;
                }
            }
            status = cpu_emit_segment(out, -1, -1, current_time, next_arrival);
            if (status != OS_OK) {
                return status;
            }
            current_time = next_arrival;
            continue;
        }

        int32_t start = current_time;
        int32_t end = start + inputs[best].burst_time;

        status = cpu_emit_segment(out, inputs[best].pid, best, start, end);
        if (status != OS_OK) {
            return status;
        }

        out->processes[best].first_start_time = start;
        out->processes[best].completion_time = end;
        completed[best] = 1;
        completed_count++;
        current_time = end;
    }

    cpu_compute_summary(inputs, n, (int64_t)current_time, out);
    return OS_OK;
}
