// Stack and Queue implementations for DFS and BFS
#include "../include/maze_solver.h"

// Allocate and initialize a new stack with given capacity
Stack* createStack(int capacity) {
    if (capacity <= 0) return NULL;
    Stack* stack = (Stack*)malloc(sizeof(Stack));
    if (!stack) return NULL;
    stack->data = (Point*)malloc(capacity * sizeof(Point));
    if (!stack->data) {
        free(stack);
        return NULL;
    }
    stack->top = 0;
    stack->capacity = capacity;
    return stack;
}

// Free memory allocated for stack
void freeStack(Stack* stack) {
    if (!stack) return;
    if (stack->data) free(stack->data);
    free(stack);
}

// Check if stack is empty
int isStackEmpty(const Stack* stack) {
    return !stack || stack->top == 0;
}

// Push a point onto the stack (LIFO)
int push(Stack* stack, Point p) {
    if (!stack || stack->top >= stack->capacity) return 0;
    stack->data[stack->top++] = p;
    return 1;
}

// Pop a point from the stack (LIFO)
Point pop(Stack* stack) {
    Point invalid = {-1, -1};
    if (!stack || isStackEmpty(stack)) return invalid;
    return stack->data[--stack->top];
}

// Allocate and initialize a new queue with given capacity
Queue* createQueue(int capacity) {
    if (capacity <= 0) return NULL;
    Queue* queue = (Queue*)malloc(sizeof(Queue));
    if (!queue) return NULL;
    queue->data = (Point*)malloc(capacity * sizeof(Point));
    if (!queue->data) {
        free(queue);
        return NULL;
    }
    queue->front = 0;
    queue->rear = 0;
    queue->capacity = capacity;
    return queue;
}

// Free memory allocated for queue
void freeQueue(Queue* queue) {
    if (!queue) return;
    if (queue->data) free(queue->data);
    free(queue);
}

// Check if queue is empty
int isQueueEmpty(const Queue* queue) {
    return !queue || queue->front == queue->rear;
}

// Add a point to the queue (FIFO)
int enqueue(Queue* queue, Point p) {
    if (!queue || queue->rear >= queue->capacity) return 0;
    queue->data[queue->rear++] = p;
    return 1;
}

// Remove and return front point from queue (FIFO)
Point dequeue(Queue* queue) {
    Point invalid = {-1, -1};
    if (!queue || isQueueEmpty(queue)) return invalid;
    return queue->data[queue->front++];
}
