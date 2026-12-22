#include "cpu_scheduling.h"
#include "test_common.h"

static void verify_no_zero_segments(const CpuResult* res) {
    for (int32_t i = 0; i < res->segment_count; ++i) {
        ASSERT_TRUE(res->segments[i].end_time > res->segments[i].start_time);
        if (i > 0) {
            ASSERT_EQ(res->segments[i].start_time, res->segments[i - 1].end_time);
        }
    }
}

static void test_fcfs_single_process_with_initial_idle(void) {
    CpuProcessInput procs[] = {{1, 5, 4, 1}};
    CpuProcessResult pres[1];
    CpuGanttSegment segs[8];
    CpuResult res = {.processes = pres, .segments = segs, .segment_capacity = 8};

    ASSERT_EQ(cpu_schedule_fcfs(procs, 1, &res), OS_OK);
    verify_no_zero_segments(&res);
    ASSERT_EQ(res.segment_count, 2);
    ASSERT_EQ(segs[0].pid, -1);
    ASSERT_EQ(segs[0].start_time, 0);
    ASSERT_EQ(segs[0].end_time, 5);
    ASSERT_EQ(segs[1].pid, 1);
    ASSERT_EQ(segs[1].start_time, 5);
    ASSERT_EQ(segs[1].end_time, 9);

    ASSERT_EQ(pres[0].completion_time, 9);
    ASSERT_EQ(pres[0].turnaround_time, 4);
    ASSERT_EQ(pres[0].waiting_time, 0);
    ASSERT_EQ(pres[0].response_time, 0);
    ASSERT_NEAR(res.summary.cpu_utilization, (4.0 / 9.0) * 100.0, 1e-6);
    ASSERT_NEAR(res.summary.throughput, 1.0 / 9.0, 1e-6);
}

static void test_fcfs_out_of_order_and_idle_gap(void) {
    CpuProcessInput procs[] = {
        {2, 6, 3, 2},
        {1, 0, 2, 1},
        {3, 6, 4, 3}
    };
    CpuProcessResult pres[3];
    CpuGanttSegment segs[16];
    CpuResult res = {.processes = pres, .segments = segs, .segment_capacity = 16};

    ASSERT_EQ(cpu_schedule_fcfs(procs, 3, &res), OS_OK);
    verify_no_zero_segments(&res);
    ASSERT_EQ(res.segment_count, 4);
    /* P1 [0,2], IDLE [2,6], P2 [6,9], P3 [9,13] */
    ASSERT_EQ(segs[0].pid, 1);
    ASSERT_EQ(segs[1].pid, -1);
    ASSERT_EQ(segs[1].start_time, 2);
    ASSERT_EQ(segs[1].end_time, 6);
    ASSERT_EQ(segs[2].pid, 2);
    ASSERT_EQ(segs[3].pid, 3);

    /* Results aligned to input order: index 0 is P2, index 1 is P1, index 2 is P3 */
    ASSERT_EQ(pres[0].completion_time, 9);
    ASSERT_EQ(pres[0].waiting_time, 0);
    ASSERT_EQ(pres[1].completion_time, 2);
    ASSERT_EQ(pres[2].completion_time, 13);
    ASSERT_EQ(pres[2].waiting_time, 3);
    ASSERT_EQ(res.summary.makespan, 13);
    ASSERT_EQ(res.summary.total_busy_time, 9);
    ASSERT_NEAR(res.summary.avg_waiting_time, 1.0, 1e-6);
}

