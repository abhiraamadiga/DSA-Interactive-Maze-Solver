// Main program entry point for maze solver
#include "../include/maze_solver.h"

// Get current time in seconds for performance measurement
static double getTime() {
#ifdef _WIN32
    LARGE_INTEGER freq, counter;
    QueryPerformanceFrequency(&freq);
    QueryPerformanceCounter(&counter);
    return (double)counter.QuadPart / (double)freq.QuadPart;
#else
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return ts.tv_sec + ts.tv_nsec / 1e9;
#endif
}

// Run a single algorithm, measure time, and output results to JSON
static int runAlgorithm(const char* name, int (*solve)(MazeData*), MazeData* md) {
    if (!name || !solve || !md) return 0;
    
    printf("\n--- %s ---\n", name);
    double t0 = getTime();
    int explored = solve(md);
    double t1 = getTime();
    if (explored == 0) return 0;
    
    AlgorithmResult* res = createResult(md->rows * md->cols);
    if (!res) return 0;
    
    res->explored = explored;
    reconstructPath(md, res);
    
    printf("Path length: %d\n", res->pathLength);
    printf("Nodes explored: %d\n", res->explored);
    double elapsed = t1 - t0;
    outputJSON(name, md, res, elapsed);
    
    freeResult(res);
    return 1;
}

// Main function: reads maze, runs algorithms, outputs JSON results
int main(int argc, char* argv[]) {
    MazeData* md = NULL;
    
    printf("=================================================\n");
    printf("   MAZE SOLVER - DFS, BFS, A*\n");
    printf("=================================================\n\n");
    
    if (!readMaze(&md) || !md) return 1;
    
    printMaze(md);
    
    // If algorithm specified via command line, run only that one
    if (argc > 1) {
        const char* algo = argv[1];
        if (strcmp(algo, "dfs") == 0) {
            runAlgorithm("DFS", solveDFS, md);
        } else if (strcmp(algo, "bfs") == 0) {
            runAlgorithm("BFS", solveBFS, md);
        } else if (strcmp(algo, "astar") == 0) {
            runAlgorithm("A*", solveAStar, md);
        } else {
            printf("Unknown algorithm: %s\n", algo);
            printf("Valid options: dfs, bfs, astar\n");
            freeMazeData(md);
            return 1;
        }
    } else {
        // No argument - run all algorithms
        runAlgorithm("DFS", solveDFS, md);
        runAlgorithm("BFS", solveBFS, md);
        runAlgorithm("A*", solveAStar, md);
    }
    
    printf("\n=================================================\n");
    printf("   Program completed\n");
    printf("=================================================\n");
    
    freeMazeData(md);
    return 0;
}
