#include "cpu_scheduling.h"
#include "memory_management.h"
#include "page_replacement.h"

#include <errno.h>
#include <stdio.h>
#include <string.h>

/*
 * Emits canonical JSON outputs from native C11 execution for fixed golden datasets.
 * Used to verify exact parity against the Emscripten WebAssembly build.
 *
 * Usage:
 *   dump_parity                     -> writes JSON to stdout
 *   dump_parity <output_json_path>  -> writes UTF-8 LF JSON directly to file
 */
static void dump_cpu(FILE* out) {
    CpuProcessInput procs[] = {
        {1, 0, 6, 2},
        {2, 1, 4, 1},
        {3, 2, 2, 3},
        {4, 15, 3, 1}
    };
    const int32_t n = 4;
    const int32_t quantum = 2;
    const char* names[] = {"fcfs", "sjf", "priority", "rr"};

    fprintf(out, "  \"cpu\": {\n");
    for (int a = 0; a < 4; ++a) {
        CpuProcessResult pres[4];
        CpuGanttSegment segs[64];
        CpuResult res = {.processes = pres, .segments = segs, .segment_capacity = 64};
        OsStatus st = cpu_schedule_dispatch((CpuAlgorithm)a, procs, n, quantum, &res);
        fprintf(out, "    \"%s\": {\n", names[a]);
        fprintf(out, "      \"status\": %d,\n", (int)st);
        fprintf(out, "      \"summary\": {\"avgTat\": %.6f, \"avgWt\": %.6f, \"avgRt\": %.6f, \"cpuUtil\": %.6f, \"throughput\": %.6f, \"totalBusy\": %lld, \"makespan\": %lld},\n",
                res.summary.avg_turnaround_time,
                res.summary.avg_waiting_time,
                res.summary.avg_response_time,
                res.summary.cpu_utilization,
                res.summary.throughput,
                (long long)res.summary.total_busy_time,
                (long long)res.summary.makespan);
        fprintf(out, "      \"processes\": [");
        for (int i = 0; i < n; ++i) {
            fprintf(out, "%s{\"pid\":%d,\"ct\":%d,\"tat\":%d,\"wt\":%d,\"rt\":%d,\"firstStart\":%d}",
                    i ? "," : "",
                    pres[i].pid, pres[i].completion_time, pres[i].turnaround_time,
                    pres[i].waiting_time, pres[i].response_time, pres[i].first_start_time);
        }
        fprintf(out, "],\n");
        fprintf(out, "      \"segments\": [");
        for (int i = 0; i < res.segment_count; ++i) {
            fprintf(out, "%s{\"pid\":%d,\"processIndex\":%d,\"start\":%d,\"end\":%d}",
                    i ? "," : "",
                    segs[i].pid, segs[i].process_index, segs[i].start_time, segs[i].end_time);
        }
        fprintf(out, "]\n    }%s\n", (a < 3) ? "," : "");
    }
    fprintf(out, "  },\n");
}

