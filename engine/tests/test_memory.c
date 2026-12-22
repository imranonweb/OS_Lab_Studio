#include "memory_management.h"
#include "test_common.h"

static void test_exact_fit_single_partition(void) {
    int32_t parts[] = {256};
    int32_t procs[] = {256};
    MemoryProcessResult pres[1];
    MemoryPartitionState pstate[1];
    MemoryResult res = {.processes = pres, .partitions = pstate};

    ASSERT_EQ(mem_allocate_first_fit(parts, 1, procs, 1, &res), OS_OK);
    ASSERT_EQ(pres[0].allocated_partition, 0);
    ASSERT_EQ(pres[0].internal_fragmentation, 0);
    ASSERT_EQ(res.summary.allocated_count, 1);
    ASSERT_EQ(res.summary.unallocated_count, 0);
    ASSERT_EQ(res.summary.total_internal_fragmentation, 0);
    ASSERT_NEAR(res.summary.memory_utilization, 100.0, 1e-6);
}

static void test_oversized_process_fails_gracefully(void) {
    int32_t parts[] = {100, 200};
    int32_t procs[] = {350};
    MemoryProcessResult pres[1];
    MemoryPartitionState pstate[2];
    MemoryResult res = {.processes = pres, .partitions = pstate};

    ASSERT_EQ(mem_allocate_best_fit(parts, 2, procs, 1, &res), OS_OK);
    ASSERT_EQ(pres[0].allocated_partition, -1);
    ASSERT_EQ(pres[0].internal_fragmentation, 0);
    ASSERT_EQ(res.summary.allocated_count, 0);
    ASSERT_EQ(res.summary.unallocated_count, 1);
    ASSERT_EQ(res.summary.total_allocated_partition_memory, 0);
    ASSERT_NEAR(res.summary.memory_utilization, 0.0, 1e-6);
}

static void test_classic_silberschatz_dataset_all_three(void) {
    int32_t parts[] = {100, 500, 200, 300, 600};
    int32_t procs[] = {212, 417, 112, 426};
    MemoryProcessResult pres[4];
    MemoryPartitionState pstate[5];
    MemoryResult res = {.processes = pres, .partitions = pstate};

    /* 1. First Fit: P0->1(500), P1->4(600), P2->2(200), P3->unalloc */
    ASSERT_EQ(mem_allocate_first_fit(parts, 5, procs, 4, &res), OS_OK);
    ASSERT_EQ(pres[0].allocated_partition, 1);
    ASSERT_EQ(pres[0].internal_fragmentation, 288);
    ASSERT_EQ(pres[1].allocated_partition, 4);
    ASSERT_EQ(pres[1].internal_fragmentation, 183);
    ASSERT_EQ(pres[2].allocated_partition, 2);
    ASSERT_EQ(pres[2].internal_fragmentation, 88);
    ASSERT_EQ(pres[3].allocated_partition, -1);
    ASSERT_EQ(res.summary.allocated_count, 3);
    ASSERT_EQ(res.summary.unallocated_count, 1);
    ASSERT_EQ(res.summary.total_internal_fragmentation, 559);
    ASSERT_EQ(res.summary.total_allocated_partition_memory, 1300);
    ASSERT_EQ(res.summary.total_used_memory, 741);
    ASSERT_NEAR(res.summary.memory_utilization, (741.0 / 1700.0) * 100.0, 1e-6);

    /* 2. Best Fit: P0->3(300), P1->1(500), P2->2(200), P3->4(600) */
    ASSERT_EQ(mem_allocate_best_fit(parts, 5, procs, 4, &res), OS_OK);
    ASSERT_EQ(pres[0].allocated_partition, 3);
    ASSERT_EQ(pres[1].allocated_partition, 1);
    ASSERT_EQ(pres[2].allocated_partition, 2);
    ASSERT_EQ(pres[3].allocated_partition, 4);
    ASSERT_EQ(res.summary.allocated_count, 4);
    ASSERT_EQ(res.summary.unallocated_count, 0);
    ASSERT_EQ(res.summary.total_internal_fragmentation, 433);
    ASSERT_EQ(res.summary.total_allocated_partition_memory, 1600);
    ASSERT_EQ(res.summary.total_used_memory, 1167);
    ASSERT_NEAR(res.summary.memory_utilization, (1167.0 / 1700.0) * 100.0, 1e-6);

    /* 3. Worst Fit: P0->4(600), P1->1(500), P2->3(300), P3->unalloc */
    ASSERT_EQ(mem_allocate_worst_fit(parts, 5, procs, 4, &res), OS_OK);
    ASSERT_EQ(pres[0].allocated_partition, 4);
    ASSERT_EQ(pres[0].internal_fragmentation, 388);
    ASSERT_EQ(pres[1].allocated_partition, 1);
    ASSERT_EQ(pres[1].internal_fragmentation, 83);
    ASSERT_EQ(pres[2].allocated_partition, 3);
    ASSERT_EQ(pres[2].internal_fragmentation, 188);
    ASSERT_EQ(pres[3].allocated_partition, -1);
    ASSERT_EQ(res.summary.allocated_count, 3);
    ASSERT_EQ(res.summary.unallocated_count, 1);
    ASSERT_EQ(res.summary.total_internal_fragmentation, 659);
}

