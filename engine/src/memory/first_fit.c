#include "memory_management.h"

OsStatus mem_allocate_first_fit(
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
        int32_t scanned = 0;

        for (int32_t j = 0; j < num_partitions; ++j) {
            scanned++;
            if (out->partitions[j].allocated_process < 0 &&
                out->partitions[j].partition_size >= req) {
                chosen = j;
                break;
            }
        }

        out->processes[i].partitions_scanned = scanned;
        if (chosen >= 0) {
            int32_t frag = out->partitions[chosen].partition_size - req;
            out->partitions[chosen].allocated_process = i;
            out->partitions[chosen].used_size = req;
            out->partitions[chosen].internal_fragmentation = frag;

            out->processes[i].allocated_partition = chosen;
            out->processes[i].internal_fragmentation = frag;
        }
    }

    mem_finalize_summary(num_partitions, num_processes, out);
    return OS_OK;
}
