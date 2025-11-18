// Maze utilities: memory, I/O, path reconstruction
#include "../include/maze_solver.h"

// Allocate 2D array and initialize with given value
static int** allocate2DArray(int rows, int cols, int initValue) {
    if (rows <= 0 || cols <= 0) return NULL;
    int** array = (int**)malloc(rows * sizeof(int*));
    if (!array) return NULL;

    for (int i = 0; i < rows; i++) {
        array[i] = (int*)malloc(cols * sizeof(int));
        if (!array[i]) {
            for (int j = 0; j < i; j++) free(array[j]);
            free(array);
            return NULL;
        }
        for (int j = 0; j < cols; j++) array[i][j] = initValue;
    }
    return array;
}

// Free memory allocated for 2D array
static void free2DArray(int** array, int rows) {
    if (!array) return;
    for (int i = 0; i < rows; i++) {
        if (array[i]) free(array[i]);
    }
    free(array);
}

// Create and initialize maze data structure with all tracking arrays
MazeData* createMazeData(int rows, int cols) {
    if (rows <= 0 || cols <= 0) return NULL;
    MazeData* md = (MazeData*)malloc(sizeof(MazeData));
    if (!md) return NULL;
    
    md->rows = rows;
    md->cols = cols;
    md->maze = allocate2DArray(rows, cols, 0);
    md->visited = allocate2DArray(rows, cols, 0);
    md->parentR = allocate2DArray(rows, cols, -1);
    md->parentC = allocate2DArray(rows, cols, -1);
    md->gScore = allocate2DArray(rows, cols, INF);
    md->steps = allocate2DArray(rows, cols, -1);
    
    if (!md->maze || !md->visited || !md->parentR || !md->parentC || !md->gScore || !md->steps) {
        freeMazeData(md);
        return NULL;
    }
    return md;
}

// Free all memory associated with maze data
void freeMazeData(MazeData* md) {
    if (!md) return;
    free2DArray(md->maze, md->rows);
    free2DArray(md->visited, md->rows);
    free2DArray(md->parentR, md->rows);
    free2DArray(md->parentC, md->rows);
    free2DArray(md->gScore, md->rows);
    free2DArray(md->steps, md->rows);
    free(md);
}

// Reset visited, parent, gScore arrays for running another algorithm
void resetMazeTracking(MazeData* md) {
    if (!md) return;
    for (int i = 0; i < md->rows; i++) {
        for (int j = 0; j < md->cols; j++) {
            md->visited[i][j] = 0;
            md->parentR[i][j] = md->parentC[i][j] = -1;
            md->gScore[i][j] = INF;
            md->steps[i][j] = -1;
        }
    }
}

// Read maze dimensions, grid, and start/end positions from stdin
int readMaze(MazeData** md) {
    if (!md) return 0;
    int rows, cols;
    if (scanf("%d %d", &rows, &cols) != 2 || rows <= 0 || cols <= 0) return 0;
    
    *md = createMazeData(rows, cols);
    if (!*md) return 0;
    
    for (int i = 0; i < rows; i++) {
        for (int j = 0; j < cols; j++) {
            if (scanf("%d", &(*md)->maze[i][j]) != 1) {
                freeMazeData(*md);
                *md = NULL;
                return 0;
            }
        }
    }
    
    if (scanf("%d %d %d %d", &(*md)->start.r, &(*md)->start.c, &(*md)->end.r, &(*md)->end.c) != 4) {
        freeMazeData(*md);
        *md = NULL;
        return 0;
    }
    
    if (!isValid(*md, (*md)->start.r, (*md)->start.c) || !isValid(*md, (*md)->end.r, (*md)->end.c)) {
        freeMazeData(*md);
        *md = NULL;
        return 0;
    }
    return 1;
}

// Print maze to console with S=start, E=end, #=wall, .=path
void printMaze(const MazeData* md) {
    if (!md) return;
    printf("\nMaze:\n");
    for (int i = 0; i < md->rows; i++) {
        for (int j = 0; j < md->cols; j++) {
            if (i == md->start.r && j == md->start.c) printf("S ");
            else if (i == md->end.r && j == md->end.c) printf("E ");
            else if (md->maze[i][j] == 1) printf("# ");
            else printf(". ");
        }
        printf("\n");
    }
}

// Check if cell is within bounds and not a wall
int isValid(const MazeData* md, int r, int c) {
    return md && r >= 0 && r < md->rows && c >= 0 && c < md->cols && md->maze[r][c] == 0;
}

// Allocate memory for algorithm result with path array
AlgorithmResult* createResult(int capacity) {
    if (capacity <= 0) return NULL;
    AlgorithmResult* res = (AlgorithmResult*)malloc(sizeof(AlgorithmResult));
    if (!res) return NULL;
    res->path = (Point*)malloc(capacity * sizeof(Point));
    if (!res->path) {
        free(res);
        return NULL;
    }
    res->explored = res->pathLength = res->success = 0;
    return res;
}

// Free memory allocated for algorithm result
void freeResult(AlgorithmResult* res) {
    if (!res) return;
    if (res->path) free(res->path);
    free(res);
}

// Trace back from end to start using parent pointers to build solution path
int reconstructPath(const MazeData* md, AlgorithmResult* res) {
    if (!md || !res) return 0;
    int len = 0;
    Point cur = md->end;
    
    while (!(cur.r == md->start.r && cur.c == md->start.c)) {
        res->path[len++] = cur;
        int pr = md->parentR[cur.r][cur.c];
        int pc = md->parentC[cur.r][cur.c];
        if (pr == -1) {
            res->pathLength = res->success = 0;
            return 0;
        }
        cur.r = pr;
        cur.c = pc;
    }
    res->path[len++] = md->start;
    
    for (int i = 0; i < len / 2; i++) {
        Point t = res->path[i];
        res->path[i] = res->path[len - i - 1];
        res->path[len - i - 1] = t;
    }
    res->pathLength = len;
    res->success = 1;
    return 1;
}

// Output algorithm results as JSON for web visualization
void outputJSON(const char* algo, const MazeData* md, const AlgorithmResult* res, double timeTaken) {
    if (!algo || !md || !res) return;
    
    printf("\n===JSON_%s_START===\n", algo);
    printf("{\n  \"algorithm\": \"%s\",\n", algo);
    printf("  \"success\": %s,\n", res->success ? "true" : "false");
    printf("  \"nodesExplored\": %d,\n", res->explored);
    printf("  \"pathLength\": %d,\n", res->pathLength);
    printf("  \"timeTaken\": %.6f,\n", timeTaken);
    printf("  \"visitedSteps\": [");
    
    int first = 1;
    for (int i = 0; i < md->rows; i++) {
        for (int j = 0; j < md->cols; j++) {
            if (md->steps[i][j] >= 0) {
                if (!first) printf(",");
                printf("\n    {\"r\": %d, \"c\": %d, \"step\": %d}", i, j, md->steps[i][j]);
                first = 0;
            }
        }
    }
    printf("\n  ],\n  \"path\": [");
    
    if (res->pathLength > 0) {
        for (int i = 0; i < res->pathLength; i++) {
            if (i > 0) printf(",");
            printf("\n    {\"r\": %d, \"c\": %d}", res->path[i].r, res->path[i].c);
        }
    }
    printf("\n  ]\n}\n===JSON_%s_END===\n", algo);
}
