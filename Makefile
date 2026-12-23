ifeq ($(origin CC),default)
CC := gcc
endif
CFLAGS := -std=c11 -Wall -Wextra -Werror -O2 -Iengine/include
BUILD_DIR := build/native
GOLDEN_FILE := $(BUILD_DIR)/golden_parity.json

ENGINE_SRCS := \
	engine/src/common/common.c \
	engine/src/cpu/fcfs.c \
	engine/src/cpu/sjf.c \
	engine/src/cpu/priority.c \
	engine/src/cpu/round_robin.c \
	engine/src/memory/first_fit.c \
	engine/src/memory/best_fit.c \
	engine/src/memory/worst_fit.c \
	engine/src/paging/fifo.c \
	engine/src/paging/lru.c \
	engine/src/paging/optimal.c

ifeq ($(OS),Windows_NT)
	EXE := .exe
	LDFLAGS :=
	MKDIR_BUILD = node -e "require('fs').mkdirSync('$(BUILD_DIR)', { recursive: true })"
	RM_BUILD = node -e "require('fs').rmSync('$(BUILD_DIR)', { recursive: true, force: true })"
	RUN_PREFIX :=
else
	EXE :=
	LDFLAGS := -lm
	MKDIR_BUILD = mkdir -p $(BUILD_DIR)
	RM_BUILD = rm -rf $(BUILD_DIR)
	RUN_PREFIX := ./
endif

.PHONY: all test golden clean

all: $(BUILD_DIR)/test_cpu$(EXE) $(BUILD_DIR)/test_memory$(EXE) $(BUILD_DIR)/test_paging$(EXE) $(BUILD_DIR)/dump_parity$(EXE)

$(BUILD_DIR):
	@$(MKDIR_BUILD)

$(BUILD_DIR)/test_cpu$(EXE): $(ENGINE_SRCS) engine/tests/test_cpu.c | $(BUILD_DIR)
	$(CC) $(CFLAGS) $(ENGINE_SRCS) engine/tests/test_cpu.c -o $@ $(LDFLAGS)

$(BUILD_DIR)/test_memory$(EXE): $(ENGINE_SRCS) engine/tests/test_memory.c | $(BUILD_DIR)
	$(CC) $(CFLAGS) $(ENGINE_SRCS) engine/tests/test_memory.c -o $@ $(LDFLAGS)

$(BUILD_DIR)/test_paging$(EXE): $(ENGINE_SRCS) engine/tests/test_paging.c | $(BUILD_DIR)
	$(CC) $(CFLAGS) $(ENGINE_SRCS) engine/tests/test_paging.c -o $@ $(LDFLAGS)

$(BUILD_DIR)/dump_parity$(EXE): $(ENGINE_SRCS) engine/tests/dump_parity.c | $(BUILD_DIR)
	$(CC) $(CFLAGS) $(ENGINE_SRCS) engine/tests/dump_parity.c -o $@ $(LDFLAGS)

$(GOLDEN_FILE): $(BUILD_DIR)/dump_parity$(EXE)
	$(RUN_PREFIX)$(BUILD_DIR)/dump_parity$(EXE) $(GOLDEN_FILE)

golden: $(GOLDEN_FILE)

test: all golden
	$(RUN_PREFIX)$(BUILD_DIR)/test_cpu$(EXE)
	$(RUN_PREFIX)$(BUILD_DIR)/test_memory$(EXE)
	$(RUN_PREFIX)$(BUILD_DIR)/test_paging$(EXE)

clean:
	@$(RM_BUILD)
