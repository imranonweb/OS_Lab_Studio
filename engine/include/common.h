#ifndef OS_LAB_COMMON_H
#define OS_LAB_COMMON_H

#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/* Safe upper bounds shared across native C engine and WASM ABI */
#define OS_MAX_PROCESSES       64
#define OS_MAX_ARRIVAL_TIME    10000
#define OS_MAX_BURST_TIME      1000
#define OS_MAX_PRIORITY        1000
#define OS_MAX_QUANTUM         1000
#define OS_MAX_GANTT_SEGMENTS  4096

#define OS_MAX_PARTITIONS      64
#define OS_MAX_MEM_PROCESSES   64
#define OS_MAX_MEM_SIZE        1048576

#define OS_MAX_PAGE_REFS       256
#define OS_MAX_PAGE_ID         9999
#define OS_MAX_FRAMES          16

typedef enum OsStatus {
    OS_OK                 =  0,
    OS_ERR_INVALID_ARG    = -1,
    OS_ERR_EMPTY_INPUT    = -2,
    OS_ERR_INVALID_VALUE  = -3,
    OS_ERR_LIMIT_EXCEEDED = -4,
    OS_ERR_CAPACITY       = -5,
    OS_ERR_OUT_OF_MEMORY  = -6
} OsStatus;

const char* os_status_message(OsStatus status);

#ifdef __cplusplus
}
#endif

#endif /* OS_LAB_COMMON_H */
