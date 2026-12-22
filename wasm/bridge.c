#include "bridge.h"

#include "common.h"
#include "cpu_scheduling.h"
#include "memory_management.h"
#include "page_replacement.h"

#include <stdlib.h>

OS_WASM_EXPORT int32_t os_wasm_abi_version(void) {
    return OS_WASM_ABI_VERSION;
}

OS_WASM_EXPORT int32_t os_wasm_run_cpu(
    int32_t algo_id,
    int32_t quantum,
    int32_t n,
    const int32_t* pids,
    const int32_t* arrivals,
    const int32_t* bursts,
    const int32_t* priorities,
    int32_t* out_metrics_i32,
    double* out_summary_f64,
    int32_t* out_segments_i32,
    int32_t seg_cap,
    int32_t* out_seg_count
) {
    if (pids == NULL || arrivals == NULL || bursts == NULL || priorities == NULL ||
        out_metrics_i32 == NULL || out_summary_f64 == NULL ||
        out_segments_i32 == NULL || out_seg_count == NULL) {
        return OS_ERR_INVALID_ARG;
    }
    *out_seg_count = 0;

    if (n <= 0) {
        return OS_ERR_EMPTY_INPUT;
    }
    if (n > OS_MAX_PROCESSES) {
        return OS_ERR_LIMIT_EXCEEDED;
    }
    if (seg_cap <= 0) {
        return OS_ERR_CAPACITY;
    }
    if (seg_cap > OS_MAX_GANTT_SEGMENTS) {
        seg_cap = OS_MAX_GANTT_SEGMENTS;
    }

    CpuProcessInput inputs[OS_MAX_PROCESSES];
    CpuProcessResult proc_results[OS_MAX_PROCESSES];

    for (int32_t i = 0; i < n; ++i) {
        inputs[i].pid = pids[i];
        inputs[i].arrival_time = arrivals[i];
        inputs[i].burst_time = bursts[i];
        inputs[i].priority = priorities[i];
    }

    /* Heap-allocate segment buffer to keep WASM stack usage minimal */
    CpuGanttSegment* segments = (CpuGanttSegment*)malloc((size_t)seg_cap * sizeof(CpuGanttSegment));
    if (segments == NULL) {
        return OS_ERR_OUT_OF_MEMORY;
    }

    CpuResult res = {
        .processes = proc_results,
        .segments = segments,
        .segment_capacity = seg_cap,
        .segment_count = 0
    };

    OsStatus status = cpu_schedule_dispatch((CpuAlgorithm)algo_id, inputs, n, quantum, &res);
    if (status == OS_OK) {
        for (int32_t i = 0; i < n; ++i) {
            int32_t base = i * OS_CPU_PROC_STRIDE;
            out_metrics_i32[base + 0] = proc_results[i].pid;
            out_metrics_i32[base + 1] = proc_results[i].completion_time;
            out_metrics_i32[base + 2] = proc_results[i].turnaround_time;
            out_metrics_i32[base + 3] = proc_results[i].waiting_time;
            out_metrics_i32[base + 4] = proc_results[i].response_time;
            out_metrics_i32[base + 5] = proc_results[i].first_start_time;
        }

        out_summary_f64[0] = res.summary.avg_turnaround_time;
        out_summary_f64[1] = res.summary.avg_waiting_time;
        out_summary_f64[2] = res.summary.avg_response_time;
        out_summary_f64[3] = res.summary.cpu_utilization;
        out_summary_f64[4] = res.summary.throughput;
        out_summary_f64[5] = (double)res.summary.total_busy_time;
        out_summary_f64[6] = (double)res.summary.makespan;

        for (int32_t s = 0; s < res.segment_count; ++s) {
            int32_t base = s * OS_CPU_SEG_STRIDE;
            out_segments_i32[base + 0] = segments[s].pid;
            out_segments_i32[base + 1] = segments[s].process_index;
            out_segments_i32[base + 2] = segments[s].start_time;
            out_segments_i32[base + 3] = segments[s].end_time;
        }
        *out_seg_count = res.segment_count;
    }

    free(segments);
    return (int32_t)status;
}

