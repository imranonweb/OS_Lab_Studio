cmake_minimum_required(VERSION 3.16)
project(os_lab_studio_engine C)

set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_C_EXTENSIONS OFF)

set(ENGINE_SOURCES
    engine/src/common/common.c
    engine/src/cpu/fcfs.c
    engine/src/cpu/sjf.c
    engine/src/cpu/priority.c
    engine/src/cpu/round_robin.c
    engine/src/memory/first_fit.c
    engine/src/memory/best_fit.c
    engine/src/memory/worst_fit.c
    engine/src/paging/fifo.c
    engine/src/paging/lru.c
    engine/src/paging/optimal.c
)

add_library(os_engine STATIC ${ENGINE_SOURCES})
target_include_directories(os_engine PUBLIC engine/include)

if(MSVC)
    target_compile_options(os_engine PRIVATE /W4 /WX)
else()
    target_compile_options(os_engine PRIVATE -Wall -Wextra -Werror -O2)
endif()

enable_testing()

foreach(test_name test_cpu test_memory test_paging)
    add_executable(${test_name} engine/tests/${test_name}.c)
    target_link_libraries(${test_name} PRIVATE os_engine)
    if(NOT WIN32)
        target_link_libraries(${test_name} PRIVATE m)
    endif()
    add_test(NAME ${test_name} COMMAND ${test_name})
endforeach()

add_executable(dump_parity engine/tests/dump_parity.c)
target_link_libraries(dump_parity PRIVATE os_engine)
if(NOT WIN32)
    target_link_libraries(dump_parity PRIVATE m)
endif()

set(GOLDEN_OUTPUT_DIR "${CMAKE_SOURCE_DIR}/build/native")
set(GOLDEN_OUTPUT_FILE "${GOLDEN_OUTPUT_DIR}/golden_parity.json")

add_custom_target(generate_golden
    COMMAND ${CMAKE_COMMAND} -E make_directory "${GOLDEN_OUTPUT_DIR}"
    COMMAND $<TARGET_FILE:dump_parity> "${GOLDEN_OUTPUT_FILE}"
    DEPENDS dump_parity
    COMMENT "Generating native golden parity dataset at build/native/golden_parity.json"
    VERBATIM
)
