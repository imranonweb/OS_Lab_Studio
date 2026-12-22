#include "page_replacement.h"

#include <limits.h>

/*
 * Optimal (Belady's MIN) Page Replacement.
 * Evicts the resident page whose next reference is farthest in the future
 * (or INT32_MAX if never referenced again). Ties among never-referenced pages
 * break deterministically by oldest load order (FIFO).
 */
OsStatus paging_simulate_optimal(
    const int32_t* refs,
    int32_t num_refs,
    int32_t num_frames,
    PagingResult* out
) {
    OsStatus status = paging_validate_inputs(refs, num_refs, num_frames, out);
    if (status != OS_OK) {
        return status;
    }

    int32_t frames[OS_MAX_FRAMES];
    int32_t loaded_at[OS_MAX_FRAMES];
    for (int32_t f = 0; f < num_frames; ++f) {
        frames[f] = -1;
        loaded_at[f] = -1;
    }

    int32_t hits = 0;
    int32_t faults = 0;

    for (int32_t s = 0; s < num_refs; ++s) {
        int32_t page = refs[s];
        int32_t hit_frame = -1;

        for (int32_t f = 0; f < num_frames; ++f) {
            if (frames[f] == page) {
                hit_frame = f;
                break;
            }
        }

        if (hit_frame >= 0) {
            hits++;
            paging_record_step(out, s, num_frames, page, 1, -1, hit_frame, hits, faults, frames);
            continue;
        }

        faults++;
        int32_t empty_frame = -1;
        for (int32_t f = 0; f < num_frames; ++f) {
            if (frames[f] < 0) {
                empty_frame = f;
                break;
            }
        }

        if (empty_frame >= 0) {
            frames[empty_frame] = page;
            loaded_at[empty_frame] = s;
            paging_record_step(out, s, num_frames, page, 0, -1, empty_frame, hits, faults, frames);
        } else {
            int32_t victim = 0;
            int32_t farthest_next = -1;

            for (int32_t f = 0; f < num_frames; ++f) {
                int32_t next_use = INT32_MAX;
                for (int32_t k = s + 1; k < num_refs; ++k) {
                    if (refs[k] == frames[f]) {
                        next_use = k;
                        break;
                    }
                }
                if (next_use > farthest_next ||
                    (next_use == farthest_next && loaded_at[f] < loaded_at[victim])) {
                    farthest_next = next_use;
                    victim = f;
                }
            }

            int32_t replaced = frames[victim];
            frames[victim] = page;
            loaded_at[victim] = s;
            paging_record_step(out, s, num_frames, page, 0, replaced, victim, hits, faults, frames);
        }
    }

    paging_finalize_summary(num_refs, hits, faults, out);
    return OS_OK;
}
