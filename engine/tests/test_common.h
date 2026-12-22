#ifndef OS_LAB_TEST_COMMON_H
#define OS_LAB_TEST_COMMON_H

#include <math.h>
#include <stdio.h>
#include <stdlib.h>

static int g_tests_run = 0;
static int g_tests_failed = 0;

#define ASSERT_TRUE(cond) do { \
    if (!(cond)) { \
        fprintf(stderr, "  FAIL [%s:%d]: %s\n", __FILE__, __LINE__, #cond); \
        g_tests_failed++; \
        return; \
    } \
} while (0)

#define ASSERT_EQ(actual, expected) do { \
    long long _a = (long long)(actual); \
    long long _e = (long long)(expected); \
    if (_a != _e) { \
        fprintf(stderr, "  FAIL [%s:%d]: %s == %lld (expected %lld)\n", \
                __FILE__, __LINE__, #actual, _a, _e); \
        g_tests_failed++; \
        return; \
    } \
} while (0)

#define ASSERT_NEAR(actual, expected, eps) do { \
    double _a = (double)(actual); \
    double _e = (double)(expected); \
    if (fabs(_a - _e) > (eps)) { \
        fprintf(stderr, "  FAIL [%s:%d]: %s == %.6f (expected %.6f +/- %.6f)\n", \
                __FILE__, __LINE__, #actual, _a, _e, (double)(eps)); \
        g_tests_failed++; \
        return; \
    } \
} while (0)

#define RUN_TEST(fn) do { \
    int _before = g_tests_failed; \
    g_tests_run++; \
    fn(); \
    if (g_tests_failed == _before) { \
        printf("  PASS %s\n", #fn); \
    } \
} while (0)

#define TEST_SUMMARY(suite_name) do { \
    printf("[%s] %d run, %d failed\n", suite_name, g_tests_run, g_tests_failed); \
    return (g_tests_failed == 0) ? 0 : 1; \
} while (0)

#endif /* OS_LAB_TEST_COMMON_H */
