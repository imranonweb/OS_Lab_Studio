#include "cpu_scheduling.h"
#include "memory_management.h"
#include "page_replacement.h"

#include <stdio.h>

/*
 * Emits canonical JSON outputs from native GCC execution for fixed golden datasets.
 * Used in Milestone 2 to verify bit-for-bit / exact parity against Emscripten WASM.
 */
static void dump_cpu(void) {
    CpuProcessInput procs[] = {
        {1, 0, 6, 2},
        {2, 1, 4, 1},
        {3, 2, 2, 3},
        {4, 15, 3, 1}
    };
    const int32_t n = 4;
    const int32_t quantum = 2;
    const char* names[] = {"fcfs", "sjf", "priority", "rr"};

    printf("  \"cpu\": {\n");
    for (int a = 0; a < 4; ++a) {
        CpuProcessResult pres[4];
        CpuGanttSegment segs[64];
        CpuResult res = {.processes = pres, .segments = segs, .segment_capacity = 64};
        OsStatus st = cpu_schedule_dispatch((CpuAlgorithm)a, procs, n, quantum, &res);
        printf("    \"%s\": {\n", names[a]);
        printf("      \"status\": %d,\n", (int)st);
        printf("      \"summary\": {\"avgTat\": %.6f, \"avgWt\": %.6f, \"avgRt\": %.6f, \"cpuUtil\": %.6f, \"throughput\": %.6f, \"totalBusy\": %lld, \"makespan\": %lld},\n",
               res.summary.avg_turnaround_time,
               res.summary.avg_waiting_time,
               res.summary.avg_response_time,
               res.summary.cpu_utilization,
               res.summary.throughput,
               (long long)res.summary.total_busy_time,
               (long long)res.summary.makespan);
        printf("      \"processes\": [");
        for (int i = 0; i < n; ++i) {
            printf("%s{\"pid\":%d,\"ct\":%d,\"tat\":%d,\"wt\":%d,\"rt\":%d,\"firstStart\":%d}",
                   i ? "," : "",
                   pres[i].pid, pres[i].completion_time, pres[i].turnaround_time,
                   pres[i].waiting_time, pres[i].response_time, pres[i].first_start_time);
        }
        printf("],\n");
        printf("      \"segments\": [");
        for (int i = 0; i < res.segment_count; ++i) {
            printf("%s{\"pid\":%d,\"processIndex\":%d,\"start\":%d,\"end\":%d}",
                   i ? "," : "",
                   segs[i].pid, segs[i].process_index, segs[i].start_time, segs[i].end_time);
        }
        printf("]\n    }%s\n", (a < 3) ? "," : "");
    }
    printf("  },\n");
}

static void dump_memory(void) {
    int32_t parts[] = {100, 500, 200, 300, 600};
    int32_t procs[] = {212, 417, 112, 426};
    const char* names[] = {"first_fit", "best_fit", "worst_fit"};

    printf("  \"memory\": {\n");
    for (int a = 0; a < 3; ++a) {
        MemoryProcessResult pres[4];
        MemoryPartitionState pstate[5];
        MemoryResult res = {.processes = pres, .partitions = pstate};
        OsStatus st = mem_allocate_dispatch((MemoryAlgorithm)a, parts, 5, procs, 4, &res);
        printf("    \"%s\": {\n", names[a]);
        printf("      \"status\": %d,\n", (int)st);
        printf("      \"summary\": {\"allocated\": %d, \"unallocated\": %d, \"totalMem\": %lld, \"allocPartMem\": %lld, \"usedMem\": %lld, \"internalFrag\": %lld, \"utilization\": %.6f},\n",
               res.summary.allocated_count,
               res.summary.unallocated_count,
               (long long)res.summary.total_memory,
               (long long)res.summary.total_allocated_partition_memory,
               (long long)res.summary.total_used_memory,
               (long long)res.summary.total_internal_fragmentation,
               res.summary.memory_utilization);
        printf("      \"processes\": [");
        for (int i = 0; i < 4; ++i) {
            printf("%s{\"part\":%d,\"frag\":%d,\"scanned\":%d}",
                   i ? "," : "",
                   pres[i].allocated_partition, pres[i].internal_fragmentation, pres[i].partitions_scanned);
        }
        printf("],\n");
        printf("      \"partitions\": [");
        for (int j = 0; j < 5; ++j) {
            printf("%s{\"proc\":%d,\"used\":%d,\"frag\":%d}",
                   j ? "," : "",
                   pstate[j].allocated_process, pstate[j].used_size, pstate[j].internal_fragmentation);
        }
        printf("]\n    }%s\n", (a < 2) ? "," : "");
    }
    printf("  },\n");
}

static void dump_paging(void) {
    int32_t refs[] = {7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1};
    const int32_t n = 20;
    const int32_t frames = 3;
    const char* names[] = {"fifo", "lru", "optimal"};

    printf("  \"paging\": {\n");
    for (int a = 0; a < 3; ++a) {
        PagingStep steps[20];
        int32_t matrix[20 * 3];
        PagingResult res = {.steps = steps, .frames_matrix = matrix, .steps_capacity = 20};
        OsStatus st = paging_simulate_dispatch((PagingAlgorithm)a, refs, n, frames, &res);
        printf("    \"%s\": {\n", names[a]);
        printf("      \"status\": %d,\n", (int)st);
        printf("      \"summary\": {\"total\": %d, \"hits\": %d, \"faults\": %d, \"hitRatio\": %.6f, \"faultRatio\": %.6f},\n",
               res.summary.total_references,
               res.summary.page_hits,
               res.summary.page_faults,
               res.summary.hit_ratio,
               res.summary.fault_ratio);
        printf("      \"steps\": [");
        for (int s = 0; s < n; ++s) {
            printf("%s{\"page\":%d,\"hit\":%d,\"replaced\":%d,\"frame\":%d,\"frames\":[%d,%d,%d]}",
                   s ? "," : "",
                   steps[s].page_id, steps[s].is_hit, steps[s].replaced_page, steps[s].target_frame,
                   matrix[s * 3 + 0], matrix[s * 3 + 1], matrix[s * 3 + 2]);
        }
        printf("]\n    }%s\n", (a < 2) ? "," : "");
    }
    printf("  }\n");
}

int main(void) {
    printf("{\n");
    dump_cpu();
    dump_memory();
    dump_paging();
    printf("}\n");
    return 0;
}