static void test_tie_breaking_lowest_partition_index(void) {
    int32_t parts[] = {300, 300, 300};
    int32_t procs[] = {100, 200};
    MemoryProcessResult pres[2];
    MemoryPartitionState pstate[3];
    MemoryResult res = {.processes = pres, .partitions = pstate};

    ASSERT_EQ(mem_allocate_best_fit(parts, 3, procs, 2, &res), OS_OK);
    ASSERT_EQ(pres[0].allocated_partition, 0);
    ASSERT_EQ(pres[1].allocated_partition, 1);

    ASSERT_EQ(mem_allocate_worst_fit(parts, 3, procs, 2, &res), OS_OK);
    ASSERT_EQ(pres[0].allocated_partition, 0);
    ASSERT_EQ(pres[1].allocated_partition, 1);
}

static void test_memory_validation_errors(void) {
    int32_t parts[] = {100};
    int32_t bad_part[] = {0};
    int32_t procs[] = {50};
    int32_t bad_proc[] = {-10};
    MemoryProcessResult pres[1];
    MemoryPartitionState pstate[1];
    MemoryResult res = {.processes = pres, .partitions = pstate};

    ASSERT_EQ(mem_allocate_first_fit(NULL, 1, procs, 1, &res), OS_ERR_INVALID_ARG);
    ASSERT_EQ(mem_allocate_first_fit(parts, 0, procs, 1, &res), OS_ERR_EMPTY_INPUT);
    ASSERT_EQ(mem_allocate_first_fit(parts, 1, procs, 0, &res), OS_ERR_EMPTY_INPUT);
    ASSERT_EQ(mem_allocate_first_fit(bad_part, 1, procs, 1, &res), OS_ERR_INVALID_VALUE);
    ASSERT_EQ(mem_allocate_first_fit(parts, 1, bad_proc, 1, &res), OS_ERR_INVALID_VALUE);
    ASSERT_EQ(mem_allocate_dispatch((MemoryAlgorithm)9, parts, 1, procs, 1, &res), OS_ERR_INVALID_ARG);
}

int main(void) {
    printf("Running Memory Management unit tests...\n");
    RUN_TEST(test_exact_fit_single_partition);
    RUN_TEST(test_oversized_process_fails_gracefully);
    RUN_TEST(test_classic_silberschatz_dataset_all_three);
    RUN_TEST(test_tie_breaking_lowest_partition_index);
    RUN_TEST(test_memory_validation_errors);
    TEST_SUMMARY("MEMORY");
}
