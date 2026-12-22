#ifndef OS_LAB_PAGE_REPLACEMENT_H
#define OS_LAB_PAGE_REPLACEMENT_H

#include "common.h"

#ifdef __cplusplus
extern "C" {
#endif

typedef enum PagingAlgorithm {
    PAGING_ALGO_FIFO    = 0,
    PAGING_ALGO_LRU     = 1,
    PAGING_ALGO_OPTIMAL = 2
} PagingAlgorithm;

typedef struct PagingStep {
    int32_t page_id;
    int32_t is_hit;            /* 1 = hit, 0 = fault */
    int32_t replaced_page;     /* -1 if hit or loaded into an empty frame */
    int32_t target_frame;      /* 0..num_frames-1 */
    int32_t cumulative_hits;
    int32_t cumulative_faults;
} PagingStep;

typedef struct PagingSummary {
    int32_t total_references;
    int32_t page_hits;
    int32_t page_faults;
    double  hit_ratio;   /* page_hits / total_references */
    double  fault_ratio; /* page_faults / total_references */
} PagingSummary;

typedef struct PagingResult {
    PagingStep*   steps;          /* Caller-allocated, length >= steps_capacity */
    int32_t*      frames_matrix;  /* Caller-allocated, length >= steps_capacity * num_frames */
    int32_t       steps_capacity; /* Must be >= num_refs */
    int32_t       step_count;     /* Output: number of steps written */
    PagingSummary summary;
} PagingResult;

OsStatus paging_validate_inputs(
    const int32_t* refs,
    int32_t num_refs,
    int32_t num_frames,
    const PagingResult* out
);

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
);

void paging_finalize_summary(
    int32_t num_refs,
    int32_t hits,
    int32_t faults,
    PagingResult* out
);

OsStatus paging_simulate_fifo(
    const int32_t* refs,
    int32_t num_refs,
    int32_t num_frames,
    PagingResult* out
);

OsStatus paging_simulate_lru(
    const int32_t* refs,
    int32_t num_refs,
    int32_t num_frames,
    PagingResult* out
);

OsStatus paging_simulate_optimal(
    const int32_t* refs,
    int32_t num_refs,
    int32_t num_frames,
    PagingResult* out
);

OsStatus paging_simulate_dispatch(
    PagingAlgorithm algo,
    const int32_t* refs,
    int32_t num_refs,
    int32_t num_frames,
    PagingResult* out
);

#ifdef __cplusplus
}
#endif

#endif /* OS_LAB_PAGE_REPLACEMENT_H */
