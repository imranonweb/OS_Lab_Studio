#include "page_replacement.h"
#include "test_common.h"

static void test_classic_silberschatz_reference_string(void) {
    int32_t refs[] = {7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1};
    const int32_t n = 20;
    const int32_t frames = 3;
    PagingStep steps[20];
    int32_t matrix[20 * 3];
    PagingResult res = {.steps = steps, .frames_matrix = matrix, .steps_capacity = 20};

    /* FIFO: 15 faults, 5 hits */
    ASSERT_EQ(paging_simulate_fifo(refs, n, frames, &res), OS_OK);
    ASSERT_EQ(res.step_count, 20);
    ASSERT_EQ(res.summary.page_faults, 15);
    ASSERT_EQ(res.summary.page_hits, 5);
    ASSERT_NEAR(res.summary.fault_ratio, 0.75, 1e-6);
    ASSERT_NEAR(res.summary.hit_ratio, 0.25, 1e-6);
    /* Step 3 (ref=2): evicts page 7 from frame 0 */
    ASSERT_EQ(steps[3].is_hit, 0);
    ASSERT_EQ(steps[3].replaced_page, 7);
    ASSERT_EQ(steps[3].target_frame, 0);
    ASSERT_EQ(matrix[3 * 3 + 0], 2);
    ASSERT_EQ(matrix[3 * 3 + 1], 0);
    ASSERT_EQ(matrix[3 * 3 + 2], 1);

    /* LRU: 12 faults, 8 hits */
    ASSERT_EQ(paging_simulate_lru(refs, n, frames, &res), OS_OK);
    ASSERT_EQ(res.summary.page_faults, 12);
    ASSERT_EQ(res.summary.page_hits, 8);
    ASSERT_NEAR(res.summary.hit_ratio, 0.40, 1e-6);
    /* Step 5 (ref=3): frames were [2,0,1], 0 hit at step 4, 2 at step 3 -> LRU is 1 in frame 2 */
    ASSERT_EQ(steps[5].is_hit, 0);
    ASSERT_EQ(steps[5].replaced_page, 1);
    ASSERT_EQ(steps[5].target_frame, 2);

    /* Optimal: 9 faults, 11 hits */
    ASSERT_EQ(paging_simulate_optimal(refs, n, frames, &res), OS_OK);
    ASSERT_EQ(res.summary.page_faults, 9);
    ASSERT_EQ(res.summary.page_hits, 11);
    ASSERT_NEAR(res.summary.hit_ratio, 0.55, 1e-6);
    /* Step 3 (ref=2): next uses for 7(idx 17), 0(idx 4), 1(idx 13) -> evicts 7 */
    ASSERT_EQ(steps[3].replaced_page, 7);
    ASSERT_EQ(steps[3].target_frame, 0);
}

static void test_beladys_anomaly_in_fifo(void) {
    int32_t refs[] = {1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5};
    PagingStep steps[12];
    int32_t matrix[12 * 4];
    PagingResult res = {.steps = steps, .frames_matrix = matrix, .steps_capacity = 12};

    ASSERT_EQ(paging_simulate_fifo(refs, 12, 3, &res), OS_OK);
    ASSERT_EQ(res.summary.page_faults, 9);

    ASSERT_EQ(paging_simulate_fifo(refs, 12, 4, &res), OS_OK);
    ASSERT_EQ(res.summary.page_faults, 10);
}

static void test_single_frame_repeated_and_unique(void) {
    int32_t repeated[] = {5, 5, 5, 5};
    int32_t unique[] = {1, 2, 3, 4, 5};
    PagingStep steps[8];
    int32_t matrix[8 * 3];
    PagingResult res = {.steps = steps, .frames_matrix = matrix, .steps_capacity = 8};

    ASSERT_EQ(paging_simulate_lru(repeated, 4, 1, &res), OS_OK);
    ASSERT_EQ(res.summary.page_faults, 1);
    ASSERT_EQ(res.summary.page_hits, 3);
    ASSERT_EQ(steps[0].replaced_page, -1);
    ASSERT_EQ(steps[1].is_hit, 1);

    ASSERT_EQ(paging_simulate_optimal(unique, 5, 3, &res), OS_OK);
    ASSERT_EQ(res.summary.page_faults, 5);
    ASSERT_EQ(res.summary.page_hits, 0);
    /* Ties among never-used-again pages break deterministically by oldest load (FIFO) */
    ASSERT_EQ(steps[3].replaced_page, 1);
    ASSERT_EQ(steps[4].replaced_page, 2);
}

static void test_paging_validation_errors(void) {
    int32_t valid[] = {1, 2, 3};
    int32_t neg[] = {1, -2, 3};
    PagingStep steps[4];
    int32_t matrix[4 * 4];
    PagingResult res = {.steps = steps, .frames_matrix = matrix, .steps_capacity = 4};
    PagingResult small_res = {.steps = steps, .frames_matrix = matrix, .steps_capacity = 2};

    ASSERT_EQ(paging_simulate_fifo(NULL, 3, 3, &res), OS_ERR_INVALID_ARG);
    ASSERT_EQ(paging_simulate_fifo(valid, 0, 3, &res), OS_ERR_EMPTY_INPUT);
    ASSERT_EQ(paging_simulate_fifo(valid, 3, 0, &res), OS_ERR_INVALID_VALUE);
    ASSERT_EQ(paging_simulate_fifo(valid, 3, OS_MAX_FRAMES + 1, &res), OS_ERR_INVALID_VALUE);
    ASSERT_EQ(paging_simulate_fifo(neg, 3, 3, &res), OS_ERR_INVALID_VALUE);
    ASSERT_EQ(paging_simulate_fifo(valid, 3, 3, &small_res), OS_ERR_CAPACITY);
    ASSERT_EQ(paging_simulate_dispatch((PagingAlgorithm)9, valid, 3, 3, &res), OS_ERR_INVALID_ARG);
}

int main(void) {
    printf("Running Page Replacement unit tests...\n");
    RUN_TEST(test_classic_silberschatz_reference_string);
    RUN_TEST(test_beladys_anomaly_in_fifo);
    RUN_TEST(test_single_frame_repeated_and_unique);
    RUN_TEST(test_paging_validation_errors);
    TEST_SUMMARY("PAGING");
}
