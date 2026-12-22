#include "cpu_scheduling.h"

OsStatus cpu_schedule_fcfs(const CpuProcessInput* inputs, int32_t n, CpuResult* out) {
    OsStatus status = cpu_validate_inputs(inputs, n, 0, 0, out);
    if (status != OS_OK) {
        return status;
    }

    int32_t order[OS_MAX_PROCESSES];
    for (int32_t i = 0; i < n; ++i) {
        order[i] = i;
    }

    /* Stable insertion sort by (arrival_time ASC, input_index ASC) */
    for (int32_t i = 1; i < n; ++i) {
        int32_t key = order[i];
        int32_t j = i - 1;
        while (j >= 0 &&
               (inputs[order[j]].arrival_time > inputs[key].arrival_time ||
                (inputs[order[j]].arrival_time == inputs[key].arrival_time && order[j] > key))) {
            order[j + 1] = order[j];
            --j;
        }
        order[j + 1] = key;
    }

    out->segment_count = 0;
    int32_t current_time = 0;

    for (int32_t k = 0; k < n; ++k) {
        int32_t idx = order[k];
        const CpuProcessInput* proc = &inputs[idx];

        if (current_time < proc->arrival_time) {
            status = cpu_emit_segment(out, -1, -1, current_time, proc->arrival_time);
            if (status != OS_OK) {
                return status;
            }
            current_time = proc->arrival_time;
        }

        int32_t start = current_time;
        int32_t end = start + proc->burst_time;

        status = cpu_emit_segment(out, proc->pid, idx, start, end);
        if (status != OS_OK) {
            return status;
        }

        out->processes[idx].first_start_time = start;
        out->processes[idx].completion_time = end;
        current_time = end;
    }

    cpu_compute_summary(inputs, n, (int64_t)current_time, out);
    return OS_OK;
}
