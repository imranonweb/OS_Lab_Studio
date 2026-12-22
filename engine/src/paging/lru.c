#include "page_replacement.h"

OsStatus paging_simulate_lru(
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
    int32_t last_used[OS_MAX_FRAMES];
    for (int32_t f = 0; f < num_frames; ++f) {
        frames[f] = -1;
        last_used[f] = -1;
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
            last_used[hit_frame] = s;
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
            last_used[empty_frame] = s;
            paging_record_step(out, s, num_frames, page, 0, -1, empty_frame, hits, faults, frames);
        } else {
            int32_t victim = 0;
            for (int32_t f = 1; f < num_frames; ++f) {
                if (last_used[f] < last_used[victim]) {
                    victim = f;
                }
            }
            int32_t replaced = frames[victim];
            frames[victim] = page;
            last_used[victim] = s;
            paging_record_step(out, s, num_frames, page, 0, replaced, victim, hits, faults, frames);
        }
    }

    paging_finalize_summary(num_refs, hits, faults, out);
    return OS_OK;
}
