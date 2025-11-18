# DSA Interactive Maze Solver

## Overview
This project visualizes and compares three classic pathfinding algorithms—DFS, BFS, and A*—on a grid-based maze. It combines a modern web frontend, a Node.js server, and a C backend for efficient algorithm execution and educational clarity.

## Features
- **Interactive Maze Drawing:** Create custom mazes, set start/end points, and add/remove walls.
- **Algorithm Visualization:** Watch DFS, BFS, and A* explore the maze in real time.
- **Performance Comparison:** See nodes explored, path length, and execution time for each algorithm.
- **C Backend:** Fast, memory-safe implementations of all algorithms.
- **JavaScript Fallback:** Ensures demo works even if C binary fails.

## Architecture
- **Frontend:** HTML/CSS/JS for drawing, controls, and animation.
- **Server:** Node.js (`server.js`) bridges frontend and C backend.
- **Backend:** C program (`maze_solver.exe`) runs algorithms and outputs JSON.

## How It Works
1. Draw a maze in the browser, set Start (S) and End (E).
2. Choose an algorithm or "Compare All".
3. The browser sends the maze and algorithm to the server.
4. The server converts the maze, finds S/E, and streams it to the C program.
5. The C program runs the algorithm, reconstructs the path, and outputs JSON.
6. The server parses the result and sends it back to the browser.
7. The browser animates the search and displays results.

## Algorithms
- **DFS:** Explores deep paths first (stack).
- **BFS:** Explores outward in waves (queue), always finds shortest path.
- **A*:** Uses heuristic to guide search, usually explores fewer nodes.

## Setup & Usage
### Prerequisites
- Node.js and npm
- GCC (MinGW) for Windows (to compile C code)

### Installation
1. Clone your repo:
   ```sh
   git clone https://github.com/<your-username>/DSA-Interactive-Maze-Solver.git
   cd DSA-Interactive-Maze-Solver/DSA Jack
   ```
2. Install dependencies:
   ```sh
   npm install
   ```
3. Compile the C backend:
   ```sh
   ./compile.bat
   ```
4. Start the server:
   ```sh
   npm start
   ```
5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## File Structure
```
DSA Jack/
├── bin/                # Compiled C executable
├── include/            # C header files
├── src/                # C source files
├── web/                # Frontend files (HTML, JS, CSS)
├── server.js           # Node.js server
├── package.json        # Node.js dependencies
├── compile.bat         # C compilation script
└── README.md           # Project documentation
```

## Example
- Draw a maze, set S and E.
- Click "Run A*" or "Compare All".
- Watch the animation and compare results.

## Educational Value
- Demonstrates stacks, queues, arrays, and pathfinding.
- Compares search strategies and efficiency.
- Blends low-level C with high-level JS visualization.

## License
MIT

---
For questions or improvements, open an issue or pull request on GitHub.