OS_WASM_EXPORT int32_t os_wasm_run_memory(
    int32_t algo_id,
    int32_t num_parts,
    const int32_t* part_sizes,
    int32_t num_procs,
    const int32_t* proc_sizes,
    int32_t* out_proc_alloc_i32,
    int32_t* out_part_state_i32,
    double* out_summary_f64
) {
    if (part_sizes == NULL || proc_sizes == NULL ||
        out_proc_alloc_i32 == NULL || out_part_state_i32 == NULL ||
        out_summary_f64 == NULL) {
        return OS_ERR_INVALID_ARG;
    }
    if (num_parts <= 0 || num_procs <= 0) {
        return OS_ERR_EMPTY_INPUT;
    }
    if (num_parts > OS_MAX_PARTITIONS || num_procs > OS_MAX_MEM_PROCESSES) {
        return OS_ERR_LIMIT_EXCEEDED;
    }

    MemoryProcessResult proc_results[OS_MAX_MEM_PROCESSES];
    MemoryPartitionState part_states[OS_MAX_PARTITIONS];
    MemoryResult res = {
        .processes = proc_results,
        .partitions = part_states
    };

    OsStatus status = mem_allocate_dispatch(
        (MemoryAlgorithm)algo_id,
        part_sizes,
        num_parts,
        proc_sizes,
        num_procs,
        &res
    );

    if (status == OS_OK) {
        for (int32_t i = 0; i < num_procs; ++i) {
            int32_t base = i * OS_MEM_PROC_STRIDE;
            out_proc_alloc_i32[base + 0] = proc_results[i].allocated_partition;
            out_proc_alloc_i32[base + 1] = proc_results[i].internal_fragmentation;
            out_proc_alloc_i32[base + 2] = proc_results[i].partitions_scanned;
        }

        for (int32_t j = 0; j < num_parts; ++j) {
            int32_t base = j * OS_MEM_PART_STRIDE;
            out_part_state_i32[base + 0] = part_states[j].allocated_process;
            out_part_state_i32[base + 1] = part_states[j].used_size;
            out_part_state_i32[base + 2] = part_states[j].internal_fragmentation;
        }

        out_summary_f64[0] = (double)res.summary.allocated_count;
        out_summary_f64[1] = (double)res.summary.unallocated_count;
        out_summary_f64[2] = (double)res.summary.total_memory;
        out_summary_f64[3] = (double)res.summary.total_allocated_partition_memory;
        out_summary_f64[4] = (double)res.summary.total_used_memory;
        out_summary_f64[5] = (double)res.summary.total_internal_fragmentation;
        out_summary_f64[6] = res.summary.memory_utilization;
    }

    return (int32_t)status;
}

OS_WASM_EXPORT int32_t os_wasm_run_paging(
    int32_t algo_id,
    int32_t num_frames,
    int32_t num_refs,
    const int32_t* refs,
    int32_t* out_steps_i32,
    int32_t* out_frames_i32,
    int32_t steps_cap,
    double* out_summary_f64
) {
    if (refs == NULL || out_steps_i32 == NULL ||
        out_frames_i32 == NULL || out_summary_f64 == NULL) {
        return OS_ERR_INVALID_ARG;
    }
    if (num_refs <= 0) {
        return OS_ERR_EMPTY_INPUT;
    }
    if (num_refs > OS_MAX_PAGE_REFS) {
        return OS_ERR_LIMIT_EXCEEDED;
    }
    if (num_frames <= 0 || num_frames > OS_MAX_FRAMES) {
        return OS_ERR_INVALID_VALUE;
    }
    if (steps_cap < num_refs) {
        return OS_ERR_CAPACITY;
    }

    PagingStep steps[OS_MAX_PAGE_REFS];
    PagingResult res = {
        .steps = steps,
        .frames_matrix = out_frames_i32,
        .steps_capacity = steps_cap,
        .step_count = 0
    };

    OsStatus status = paging_simulate_dispatch(
        (PagingAlgorithm)algo_id,
        refs,
        num_refs,
        num_frames,
        &res
    );

    if (status == OS_OK) {
        for (int32_t s = 0; s < res.step_count; ++s) {
            int32_t base = s * OS_PAGING_STEP_STRIDE;
            out_steps_i32[base + 0] = steps[s].page_id;
            out_steps_i32[base + 1] = steps[s].is_hit;
            out_steps_i32[base + 2] = steps[s].replaced_page;
            out_steps_i32[base + 3] = steps[s].target_frame;
            out_steps_i32[base + 4] = steps[s].cumulative_hits;
            out_steps_i32[base + 5] = steps[s].cumulative_faults;
        }

        out_summary_f64[0] = (double)res.summary.total_references;
        out_summary_f64[1] = (double)res.summary.page_hits;
        out_summary_f64[2] = (double)res.summary.page_faults;
        out_summary_f64[3] = res.summary.hit_ratio;
        out_summary_f64[4] = res.summary.fault_ratio;
    }

    return (int32_t)status;
}
