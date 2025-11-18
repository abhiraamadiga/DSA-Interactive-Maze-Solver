// Maze Solver Header: All data structures, function declarations
#ifndef MAZE_SOLVER_H
#define MAZE_SOLVER_H

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <math.h>
#ifdef _WIN32
#include <windows.h>
#endif

#define INF 999999

// ====== Data Structures ======

// Cell coordinate in maze grid
typedef struct {
    int r, c;
} Point;

// Maze data structure
typedef struct {
    int rows, cols;
    int** maze;
    int** visited;
    int** parentR;
    int** parentC;
    int** gScore;
    int** steps;
    Point start, end;
} MazeData;

// Stack for DFS
typedef struct {
    Point* data;
    int top, capacity;
} Stack;

// Queue for BFS
typedef struct {
    Point* data;
    int front, rear, capacity;
} Queue;

// Algorithm result
typedef struct {
    int explored, pathLength, success;
    Point* path;
} AlgorithmResult;

// ====== Function Declarations ======

// Memory management functions
MazeData* createMazeData(int rows, int cols);
void freeMazeData(MazeData* mazeData);
void resetMazeTracking(MazeData* mazeData);

// Maze input/output functions
int readMaze(MazeData** mazeData);
void printMaze(const MazeData* mazeData);
int isValid(const MazeData* mazeData, int r, int c);

// Path reconstruction and output
AlgorithmResult* createResult(int capacity);
void freeResult(AlgorithmResult* result);
int reconstructPath(const MazeData* mazeData, AlgorithmResult* result);
void outputJSON(const char* algo, const MazeData* mazeData, const AlgorithmResult* result, double timeTaken);

// Stack operations (for DFS)
Stack* createStack(int capacity);
void freeStack(Stack* stack);
int isStackEmpty(const Stack* stack);
int push(Stack* stack, Point p);
Point pop(Stack* stack);

// Queue operations (for BFS)
Queue* createQueue(int capacity);
void freeQueue(Queue* queue);
int isQueueEmpty(const Queue* queue);
int enqueue(Queue* queue, Point p);
Point dequeue(Queue* queue);

// Pathfinding algorithms: DFS, BFS, A*
int solveDFS(MazeData* mazeData);
int solveBFS(MazeData* mazeData);
int solveAStar(MazeData* mazeData);
int heuristic(int r1, int c1, int r2, int c2);

#endif
