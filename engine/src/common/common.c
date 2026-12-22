#include "common.h"
#include "cpu_scheduling.h"
#include "memory_management.h"
#include "page_replacement.h"

#include <stddef.h>
#include <string.h>

const char* os_status_message(OsStatus status) {
    switch (status) {
        case OS_OK:
            return "OK";
        case OS_ERR_INVALID_ARG:
            return "Invalid argument or null buffer pointer";
        case OS_ERR_EMPTY_INPUT:
            return "Input dataset cannot be empty";
        case OS_ERR_INVALID_VALUE:
            return "One or more input values are out of valid range";
        case OS_ERR_LIMIT_EXCEEDED:
            return "Input size exceeds engine safety limits";
        case OS_ERR_CAPACITY:
            return "Output buffer capacity exceeded";
        case OS_ERR_OUT_OF_MEMORY:
            return "Memory allocation failed";
        default:
            return "Unknown status code";
    }
}

/* =========================================================================
 * CPU Scheduling Shared Helpers
 * ========================================================================= */

OsStatus cpu_validate_inputs(
    const CpuProcessInput* inputs,
    int32_t n,
    int32_t quantum,
    int require_quantum,
    const CpuResult* out
) {
    if (inputs == NULL || out == NULL || out->processes == NULL || out->segments == NULL) {
        return OS_ERR_INVALID_ARG;
    }
    if (n <= 0) {
        return OS_ERR_EMPTY_INPUT;
    }
    if (n > OS_MAX_PROCESSES) {
        return OS_ERR_LIMIT_EXCEEDED;
    }
    if (out->segment_capacity <= 0) {
        return OS_ERR_CAPACITY;
    }
    if (require_quantum && (quantum <= 0 || quantum > OS_MAX_QUANTUM)) {
        return OS_ERR_INVALID_VALUE;
    }

    for (int32_t i = 0; i < n; ++i) {
        if (inputs[i].pid < 0) {
            return OS_ERR_INVALID_VALUE;
        }
        if (inputs[i].arrival_time < 0 || inputs[i].arrival_time > OS_MAX_ARRIVAL_TIME) {
            return OS_ERR_INVALID_VALUE;
        }
        if (inputs[i].burst_time <= 0 || inputs[i].burst_time > OS_MAX_BURST_TIME) {
            return OS_ERR_INVALID_VALUE;
        }
        if (inputs[i].priority < 0 || inputs[i].priority > OS_MAX_PRIORITY) {
            return OS_ERR_INVALID_VALUE;
        }
        for (int32_t j = 0; j < i; ++j) {
            if (inputs[j].pid == inputs[i].pid) {
                return OS_ERR_INVALID_VALUE;
            }
        }
    }

    return OS_OK;
}

OsStatus cpu_emit_segment(
    CpuResult* out,
    int32_t pid,
    int32_t process_index,
    int32_t start_time,
    int32_t end_time
) {
    if (end_time <= start_time) {
        /* Strictly disallow zero-duration or negative-duration segments */
        return OS_OK;
    }
    if (out->segment_count >= out->segment_capacity) {
        return OS_ERR_CAPACITY;
    }
    CpuGanttSegment* seg = &out->segments[out->segment_count++];
    seg->pid = pid;
    seg->process_index = process_index;
    seg->start_time = start_time;
    seg->end_time = end_time;
    return OS_OK;
}

void cpu_compute_summary(
    const CpuProcessInput* inputs,
    int32_t n,
    int64_t makespan,
    CpuResult* out
) {
    int64_t sum_tat = 0;
    int64_t sum_wt = 0;
    int64_t sum_rt = 0;
    int64_t total_busy = 0;

    for (int32_t i = 0; i < n; ++i) {
        CpuProcessResult* r = &out->processes[i];
        r->pid = inputs[i].pid;
        r->turnaround_time = r->completion_time - inputs[i].arrival_time;
        r->waiting_time = r->turnaround_time - inputs[i].burst_time;
        r->response_time = r->first_start_time - inputs[i].arrival_time;

        sum_tat += r->turnaround_time;
        sum_wt += r->waiting_time;
        sum_rt += r->response_time;
        total_busy += inputs[i].burst_time;
    }

    out->summary.avg_turnaround_time = (double)sum_tat / (double)n;
    out->summary.avg_waiting_time = (double)sum_wt / (double)n;
    out->summary.avg_response_time = (double)sum_rt / (double)n;
    out->summary.total_busy_time = total_busy;
    out->summary.makespan = makespan;

    if (makespan > 0) {
        out->summary.cpu_utilization = ((double)total_busy / (double)makespan) * 100.0;
        out->summary.throughput = (double)n / (double)makespan;
    } else {
        out->summary.cpu_utilization = 0.0;
        out->summary.throughput = 0.0;
    }
}

