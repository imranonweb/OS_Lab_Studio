#ifndef OS_LAB_MEMORY_MANAGEMENT_H
#define OS_LAB_MEMORY_MANAGEMENT_H

#include "common.h"

#ifdef __cplusplus
extern "C" {
#endif

/*
 * Memory Allocation Model:
 *   Fixed-Partition Memory Allocation. Each partition holds at most one process.
 *   Internal Fragmentation = Allocated Partition Size - Process Size.
 *   External fragmentation is NOT reported for this fixed-partition model.
 */

typedef enum MemoryAlgorithm {
    MEM_ALGO_FIRST_FIT = 0,
    MEM_ALGO_BEST_FIT  = 1,
    MEM_ALGO_WORST_FIT = 2
} MemoryAlgorithm;

typedef struct MemoryProcessResult {
    int32_t process_index;
    int32_t process_size;
    int32_t allocated_partition;    /* -1 if unallocated */
    int32_t internal_fragmentation; /* 0 if unallocated */
    int32_t partitions_scanned;     /* Partitions examined to make decision */
} MemoryProcessResult;

typedef struct MemoryPartitionState {
    int32_t partition_index;
    int32_t partition_size;
    int32_t allocated_process;      /* -1 if free */
    int32_t used_size;              /* 0 if free */
    int32_t internal_fragmentation; /* 0 if free */
} MemoryPartitionState;

typedef struct MemorySummary {
    int32_t allocated_count;
    int32_t unallocated_count;
    int64_t total_memory;
    int64_t total_allocated_partition_memory;
    int64_t total_used_memory;
    int64_t total_internal_fragmentation;
    double  memory_utilization; /* (total_used_memory / total_memory) * 100.0 */
} MemorySummary;

typedef struct MemoryResult {
    MemoryProcessResult*  processes;  /* Caller-allocated, length >= num_processes */
    MemoryPartitionState* partitions; /* Caller-allocated, length >= num_partitions */
    MemorySummary         summary;
} MemoryResult;

OsStatus mem_validate_inputs(
    const int32_t* partition_sizes,
    int32_t num_partitions,
    const int32_t* process_sizes,
    int32_t num_processes,
    const MemoryResult* out
);

void mem_init_result(
    const int32_t* partition_sizes,
    int32_t num_partitions,
    const int32_t* process_sizes,
    int32_t num_processes,
    MemoryResult* out
);

void mem_finalize_summary(
    int32_t num_partitions,
    int32_t num_processes,
    MemoryResult* out
);

OsStatus mem_allocate_first_fit(
    const int32_t* partition_sizes,
    int32_t num_partitions,
    const int32_t* process_sizes,
    int32_t num_processes,
    MemoryResult* out
);

OsStatus mem_allocate_best_fit(
    const int32_t* partition_sizes,
    int32_t num_partitions,
    const int32_t* process_sizes,
    int32_t num_processes,
    MemoryResult* out
);

OsStatus mem_allocate_worst_fit(
    const int32_t* partition_sizes,
    int32_t num_partitions,
    const int32_t* process_sizes,
    int32_t num_processes,
    MemoryResult* out
);

OsStatus mem_allocate_dispatch(
    MemoryAlgorithm algo,
    const int32_t* partition_sizes,
    int32_t num_partitions,
    const int32_t* process_sizes,
    int32_t num_processes,
    MemoryResult* out
);

#ifdef __cplusplus
}
#endif

#endif /* OS_LAB_MEMORY_MANAGEMENT_H */
