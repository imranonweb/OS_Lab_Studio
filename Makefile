CC := gcc
CFLAGS := -std=c11 -Wall -Wextra -Werror -O2 -Iengine/include
BUILD_DIR := build/native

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
else
	EXE :=
	LDFLAGS := -lm
endif

.PHONY: all test clean

all: $(BUILD_DIR)/test_cpu$(EXE) $(BUILD_DIR)/test_memory$(EXE) $(BUILD_DIR)/test_paging$(EXE) $(BUILD_DIR)/dump_parity$(EXE)

$(BUILD_DIR):
	mkdir -p $(BUILD_DIR)

$(BUILD_DIR)/test_cpu$(EXE): $(ENGINE_SRCS) engine/tests/test_cpu.c | $(BUILD_DIR)
	$(CC) $(CFLAGS) $(ENGINE_SRCS) engine/tests/test_cpu.c -o $@ $(LDFLAGS)

$(BUILD_DIR)/test_memory$(EXE): $(ENGINE_SRCS) engine/tests/test_memory.c | $(BUILD_DIR)
	$(CC) $(CFLAGS) $(ENGINE_SRCS) engine/tests/test_memory.c -o $@ $(LDFLAGS)

$(BUILD_DIR)/test_paging$(EXE): $(ENGINE_SRCS) engine/tests/test_paging.c | $(BUILD_DIR)
	$(CC) $(CFLAGS) $(ENGINE_SRCS) engine/tests/test_paging.c -o $@ $(LDFLAGS)

$(BUILD_DIR)/dump_parity$(EXE): $(ENGINE_SRCS) engine/tests/dump_parity.c | $(BUILD_DIR)
	$(CC) $(CFLAGS) $(ENGINE_SRCS) engine/tests/dump_parity.c -o $@ $(LDFLAGS)

test: all
	$(BUILD_DIR)/test_cpu$(EXE)
	$(BUILD_DIR)/test_memory$(EXE)
	$(BUILD_DIR)/test_paging$(EXE)

clean:
	rm -rf $(BUILD_DIR)