OsStatus cpu_schedule_dispatch(
    CpuAlgorithm algo,
    const CpuProcessInput* inputs,
    int32_t n,
    int32_t quantum,
    CpuResult* out
) {
    switch (algo) {
        case CPU_ALGO_FCFS:
            return cpu_schedule_fcfs(inputs, n, out);
        case CPU_ALGO_SJF:
            return cpu_schedule_sjf(inputs, n, out);
        case CPU_ALGO_PRIORITY:
            return cpu_schedule_priority(inputs, n, out);
        case CPU_ALGO_RR:
            return cpu_schedule_round_robin(inputs, n, quantum, out);
        default:
            return OS_ERR_INVALID_ARG;
    }
}

/* =========================================================================
 * Memory Allocation Shared Helpers
 * ========================================================================= */

OsStatus mem_validate_inputs(
    const int32_t* partition_sizes,
    int32_t num_partitions,
    const int32_t* process_sizes,
    int32_t num_processes,
    const MemoryResult* out
) {
    if (partition_sizes == NULL || process_sizes == NULL ||
        out == NULL || out->processes == NULL || out->partitions == NULL) {
        return OS_ERR_INVALID_ARG;
    }
    if (num_partitions <= 0 || num_processes <= 0) {
        return OS_ERR_EMPTY_INPUT;
    }
    if (num_partitions > OS_MAX_PARTITIONS || num_processes > OS_MAX_MEM_PROCESSES) {
        return OS_ERR_LIMIT_EXCEEDED;
    }
    for (int32_t i = 0; i < num_partitions; ++i) {
        if (partition_sizes[i] <= 0 || partition_sizes[i] > OS_MAX_MEM_SIZE) {
            return OS_ERR_INVALID_VALUE;
        }
    }
    for (int32_t i = 0; i < num_processes; ++i) {
        if (process_sizes[i] <= 0 || process_sizes[i] > OS_MAX_MEM_SIZE) {
            return OS_ERR_INVALID_VALUE;
        }
    }
    return OS_OK;
}

void mem_init_result(
    const int32_t* partition_sizes,
    int32_t num_partitions,
    const int32_t* process_sizes,
    int32_t num_processes,
    MemoryResult* out
) {
    for (int32_t j = 0; j < num_partitions; ++j) {
        out->partitions[j].partition_index = j;
        out->partitions[j].partition_size = partition_sizes[j];
        out->partitions[j].allocated_process = -1;
        out->partitions[j].used_size = 0;
        out->partitions[j].internal_fragmentation = 0;
    }
    for (int32_t i = 0; i < num_processes; ++i) {
        out->processes[i].process_index = i;
        out->processes[i].process_size = process_sizes[i];
        out->processes[i].allocated_partition = -1;
        out->processes[i].internal_fragmentation = 0;
        out->processes[i].partitions_scanned = 0;
    }
    memset(&out->summary, 0, sizeof(out->summary));
}