static void dump_memory(FILE* out) {
    int32_t parts[] = {100, 500, 200, 300, 600};
    int32_t procs[] = {212, 417, 112, 426};
    const char* names[] = {"first_fit", "best_fit", "worst_fit"};

    fprintf(out, "  \"memory\": {\n");
    for (int a = 0; a < 3; ++a) {
        MemoryProcessResult pres[4];
        MemoryPartitionState pstate[5];
        MemoryResult res = {.processes = pres, .partitions = pstate};
        OsStatus st = mem_allocate_dispatch((MemoryAlgorithm)a, parts, 5, procs, 4, &res);
        fprintf(out, "    \"%s\": {\n", names[a]);
        fprintf(out, "      \"status\": %d,\n", (int)st);
        fprintf(out, "      \"summary\": {\"allocated\": %d, \"unallocated\": %d, \"totalMem\": %lld, \"allocPartMem\": %lld, \"usedMem\": %lld, \"internalFrag\": %lld, \"utilization\": %.6f},\n",
                res.summary.allocated_count,
                res.summary.unallocated_count,
                (long long)res.summary.total_memory,
                (long long)res.summary.total_allocated_partition_memory,
                (long long)res.summary.total_used_memory,
                (long long)res.summary.total_internal_fragmentation,
                res.summary.memory_utilization);
        fprintf(out, "      \"processes\": [");
        for (int i = 0; i < 4; ++i) {
            fprintf(out, "%s{\"part\":%d,\"frag\":%d,\"scanned\":%d}",
                    i ? "," : "",
                    pres[i].allocated_partition, pres[i].internal_fragmentation, pres[i].partitions_scanned);
        }
        fprintf(out, "],\n");
        fprintf(out, "      \"partitions\": [");
        for (int j = 0; j < 5; ++j) {
            fprintf(out, "%s{\"proc\":%d,\"used\":%d,\"frag\":%d}",
                    j ? "," : "",
                    pstate[j].allocated_process, pstate[j].used_size, pstate[j].internal_fragmentation);
        }
        fprintf(out, "]\n    }%s\n", (a < 2) ? "," : "");
    }
    fprintf(out, "  },\n");
}

static void dump_paging(FILE* out) {
    int32_t refs[] = {7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1};
    const int32_t n = 20;
    const int32_t frames = 3;
    const char* names[] = {"fifo", "lru", "optimal"};

    fprintf(out, "  \"paging\": {\n");
    for (int a = 0; a < 3; ++a) {
        PagingStep steps[20];
        int32_t matrix[20 * 3];
        PagingResult res = {.steps = steps, .frames_matrix = matrix, .steps_capacity = 20};
        OsStatus st = paging_simulate_dispatch((PagingAlgorithm)a, refs, n, frames, &res);
        fprintf(out, "    \"%s\": {\n", names[a]);
        fprintf(out, "      \"status\": %d,\n", (int)st);
        fprintf(out, "      \"summary\": {\"total\": %d, \"hits\": %d, \"faults\": %d, \"hitRatio\": %.6f, \"faultRatio\": %.6f},\n",
                res.summary.total_references,
                res.summary.page_hits,
                res.summary.page_faults,
                res.summary.hit_ratio,
                res.summary.fault_ratio);
        fprintf(out, "      \"steps\": [");
        for (int s = 0; s < n; ++s) {
            fprintf(out, "%s{\"page\":%d,\"hit\":%d,\"replaced\":%d,\"frame\":%d,\"frames\":[%d,%d,%d]}",
                    s ? "," : "",
                    steps[s].page_id, steps[s].is_hit, steps[s].replaced_page, steps[s].target_frame,
                    matrix[s * 3 + 0], matrix[s * 3 + 1], matrix[s * 3 + 2]);
        }
        fprintf(out, "]\n    }%s\n", (a < 2) ? "," : "");
    }
    fprintf(out, "  }\n");
}

int main(int argc, char** argv) {
    if (argc > 2) {
        fprintf(stderr, "Usage: %s [output_json_path]\n", argv[0]);
        return 1;
    }

    FILE* out = stdout;
    if (argc == 2) {
        /* Binary mode guarantees deterministic LF-only UTF-8 JSON across Windows/Linux/macOS */
        out = fopen(argv[1], "wb");
        if (out == NULL) {
            fprintf(stderr, "Error: failed to open '%s' for writing: %s\n", argv[1], strerror(errno));
            return 1;
        }
    }

    fprintf(out, "{\n");
    dump_cpu(out);
    dump_memory(out);
    dump_paging(out);
    fprintf(out, "}\n");

    int had_error = ferror(out);
    if (out != stdout) {
        if (fclose(out) != 0) {
            had_error = 1;
        }
    }
    if (had_error) {
        fprintf(stderr, "Error: failed while writing golden parity JSON output.\n");
        return 1;
    }
    return 0;
}
