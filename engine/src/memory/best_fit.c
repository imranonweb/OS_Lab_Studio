#include "memory_management.h"

#include <limits.h>

OsStatus mem_allocate_best_fit(
    const int32_t* partition_sizes,
    int32_t num_partitions,
    const int32_t* process_sizes,
    int32_t num_processes,
    MemoryResult* out
) {
    OsStatus status = mem_validate_inputs(
        partition_sizes, num_partitions, process_sizes, num_processes, out
    );
    if (status != OS_OK) {
        return status;
    }

    mem_init_result(partition_sizes, num_partitions, process_sizes, num_processes, out);

    for (int32_t i = 0; i < num_processes; ++i) {
        int32_t req = process_sizes[i];
        int32_t chosen = -1;
        int32_t best_waste = INT32_MAX;
        int32_t scanned = 0;

        for (int32_t j = 0; j < num_partitions; ++j) {
            scanned++;
            if (out->partitions[j].allocated_process < 0 &&
                out->partitions[j].partition_size >= req) {
                int32_t waste = out->partitions[j].partition_size - req;
                /* Strictly < preserves deterministic lowest-index tie-breaking */
                if (waste < best_waste) {
                    best_waste = waste;
                    chosen = j;
                }
            }
        }

        out->processes[i].partitions_scanned = scanned;
        if (chosen >= 0) {
            out->partitions[chosen].allocated_process = i;
            out->partitions[chosen].used_size = req;
            out->partitions[chosen].internal_fragmentation = best_waste;

            out->processes[i].allocated_partition = chosen;
            out->processes[i].internal_fragmentation = best_waste;
        }
    }

    mem_finalize_summary(num_partitions, num_processes, out);
    return OS_OK;
}