void mem_finalize_summary(
    int32_t num_partitions,
    int32_t num_processes,
    MemoryResult* out
) {
    int32_t allocated_count = 0;
    int64_t total_memory = 0;
    int64_t total_alloc_part_mem = 0;
    int64_t total_used_mem = 0;
    int64_t total_internal_frag = 0;

    for (int32_t j = 0; j < num_partitions; ++j) {
        const MemoryPartitionState* p = &out->partitions[j];
        total_memory += p->partition_size;
        if (p->allocated_process >= 0) {
            total_alloc_part_mem += p->partition_size;
            total_used_mem += p->used_size;
            total_internal_frag += p->internal_fragmentation;
        }
    }

    for (int32_t i = 0; i < num_processes; ++i) {
        if (out->processes[i].allocated_partition >= 0) {
            allocated_count++;
        }
    }

    out->summary.allocated_count = allocated_count;
    out->summary.unallocated_count = num_processes - allocated_count;
    out->summary.total_memory = total_memory;
    out->summary.total_allocated_partition_memory = total_alloc_part_mem;
    out->summary.total_used_memory = total_used_mem;
    out->summary.total_internal_fragmentation = total_internal_frag;
    out->summary.memory_utilization =
        (total_memory > 0) ? (((double)total_used_mem / (double)total_memory) * 100.0) : 0.0;
}

OsStatus mem_allocate_dispatch(
    MemoryAlgorithm algo,
    const int32_t* partition_sizes,
    int32_t num_partitions,
    const int32_t* process_sizes,
    int32_t num_processes,
    MemoryResult* out
) {
    switch (algo) {
        case MEM_ALGO_FIRST_FIT:
            return mem_allocate_first_fit(partition_sizes, num_partitions, process_sizes, num_processes, out);
        case MEM_ALGO_BEST_FIT:
            return mem_allocate_best_fit(partition_sizes, num_partitions, process_sizes, num_processes, out);
        case MEM_ALGO_WORST_FIT:
            return mem_allocate_worst_fit(partition_sizes, num_partitions, process_sizes, num_processes, out);
        default:
            return OS_ERR_INVALID_ARG;
    }
}

/* =========================================================================
 * Page Replacement Shared Helpers
 * ========================================================================= */

OsStatus paging_validate_inputs(
    const int32_t* refs,
    int32_t num_refs,
    int32_t num_frames,
    const PagingResult* out
) {
    if (refs == NULL || out == NULL || out->steps == NULL || out->frames_matrix == NULL) {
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
    if (out->steps_capacity < num_refs) {
        return OS_ERR_CAPACITY;
    }
    for (int32_t i = 0; i < num_refs; ++i) {
        if (refs[i] < 0 || refs[i] > OS_MAX_PAGE_ID) {
            return OS_ERR_INVALID_VALUE;
        }
    }
    return OS_OK;
}

void paging_record_step(
    PagingResult* out,
    int32_t step_idx,
    int32_t num_frames,
    int32_t page_id,
    int32_t is_hit,
    int32_t replaced_page,
    int32_t target_frame,
    int32_t hits,
    int32_t faults,
    const int32_t* current_frames
) {
    PagingStep* st = &out->steps[step_idx];
    st->page_id = page_id;
    st->is_hit = is_hit;
    st->replaced_page = replaced_page;
    st->target_frame = target_frame;
    st->cumulative_hits = hits;
    st->cumulative_faults = faults;

    int32_t* row = &out->frames_matrix[step_idx * num_frames];
    for (int32_t f = 0; f < num_frames; ++f) {
        row[f] = current_frames[f];
    }
}

void paging_finalize_summary(
    int32_t num_refs,
    int32_t hits,
    int32_t faults,
    PagingResult* out
) {
    out->step_count = num_refs;
    out->summary.total_references = num_refs;
    out->summary.page_hits = hits;
    out->summary.page_faults = faults;
    out->summary.hit_ratio = (num_refs > 0) ? ((double)hits / (double)num_refs) : 0.0;
    out->summary.fault_ratio = (num_refs > 0) ? ((double)faults / (double)num_refs) : 0.0;
}

OsStatus paging_simulate_dispatch(
    PagingAlgorithm algo,
    const int32_t* refs,
    int32_t num_refs,
    int32_t num_frames,
    PagingResult* out
) {
    switch (algo) {
        case PAGING_ALGO_FIFO:
            return paging_simulate_fifo(refs, num_refs, num_frames, out);
        case PAGING_ALGO_LRU:
            return paging_simulate_lru(refs, num_refs, num_frames, out);
        case PAGING_ALGO_OPTIMAL:
            return paging_simulate_optimal(refs, num_refs, num_frames, out);
        default:
            return OS_ERR_INVALID_ARG;
    }
}
