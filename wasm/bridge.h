#ifndef OS_LAB_WASM_BRIDGE_H
#define OS_LAB_WASM_BRIDGE_H

#include <stdint.h>

#ifdef __EMSCRIPTEN__
#include <emscripten.h>
#define OS_WASM_EXPORT EMSCRIPTEN_KEEPALIVE
#else
#define OS_WASM_EXPORT
#endif

#ifdef __cplusplus
extern "C" {
#endif

#define OS_WASM_ABI_VERSION 100

/* Field strides for flat typed-array ABI */
#define OS_CPU_PROC_STRIDE     6  /* pid, ct, tat, wt, rt, first_start */
#define OS_CPU_SUMMARY_LEN     7  /* avg_tat, avg_wt, avg_rt, cpu_util, throughput, total_busy, makespan */
#define OS_CPU_SEG_STRIDE      4  /* pid, process_index, start_time, end_time */

#define OS_MEM_PROC_STRIDE     3  /* allocated_partition, internal_frag, partitions_scanned */
#define OS_MEM_PART_STRIDE     3  /* allocated_process, used_size, internal_frag */
#define OS_MEM_SUMMARY_LEN     7  /* alloc_cnt, unalloc_cnt, total_mem, alloc_part_mem, used_mem, frag, util */

#define OS_PAGING_STEP_STRIDE  6  /* page_id, is_hit, replaced_page, target_frame, cum_hits, cum_faults */
#define OS_PAGING_SUMMARY_LEN  5  /* total_refs, page_hits, page_faults, hit_ratio, fault_ratio */

OS_WASM_EXPORT int32_t os_wasm_abi_version(void);

OS_WASM_EXPORT int32_t os_wasm_run_cpu(
    int32_t algo_id,
    int32_t quantum,
    int32_t n,
    const int32_t* pids,
    const int32_t* arrivals,
    const int32_t* bursts,
    const int32_t* priorities,
    int32_t* out_metrics_i32,
    double* out_summary_f64,
    int32_t* out_segments_i32,
    int32_t seg_cap,
    int32_t* out_seg_count
);

OS_WASM_EXPORT int32_t os_wasm_run_memory(
    int32_t algo_id,
    int32_t num_parts,
    const int32_t* part_sizes,
    int32_t num_procs,
    const int32_t* proc_sizes,
    int32_t* out_proc_alloc_i32,
    int32_t* out_part_state_i32,
    double* out_summary_f64
);

OS_WASM_EXPORT int32_t os_wasm_run_paging(
    int32_t algo_id,
    int32_t num_frames,
    int32_t num_refs,
    const int32_t* refs,
    int32_t* out_steps_i32,
    int32_t* out_frames_i32,
    int32_t steps_cap,
    double* out_summary_f64
);

#ifdef __cplusplus
}
#endif

#endif /* OS_LAB_WASM_BRIDGE_H */