static void test_sjf_non_preemptive_and_tie_break(void) {
    /*
     * P1: AT=0, BT=7
     * P2: AT=2, BT=4
     * P3: AT=4, BT=1
     * P4: AT=5, BT=4
     * Order: P1[0,7] -> ready at t=7: P2(BT=4,AT=2), P3(BT=1,AT=4), P4(BT=4,AT=5)
     * -> P3[7,8] -> tie P2 vs P4 (BT=4), P2 has earlier AT -> P2[8,12] -> P4[12,16]
     */
    CpuProcessInput procs[] = {
        {1, 0, 7, 1},
        {2, 2, 4, 1},
        {3, 4, 1, 1},
        {4, 5, 4, 1}
    };
    CpuProcessResult pres[4];
    CpuGanttSegment segs[16];
    CpuResult res = {.processes = pres, .segments = segs, .segment_capacity = 16};

    ASSERT_EQ(cpu_schedule_sjf(procs, 4, &res), OS_OK);
    verify_no_zero_segments(&res);
    ASSERT_EQ(res.segment_count, 4);
    ASSERT_EQ(segs[0].pid, 1);
    ASSERT_EQ(segs[1].pid, 3);
    ASSERT_EQ(segs[2].pid, 2);
    ASSERT_EQ(segs[3].pid, 4);

    /* WT: P1=0, P2=6, P3=3, P4=7 -> Avg WT = 4.0 */
    ASSERT_EQ(pres[0].waiting_time, 0);
    ASSERT_EQ(pres[1].waiting_time, 6);
    ASSERT_EQ(pres[2].waiting_time, 3);
    ASSERT_EQ(pres[3].waiting_time, 7);
    ASSERT_NEAR(res.summary.avg_waiting_time, 4.0, 1e-6);
    ASSERT_NEAR(res.summary.avg_turnaround_time, 8.0, 1e-6);
    ASSERT_NEAR(res.summary.cpu_utilization, 100.0, 1e-6);
}

static void test_priority_non_preemptive_smaller_is_higher(void) {
    /*
     * P1: AT=0, BT=4, PR=2
     * P2: AT=1, BT=3, PR=1 (higher priority than P3 and P4)
     * P3: AT=1, BT=2, PR=1 (tie with P2 -> earlier input index P2 wins)
     * P4: AT=2, BT=5, PR=3
     * Order: P1[0,4] -> P2[4,7] -> P3[7,9] -> P4[9,14]
     */
    CpuProcessInput procs[] = {
        {1, 0, 4, 2},
        {2, 1, 3, 1},
        {3, 1, 2, 1},
        {4, 2, 5, 3}
    };
    CpuProcessResult pres[4];
    CpuGanttSegment segs[16];
    CpuResult res = {.processes = pres, .segments = segs, .segment_capacity = 16};

    ASSERT_EQ(cpu_schedule_priority(procs, 4, &res), OS_OK);
    verify_no_zero_segments(&res);
    ASSERT_EQ(segs[0].pid, 1);
    ASSERT_EQ(segs[1].pid, 2);
    ASSERT_EQ(segs[2].pid, 3);
    ASSERT_EQ(segs[3].pid, 4);

    ASSERT_EQ(pres[0].completion_time, 4);
    ASSERT_EQ(pres[1].completion_time, 7);
    ASSERT_EQ(pres[2].completion_time, 9);
    ASSERT_EQ(pres[3].completion_time, 14);
    ASSERT_EQ(pres[1].response_time, 3);
    ASSERT_EQ(pres[2].response_time, 6);
}

static void test_round_robin_arrival_at_quantum_boundary(void) {
    /*
     * P1: AT=0, BT=5
     * P2: AT=1, BT=3
     * P3: AT=2, BT=1
     * Q = 2
     * Expected trace:
     *   [0,2] P1 (P2, P3 arrive <=2 BEFORE P1 re-queues -> Q=[P2, P3, P1])
     *   [2,4] P2 (re-queues -> Q=[P3, P1, P2])
     *   [4,5] P3 (done: CT=5, TAT=3, WT=2, RT=2)
     *   [5,7] P1 (re-queues -> Q=[P2, P1])
     *   [7,8] P2 (done: CT=8, TAT=7, WT=4, RT=1)
     *   [8,9] P1 (done: CT=9, TAT=9, WT=4, RT=0)
     */
    CpuProcessInput procs[] = {
        {1, 0, 5, 1},
        {2, 1, 3, 1},
        {3, 2, 1, 1}
    };
    CpuProcessResult pres[3];
    CpuGanttSegment segs[32];
    CpuResult res = {.processes = pres, .segments = segs, .segment_capacity = 32};

    ASSERT_EQ(cpu_schedule_round_robin(procs, 3, 2, &res), OS_OK);
    verify_no_zero_segments(&res);
    ASSERT_EQ(res.segment_count, 6);
    ASSERT_EQ(segs[0].pid, 1);
    ASSERT_EQ(segs[1].pid, 2);
    ASSERT_EQ(segs[2].pid, 3);
    ASSERT_EQ(segs[3].pid, 1);
    ASSERT_EQ(segs[4].pid, 2);
    ASSERT_EQ(segs[5].pid, 1);

    ASSERT_EQ(pres[0].completion_time, 9);
    ASSERT_EQ(pres[0].waiting_time, 4);
    ASSERT_EQ(pres[0].response_time, 0);

    ASSERT_EQ(pres[1].completion_time, 8);
    ASSERT_EQ(pres[1].waiting_time, 4);
    ASSERT_EQ(pres[1].response_time, 1);

    ASSERT_EQ(pres[2].completion_time, 5);
    ASSERT_EQ(pres[2].waiting_time, 2);
    ASSERT_EQ(pres[2].response_time, 2);

    ASSERT_NEAR(res.summary.avg_waiting_time, 10.0 / 3.0, 1e-6);
    ASSERT_NEAR(res.summary.avg_turnaround_time, 19.0 / 3.0, 1e-6);
    ASSERT_NEAR(res.summary.avg_response_time, 1.0, 1e-6);
}

