#ifndef OS_LAB_CPU_SCHEDULING_H
#define OS_LAB_CPU_SCHEDULING_H

#include "common.h"

#ifdef __cplusplus
extern "C" {
#endif

/*
 * Priority convention:
 *   Smaller priority number = higher priority (e.g., priority 1 outranks 3).
 *
 * Simulation interval:
 *   Clock begins at t = 0. If no process is ready at t, an IDLE segment
 *   (pid = -1, process_index = -1) is emitted until the next arrival time.
 *   makespan = max(completion_time).
 */

typedef enum CpuAlgorithm {
    CPU_ALGO_FCFS     = 0,
    CPU_ALGO_SJF      = 1,
    CPU_ALGO_PRIORITY = 2,
    CPU_ALGO_RR       = 3
} CpuAlgorithm;

typedef struct CpuProcessInput {
    int32_t pid;
    int32_t arrival_time;
    int32_t burst_time;
    int32_t priority;
} CpuProcessInput;

typedef struct CpuProcessResult {
    int32_t pid;
    int32_t completion_time;
    int32_t turnaround_time;
    int32_t waiting_time;
    int32_t response_time;
    int32_t first_start_time;
} CpuProcessResult;

typedef struct CpuGanttSegment {
    int32_t pid;           /* -1 for CPU IDLE */
    int32_t process_index; /* -1 for CPU IDLE, otherwise 0..n-1 index into input array */
    int32_t start_time;
    int32_t end_time;
} CpuGanttSegment;

typedef struct CpuSummary {
    double  avg_turnaround_time;
    double  avg_waiting_time;
    double  avg_response_time;
    double  cpu_utilization;
    double  throughput;
    int64_t total_busy_time;
    int64_t makespan;
} CpuSummary;

typedef struct CpuResult {
    CpuProcessResult* processes;        /* Caller-allocated, length >= n */
    CpuGanttSegment*  segments;         /* Caller-allocated, length >= segment_capacity */
    int32_t           segment_capacity; /* Max segments writable into segments */
    int32_t           segment_count;    /* Output: number of segments written */
    CpuSummary        summary;
} CpuResult;

OsStatus cpu_validate_inputs(
    const CpuProcessInput* inputs,
    int32_t n,
    int32_t quantum,
    int require_quantum,
    const CpuResult* out
);

OsStatus cpu_schedule_fcfs(const CpuProcessInput* inputs, int32_t n, CpuResult* out);
OsStatus cpu_schedule_sjf(const CpuProcessInput* inputs, int32_t n, CpuResult* out);
OsStatus cpu_schedule_priority(const CpuProcessInput* inputs, int32_t n, CpuResult* out);
OsStatus cpu_schedule_round_robin(
    const CpuProcessInput* inputs,
    int32_t n,
    int32_t quantum,
    CpuResult* out
);

OsStatus cpu_schedule_dispatch(
    CpuAlgorithm algo,
    const CpuProcessInput* inputs,
    int32_t n,
    int32_t quantum,
    CpuResult* out
);

/* Internal helpers shared by CPU scheduling implementations */
OsStatus cpu_emit_segment(
    CpuResult* out,
    int32_t pid,
    int32_t process_index,
    int32_t start_time,
    int32_t end_time
);

void cpu_compute_summary(
    const CpuProcessInput* inputs,
    int32_t n,
    int64_t makespan,
    CpuResult* out
);

#ifdef __cplusplus
}
#endif

#endif /* OS_LAB_CPU_SCHEDULING_H */
