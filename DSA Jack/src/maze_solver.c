// Maze solver algorithms: DFS, BFS, A*
#include "../include/maze_solver.h"

// Direction arrays: down, up, right, left
static const int dr[4] = {1, -1, 0, 0};  // row changes
static const int dc[4] = {0, 0, 1, -1};  // column changes

// Manhattan Distance: |x1-x2| + |y1-y2|
// Estimates how far two points are (used by A*)
int heuristic(int r1, int c1, int r2, int c2) {
    return abs(r1 - r2) + abs(c1 - c2);
}

// DFS (Depth-First Search): Goes deep into one path before trying others
// Uses STACK (Last In, First Out - LIFO)
// Like exploring a maze by always going straight until you hit a dead end
int solveDFS(MazeData* mazeData) {
    if (!mazeData) return 0;
    resetMazeTracking(mazeData);
    
    // Step 1: Create a stack to store cells to visit
    Stack* stack = createStack(mazeData->rows * mazeData->cols);
    if (!stack) return 0;
    
    // Step 2: Start by pushing the starting position
    push(stack, mazeData->start);
    int stepsCount = 0, explored = 0;

    // Step 3: Keep going until stack is empty
    while (!isStackEmpty(stack)) {
        // Step 4: Pop (take) the most recently added cell
        Point current = pop(stack);
        
        // Skip if already visited
        if (mazeData->visited[current.r][current.c]) continue;
        
        // Step 5: Mark current cell as visited
        mazeData->visited[current.r][current.c] = 1;
        mazeData->steps[current.r][current.c] = stepsCount++;
        explored++;

        // Step 6: Check if we reached the goal
        if (current.r == mazeData->end.r && current.c == mazeData->end.c) {
            freeStack(stack);
            return explored;
        }

        // Step 7: Add all valid neighbors to stack (explore later)
        for (int i = 0; i < 4; i++) {
            int neighborR = current.r + dr[i];
            int neighborC = current.c + dc[i];
            
            if (isValid(mazeData, neighborR, neighborC) && !mazeData->visited[neighborR][neighborC]) {
                push(stack, (Point){neighborR, neighborC});
                
                // Remember path: how we got to this neighbor
                if (mazeData->parentR[neighborR][neighborC] == -1) {
                    mazeData->parentR[neighborR][neighborC] = current.r;
                    mazeData->parentC[neighborR][neighborC] = current.c;
                }
            }
        }
    }
    
    freeStack(stack);
    return explored;
}

// BFS (Breadth-First Search): Explores all nearby cells before going far
// Uses QUEUE (First In, First Out - FIFO)
// Like ripples in water spreading outward
// ALWAYS finds shortest path!
int solveBFS(MazeData* mazeData) {
    if (!mazeData) return 0;
    resetMazeTracking(mazeData);
    
    // Step 1: Create a queue to store cells to visit
    Queue* queue = createQueue(mazeData->rows * mazeData->cols);
    if (!queue) return 0;
    
    // Step 2: Start by adding starting position to queue
    enqueue(queue, mazeData->start);
    mazeData->visited[mazeData->start.r][mazeData->start.c] = 1;
    mazeData->steps[mazeData->start.r][mazeData->start.c] = 0;
    
    int stepsCount = 1, explored = 1;

    // Step 3: Keep going until queue is empty
    while (!isQueueEmpty(queue)) {
        // Step 4: Dequeue (take) the first cell that was added
        Point current = dequeue(queue);
        
        // Step 5: Check if we reached the goal
        if (current.r == mazeData->end.r && current.c == mazeData->end.c) {
            freeQueue(queue);
            return explored;
        }

        // Step 6: Add all valid neighbors to queue (explore level by level)
        for (int i = 0; i < 4; i++) {
            int neighborR = current.r + dr[i];
            int neighborC = current.c + dc[i];
            
            if (isValid(mazeData, neighborR, neighborC) && !mazeData->visited[neighborR][neighborC]) {
                // Mark as visited immediately (prevent duplicates in queue)
                mazeData->visited[neighborR][neighborC] = 1;
                mazeData->steps[neighborR][neighborC] = stepsCount++;
                explored++;
                
                // Remember path: how we got to this neighbor
                mazeData->parentR[neighborR][neighborC] = current.r;
                mazeData->parentC[neighborR][neighborC] = current.c;
                
                // Add to queue to explore later
                enqueue(queue, (Point){neighborR, neighborC});
            }
        }
    }
    
    freeQueue(queue);
    return explored;
}

// A* Algorithm: Finds shortest path using heuristic (smart guessing)
// f(n) = g(n) + h(n)
// g(n) = actual distance from start
// h(n) = estimated distance to goal (heuristic)
int solveAStar(MazeData* mazeData) {
    if (!mazeData) return 0;
    resetMazeTracking(mazeData);
    
    // Create simple list to store cells we want to explore
    Point* openList = (Point*)malloc(mazeData->rows * mazeData->cols * sizeof(Point));
    if (!openList) return 0;
    
    int openCount = 0;
    int stepsCount = 0, explored = 0;
    
    // Step 1: Add starting position to open list
    mazeData->gScore[mazeData->start.r][mazeData->start.c] = 0;
    openList[openCount++] = mazeData->start;
    
    // Step 2: Keep going until we explore all reachable cells
    while (openCount > 0) {
        // Step 3: Find cell with smallest f-score (g + heuristic)
        int bestIdx = 0;
        int bestF = INF;
        
        for (int i = 0; i < openCount; i++) {
            int r = openList[i].r;
            int c = openList[i].c;
            int g = mazeData->gScore[r][c];                          // distance from start
            int h = heuristic(r, c, mazeData->end.r, mazeData->end.c); // estimated distance to goal
            int f = g + h;                                            // total score
            
            if (f < bestF) {
                bestF = f;
                bestIdx = i;
            }
        }
        
        // Step 4: Get the best cell and remove it from open list
        Point current = openList[bestIdx];
        openList[bestIdx] = openList[--openCount]; // swap with last element and reduce size
        
        // Skip if we already visited this cell
        if (mazeData->visited[current.r][current.c]) continue;
        
        // Step 5: Mark current cell as visited
        mazeData->visited[current.r][current.c] = 1;
        mazeData->steps[current.r][current.c] = stepsCount++;
        explored++;
        
        // Step 6: Check if we reached the goal
        if (current.r == mazeData->end.r && current.c == mazeData->end.c) {
            free(openList);
            return explored;
        }
        
        // Step 7: Check all 4 neighbors (up, down, left, right)
        for (int i = 0; i < 4; i++) {
            int neighborR = current.r + dr[i];
            int neighborC = current.c + dc[i];
            
            // Skip if neighbor is wall, out of bounds, or already visited
            if (!isValid(mazeData, neighborR, neighborC)) continue;
            if (mazeData->visited[neighborR][neighborC]) continue;
            
            // Calculate new distance to this neighbor
            int newDistance = mazeData->gScore[current.r][current.c] + 1;
            
            // Step 8: If this path is better than any previous path to neighbor
            if (newDistance < mazeData->gScore[neighborR][neighborC]) {
                // Update the best distance to neighbor
                mazeData->gScore[neighborR][neighborC] = newDistance;
                
                // Remember how we got here (for path reconstruction)
                mazeData->parentR[neighborR][neighborC] = current.r;
                mazeData->parentC[neighborR][neighborC] = current.c;
                
                // Add neighbor to open list to explore later
                openList[openCount++] = (Point){neighborR, neighborC};
            }
        }
    }
    
    // No path found
    free(openList);
    return explored;
}