static void test_round_robin_idle_gap_and_capacity_error(void) {
    CpuProcessInput procs[] = {
        {1, 0, 3, 1},
        {2, 10, 4, 1}
    };
    CpuProcessResult pres[2];
    CpuGanttSegment segs[16];
    CpuResult res = {.processes = pres, .segments = segs, .segment_capacity = 16};

    ASSERT_EQ(cpu_schedule_round_robin(procs, 2, 2, &res), OS_OK);
    verify_no_zero_segments(&res);
    /* [0,2] P1, [2,3] P1, [3,10] IDLE, [10,12] P2, [12,14] P2 */
    ASSERT_EQ(res.segment_count, 5);
    ASSERT_EQ(segs[2].pid, -1);
    ASSERT_EQ(segs[2].start_time, 3);
    ASSERT_EQ(segs[2].end_time, 10);
    ASSERT_EQ(res.summary.makespan, 14);
    ASSERT_NEAR(res.summary.cpu_utilization, 50.0, 1e-6);

    /* Insufficient segment buffer capacity must return OS_ERR_CAPACITY cleanly */
    CpuGanttSegment tiny[2];
    CpuResult small_res = {.processes = pres, .segments = tiny, .segment_capacity = 2};
    ASSERT_EQ(cpu_schedule_round_robin(procs, 2, 2, &small_res), OS_ERR_CAPACITY);
}

static void test_cpu_validation_errors(void) {
    CpuProcessInput valid[] = {{1, 0, 5, 1}};
    CpuProcessInput zero_bt[] = {{1, 0, 0, 1}};
    CpuProcessInput neg_at[] = {{1, -1, 5, 1}};
    CpuProcessInput dup_pid[] = {{1, 0, 5, 1}, {1, 2, 3, 2}};
    CpuProcessResult pres[2];
    CpuGanttSegment segs[8];
    CpuResult res = {.processes = pres, .segments = segs, .segment_capacity = 8};

    ASSERT_EQ(cpu_schedule_fcfs(NULL, 1, &res), OS_ERR_INVALID_ARG);
    ASSERT_EQ(cpu_schedule_fcfs(valid, 0, &res), OS_ERR_EMPTY_INPUT);
    ASSERT_EQ(cpu_schedule_fcfs(zero_bt, 1, &res), OS_ERR_INVALID_VALUE);
    ASSERT_EQ(cpu_schedule_fcfs(neg_at, 1, &res), OS_ERR_INVALID_VALUE);
    ASSERT_EQ(cpu_schedule_fcfs(dup_pid, 2, &res), OS_ERR_INVALID_VALUE);
    ASSERT_EQ(cpu_schedule_round_robin(valid, 1, 0, &res), OS_ERR_INVALID_VALUE);
    ASSERT_EQ(cpu_schedule_dispatch((CpuAlgorithm)99, valid, 1, 2, &res), OS_ERR_INVALID_ARG);
}

int main(void) {
    printf("Running CPU Scheduling unit tests...\n");
    RUN_TEST(test_fcfs_single_process_with_initial_idle);
    RUN_TEST(test_fcfs_out_of_order_and_idle_gap);
    RUN_TEST(test_sjf_non_preemptive_and_tie_break);
    RUN_TEST(test_priority_non_preemptive_smaller_is_higher);
    RUN_TEST(test_round_robin_arrival_at_quantum_boundary);
    RUN_TEST(test_round_robin_idle_gap_and_capacity_error);
    RUN_TEST(test_cpu_validation_errors);
    TEST_SUMMARY("CPU");
}
