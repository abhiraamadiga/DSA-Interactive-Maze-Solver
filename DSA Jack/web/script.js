/*
 * ============================================================================
 * FILE: script.js
 * 
 * PURPOSE:
 *   Frontend JavaScript for maze creation, interaction, and visualization.
 *   Handles UI events, communicates with C backend, and animates results.
 * 
 * MAIN FUNCTIONALITY:
 *   1. Maze Creation: Generate interactive grid, handle cell clicks
 *   2. Drawing Tools: Add walls, set start/end positions
 *   3. API Communication: Send maze to server, receive algorithm results
 *   4. Animation: Visualize algorithm execution step-by-step
 *   5. Results Display: Show statistics and performance metrics
 * 
 * KEY FUNCTIONS:
 *   - createEmptyMaze(): Initialize blank grid
 *   - renderMaze(): Draw maze on canvas
 *   - runAlgorithm(algo): Send request to C backend
 *   - animateFromCResults(result): Animate visited cells and path
 *   - solveDFS/BFS/AStar(): JavaScript fallback implementations
 * 
 * DATA FLOW:
 *   User Input → Maze Array → POST /solve → C Program → JSON Response
 *   → Parse Results → Animate Cells → Display Statistics
 * 
 * CONNECTED TO:
 *   - index.html: DOM elements and structure
 *   - server.js: POST /solve endpoint
 *   - maze_solver.c: Algorithm execution and JSON output
 * ============================================================================
 */

// ==================== GLOBAL STATE ====================

// Maze state
let maze = [];
let rows = 20;
let cols = 20;
let startPos = null;
let endPos = null;
let currentTool = 'wall';
let isDrawing = false;
let animationSpeed = 50;

// DOM elements
const mazeCanvas = document.getElementById('mazeCanvas');
const rowsInput = document.getElementById('rows');
const colsInput = document.getElementById('cols');
const speedSlider = document.getElementById('speed');
const resultsPanel = document.getElementById('resultsPanel');
const resultsContent = document.getElementById('resultsContent');
const mazeTitle = document.getElementById('mazeTitle');

// Hide results panel initially
if (resultsPanel) {
    resultsPanel.style.display = 'none';
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    createEmptyMaze();
});

function setupEventListeners() {
    // Maze creation
    document.getElementById('createMaze').addEventListener('click', () => {
        rows = parseInt(rowsInput.value);
        cols = parseInt(colsInput.value);
        createEmptyMaze();
    });
    
    // Tool selection - support both .tool-btn and .tool-card
    document.querySelectorAll('.tool-btn, .tool-card').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tool-btn, .tool-card').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentTool = btn.dataset.tool;
        });
    });
    
    // Algorithm buttons - support both .btn-algo and .algo-btn
    document.getElementById('runDFS').addEventListener('click', () => runAlgorithm('dfs'));
    document.getElementById('runBFS').addEventListener('click', () => runAlgorithm('bfs'));
    document.getElementById('runAStar').addEventListener('click', () => runAlgorithm('astar'));
    
    // Compare all algorithms
    document.getElementById('compareAll').addEventListener('click', () => compareAllAlgorithms());
    
    // Save/Load maze
    document.getElementById('saveMaze').addEventListener('click', () => saveMaze());
    document.getElementById('loadMaze').addEventListener('click', () => document.getElementById('fileInput').click());
    document.getElementById('fileInput').addEventListener('change', (e) => loadMaze(e));
    
    // Speed slider
    speedSlider.addEventListener('input', (e) => {
        animationSpeed = 101 - parseInt(e.target.value);
    });
    
    // Canvas interaction
    mazeCanvas.addEventListener('mousedown', startDrawing);
    mazeCanvas.addEventListener('mouseup', stopDrawing);
    mazeCanvas.addEventListener('mouseleave', stopDrawing);
    mazeCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

function createEmptyMaze() {
    maze = Array(rows).fill().map(() => Array(cols).fill(0));
    startPos = { r: 1, c: 1 };
    endPos = { r: rows - 2, c: cols - 2 };
    renderMaze();
    resultsPanel.style.display = 'none';
    mazeTitle.textContent = 'Draw Your Maze';
}



function renderMaze() {
    const cellSize = Math.min(600 / Math.max(rows, cols), 30);
    mazeCanvas.style.gridTemplateColumns = `repeat(${cols}, ${cellSize}px)`;
    mazeCanvas.style.gridTemplateRows = `repeat(${rows}, ${cellSize}px)`;
    
    mazeCanvas.innerHTML = '';
    
    for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = i;
            cell.dataset.col = j;
            
            if (startPos && i === startPos.r && j === startPos.c) {
                cell.classList.add('start');
            } else if (endPos && i === endPos.r && j === endPos.c) {
                cell.classList.add('end');
            } else if (maze[i][j] === 1) {
                cell.classList.add('wall');
            }
            
            cell.addEventListener('mouseenter', handleCellHover);
            cell.addEventListener('mousedown', handleCellClick);
            
            mazeCanvas.appendChild(cell);
        }
    }
}

function startDrawing(e) {
    isDrawing = true;
    if (e.target.classList.contains('cell')) {
        handleCellClick(e);
    }
}

function stopDrawing() {
    isDrawing = false;
}

function handleCellClick(e) {
    const row = parseInt(e.target.dataset.row);
    const col = parseInt(e.target.dataset.col);
    
    if (e.button === 2) { // Right click - erase
        if ((row === startPos?.r && col === startPos?.c) || 
            (row === endPos?.r && col === endPos?.c)) {
            return;
        }
        maze[row][col] = 0;
        e.target.className = 'cell';
    } else { // Left click - draw
        applyTool(row, col, e.target);
    }
}

function handleCellHover(e) {
    if (!isDrawing) return;
    handleCellClick(e);
}

function applyTool(row, col, cell) {
    switch (currentTool) {
        case 'wall':
            if ((row === startPos?.r && col === startPos?.c) || 
                (row === endPos?.r && col === endPos?.c)) {
                return;
            }
            maze[row][col] = 1;
            cell.className = 'cell wall';
            break;
        case 'path':
            if ((row === startPos?.r && col === startPos?.c) || 
                (row === endPos?.r && col === endPos?.c)) {
                return;
            }
            maze[row][col] = 0;
            cell.className = 'cell';
            break;
        case 'start':
            if (endPos && row === endPos.r && col === endPos.c) return;
            if (startPos) {
                const oldStart = document.querySelector(`[data-row="${startPos.r}"][data-col="${startPos.c}"]`);
                if (oldStart) {
                    oldStart.classList.remove('start');
                    if (maze[startPos.r][startPos.c] === 1) {
                        oldStart.classList.add('wall');
                    }
                }
            }
            startPos = { r: row, c: col };
            maze[row][col] = 0;
            cell.className = 'cell start';
            break;
        case 'end':
            if (startPos && row === startPos.r && col === startPos.c) return;
            if (endPos) {
                const oldEnd = document.querySelector(`[data-row="${endPos.r}"][data-col="${endPos.c}"]`);
                if (oldEnd) {
                    oldEnd.classList.remove('end');
                    if (maze[endPos.r][endPos.c] === 1) {
                        oldEnd.classList.add('wall');
                    }
                }
            }
            endPos = { r: row, c: col };
            maze[row][col] = 0;
            cell.className = 'cell end';
            break;
    }
}

// Algorithm implementations (JavaScript versions)
async function runAlgorithm(algo) {
    if (!startPos || !endPos) {
        alert('Please set start and end positions!');
        return;
    }
    
    // Clear previous visualization
    document.querySelectorAll('.cell').forEach(cell => {
        if (!cell.classList.contains('start') && 
            !cell.classList.contains('end') && 
            !cell.classList.contains('wall')) {
            cell.className = 'cell';
        }
    });
    
    disableControls(true);
    mazeTitle.textContent = `Running ${algo.toUpperCase()} with C backend...`;
    
    // Prepare maze data for C program
    const mazeData = [];
    for (let i = 0; i < rows; i++) {
        mazeData[i] = [];
        for (let j = 0; j < cols; j++) {
            if (i === startPos.r && j === startPos.c) {
                mazeData[i][j] = 'S';
            } else if (i === endPos.r && j === endPos.c) {
                mazeData[i][j] = 'E';
            } else {
                mazeData[i][j] = maze[i][j];
            }
        }
    }
    
    let result;
    
    try {
        // Call C backend
        const response = await fetch('/solve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ maze: mazeData, algorithm: algo })
        });
        
        result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Algorithm failed');
        }
        
        // Animate the results from C program
        if (result.visitedSteps && result.visitedSteps.length > 0) {
            mazeTitle.textContent = `Animating ${result.algorithm}...`;
            await animateFromCResults(result);
        }
        
        disableControls(false);
        displayResults([result]);
        mazeTitle.textContent = result.success ? 'Path Found - ' + result.algorithm : 'No Path Found';
        
    } catch (error) {
        console.error('C Backend Error:', error);
        console.log('Falling back to JavaScript implementation...');
        
        // Fallback to JavaScript implementation
        switch (algo) {
            case 'dfs':
                result = await solveDFS();
                break;
            case 'bfs':
                result = await solveBFS();
                break;
            case 'astar':
                result = await solveAStar();
                break;
        }
        
        disableControls(false);
        displayResults([result]);
        mazeTitle.textContent = result.success ? 'Path Found - ' + result.algorithm + ' (JS)' : 'No Path Found';
    }
}

function clearVisualization() {
    document.querySelectorAll('.cell').forEach(cell => {
        if (!cell.classList.contains('start') && 
            !cell.classList.contains('end') && 
            !cell.classList.contains('wall')) {
            cell.className = 'cell';
        }
    });
}

async function solveDFS() {
    const startTime = performance.now();
    const visited = Array(rows).fill().map(() => Array(cols).fill(false));
    const parent = Array(rows).fill().map(() => Array(cols).fill(null));
    const stack = [startPos];
    let nodesExplored = 0;
    
    while (stack.length > 0) {
        
        const curr = stack.pop();
        const { r, c } = curr;
        
        if (visited[r][c]) continue;
        visited[r][c] = true;
        nodesExplored++;
        
        await visualizeStep(r, c);
        
        if (r === endPos.r && c === endPos.c) {
            const path = reconstructPath(parent);
            await visualizePath(path);
            const endTime = performance.now();
            return {
                algorithm: 'DFS',
                success: true,
                nodesExplored,
                pathLength: path.length,
                timeTaken: ((endTime - startTime) / 1000).toFixed(4)
            };
        }
        
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (const [dr, dc] of dirs) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && 
                maze[nr][nc] === 0 && !visited[nr][nc]) {
                stack.push({ r: nr, c: nc });
                if (!parent[nr][nc]) {
                    parent[nr][nc] = { r, c };
                }
            }
        }
    }
    
    const endTime = performance.now();
    return {
        algorithm: 'DFS',
        success: false,
        nodesExplored,
        pathLength: 0,
        timeTaken: ((endTime - startTime) / 1000).toFixed(4)
    };
}

async function solveBFS() {
    const startTime = performance.now();
    const visited = Array(rows).fill().map(() => Array(cols).fill(false));
    const parent = Array(rows).fill().map(() => Array(cols).fill(null));
    const queue = [startPos];
    visited[startPos.r][startPos.c] = true;
    let nodesExplored = 1;
    
    await visualizeStep(startPos.r, startPos.c);
    
    while (queue.length > 0) {
        
        const curr = queue.shift();
        const { r, c } = curr;
        
        if (r === endPos.r && c === endPos.c) {
            const path = reconstructPath(parent);
            await visualizePath(path);
            const endTime = performance.now();
            return {
                algorithm: 'BFS',
                success: true,
                nodesExplored,
                pathLength: path.length,
                timeTaken: ((endTime - startTime) / 1000).toFixed(4)
            };
        }
        
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (const [dr, dc] of dirs) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && 
                maze[nr][nc] === 0 && !visited[nr][nc]) {
                visited[nr][nc] = true;
                parent[nr][nc] = { r, c };
                nodesExplored++;
                queue.push({ r: nr, c: nc });
                await visualizeStep(nr, nc);
            }
        }
    }
    
    const endTime = performance.now();
    return {
        algorithm: 'BFS',
        success: false,
        nodesExplored,
        pathLength: 0,
        timeTaken: ((endTime - startTime) / 1000).toFixed(4)
    };
}

async function solveAStar() {
    const startTime = performance.now();
    const visited = Array(rows).fill().map(() => Array(cols).fill(false));
    const parent = Array(rows).fill().map(() => Array(cols).fill(null));
    const gScore = Array(rows).fill().map(() => Array(cols).fill(Infinity));
    
    gScore[startPos.r][startPos.c] = 0;
    
    const pq = new PriorityQueue();
    pq.enqueue(startPos, heuristic(startPos, endPos));
    let nodesExplored = 0;
    
    while (!pq.isEmpty()) {
        
        const curr = pq.dequeue();
        const { r, c } = curr;
        
        if (visited[r][c]) continue;
        visited[r][c] = true;
        nodesExplored++;
        
        await visualizeStep(r, c);
        
        if (r === endPos.r && c === endPos.c) {
            const path = reconstructPath(parent);
            await visualizePath(path);
            const endTime = performance.now();
            return {
                algorithm: 'A*',
                success: true,
                nodesExplored,
                pathLength: path.length,
                timeTaken: ((endTime - startTime) / 1000).toFixed(4)
            };
        }
        
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (const [dr, dc] of dirs) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && maze[nr][nc] === 0) {
                const tentativeG = gScore[r][c] + 1;
                if (tentativeG < gScore[nr][nc]) {
                    gScore[nr][nc] = tentativeG;
                    parent[nr][nc] = { r, c };
                    const f = tentativeG + heuristic({ r: nr, c: nc }, endPos);
                    pq.enqueue({ r: nr, c: nc }, f);
                }
            }
        }
    }
    
    const endTime = performance.now();
    return {
        algorithm: 'A*',
        success: false,
        nodesExplored,
        pathLength: 0,
        timeTaken: ((endTime - startTime) / 1000).toFixed(4)
    };
}

function heuristic(pos1, pos2) {
    return Math.abs(pos1.r - pos2.r) + Math.abs(pos1.c - pos2.c);
}

function reconstructPath(parent) {
    const path = [];
    let curr = endPos;
    
    while (curr && !(curr.r === startPos.r && curr.c === startPos.c)) {
        path.unshift(curr);
        curr = parent[curr.r][curr.c];
    }
    
    if (curr) {
        path.unshift(startPos);
    }
    
    return path;
}

async function visualizeStep(r, c) {
    if (r === startPos.r && c === startPos.c) return;
    if (r === endPos.r && c === endPos.c) return;
    
    const cell = document.querySelector(`[data-row="${r}"][data-col="${c}"]`);
    if (cell && !cell.classList.contains('start') && !cell.classList.contains('end')) {
        cell.classList.add('visited');
    }
    
    await sleep(animationSpeed);
}

async function visualizePath(path) {
    for (const pos of path) {
        if (pos.r === startPos.r && pos.c === startPos.c) continue;
        if (pos.r === endPos.r && pos.c === endPos.c) continue;
        
        const cell = document.querySelector(`[data-row="${pos.r}"][data-col="${pos.c}"]`);
        if (cell) {
            cell.classList.remove('visited');
            cell.classList.add('path');
        }
        await sleep(animationSpeed * 2);
    }
}

// Animate results from C program
async function animateFromCResults(result) {
    // Sort visited steps by step number
    const sortedSteps = result.visitedSteps.sort((a, b) => a.step - b.step);
    
    // Animate visited cells
    for (const step of sortedSteps) {
        const cell = document.querySelector(`[data-row="${step.r}"][data-col="${step.c}"]`);
        if (cell && !cell.classList.contains('start') && !cell.classList.contains('end')) {
            cell.classList.add('visited');
            await sleep(animationSpeed);
        }
    }
    
    // Animate final path
    if (result.path && result.path.length > 0) {
        for (const point of result.path) {
            const cell = document.querySelector(`[data-row="${point.r}"][data-col="${point.c}"]`);
            if (cell && !cell.classList.contains('start') && !cell.classList.contains('end')) {
                cell.classList.add('path');
                await sleep(animationSpeed * 0.5);
            }
        }
    }
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function displayResults(results) {
    resultsPanel.style.display = 'block';
    resultsContent.innerHTML = '';
    
    for (const result of results) {
        const card = document.createElement('div');
        card.className = `result-card ${result.algorithm.toLowerCase().replace('*', 'star')}`;
        
        card.innerHTML = `
            <h4>${result.algorithm}</h4>
            <div class="result-stat">
                <span class="label">Status:</span>
                <span class="value">${result.success ? 'Found' : 'No Path'}</span>
            </div>
            <div class="result-stat">
                <span class="label">Nodes Explored:</span>
                <span class="value">${result.nodesExplored}</span>
            </div>
            <div class="result-stat">
                <span class="label">Path Length:</span>
                <span class="value">${result.pathLength}</span>
            </div>
            <div class="result-stat">
                <span class="label">Time Taken:</span>
                <span class="value">${parseFloat(result.timeTaken) < 0.001 ? (parseFloat(result.timeTaken) * 1000).toFixed(3) + ' ms' : (parseFloat(result.timeTaken) * 1000).toFixed(2) + ' ms'}</span>
            </div>
        `;
        
        resultsContent.appendChild(card);
    }
}

function disableControls(disabled) {
    document.getElementById('runDFS').disabled = disabled;
    document.getElementById('runBFS').disabled = disabled;
    document.getElementById('runAStar').disabled = disabled;
    document.getElementById('createMaze').disabled = disabled;
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Priority Queue class
class PriorityQueue {
    constructor() {
        this.items = [];
    }
    
    enqueue(element, priority) {
        this.items.push({ element, priority });
        this.items.sort((a, b) => a.priority - b.priority);
    }
    
    dequeue() {
        return this.items.shift().element;
    }
    
    isEmpty() {
        return this.items.length === 0;
    }
}

// ==================== SAVE & LOAD MAZE ====================

function saveMaze() {
    const mazeData = {
        rows: rows,
        cols: cols,
        maze: maze,
        startPos: startPos,
        endPos: endPos,
        timestamp: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(mazeData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `maze_${rows}x${cols}_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    mazeTitle.textContent = 'Maze Saved!';
    setTimeout(() => mazeTitle.textContent = 'Draw Your Maze', 2000);
}

function loadMaze(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            
            rows = data.rows;
            cols = data.cols;
            maze = data.maze;
            startPos = data.startPos;
            endPos = data.endPos;
            
            rowsInput.value = rows;
            colsInput.value = cols;
            
            renderMaze();
            mazeTitle.textContent = 'Maze Loaded!';
            setTimeout(() => mazeTitle.textContent = 'Draw Your Maze', 2000);
        } catch (err) {
            alert('Error loading maze file: ' + err.message);
        }
    };
    reader.readAsText(file);
    
    // Reset file input
    event.target.value = '';
}

// ==================== COMPARE ALL ALGORITHMS ====================

async function compareAllAlgorithms() {
    if (!startPos || !endPos) {
        alert('Please set both start and end positions!');
        return;
    }
    
    // Clear previous visualization
    document.querySelectorAll('.cell').forEach(cell => {
        if (!cell.classList.contains('start') && 
            !cell.classList.contains('end') && 
            !cell.classList.contains('wall')) {
            cell.className = 'cell';
        }
    });
    
    disableControls(true);
    mazeTitle.textContent = 'Running All Algorithms...';
    
    const results = [];
    
    // Prepare maze data for C program
    const mazeData = [];
    for (let i = 0; i < rows; i++) {
        mazeData[i] = [];
        for (let j = 0; j < cols; j++) {
            if (i === startPos.r && j === startPos.c) {
                mazeData[i][j] = 'S';
            } else if (i === endPos.r && j === endPos.c) {
                mazeData[i][j] = 'E';
            } else {
                mazeData[i][j] = maze[i][j];
            }
        }
    }
    
    // Run all three algorithms
    const algorithms = ['dfs', 'bfs', 'astar'];
    
    for (const algo of algorithms) {
        try {
            mazeTitle.textContent = `Running ${algo.toUpperCase()}...`;
            
            const response = await fetch('/solve', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ maze: mazeData, algorithm: algo })
            });
            
            const result = await response.json();
            
            if (response.ok) {
                results.push(result);
            }
        } catch (error) {
            console.error(`Error running ${algo}:`, error);
        }
    }
    
    disableControls(false);
    
    // Display comparison results
    displayComparisonResults(results);
    mazeTitle.textContent = 'Comparison Complete!';
}

function displayComparisonResults(results) {
    resultsPanel.style.display = 'block';
    resultsContent.innerHTML = '';
    
    // Add comparison header (no emojis)
    const header = document.createElement('div');
    header.style.cssText = 'grid-column: 1 / -1; padding: 15px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 8px; margin-bottom: 15px;';
    header.innerHTML = `
        <h3 style="margin: 0 0 10px 0; font-size: 18px;">Algorithm Comparison</h3>
        <p style="margin: 0; opacity: 0.9; font-size: 14px;">Comparing DFS, BFS, and A* performance</p>
    `;
    resultsContent.appendChild(header);
    
    // Display individual results
    for (const result of results) {
        const card = document.createElement('div');
        card.className = `result-card ${result.algorithm.toLowerCase().replace('*', 'star')}`;
        
        // Determine winner badges (no emojis)
        const minNodes = Math.min(...results.map(r => r.nodesExplored));
        const minPath = Math.min(...results.filter(r => r.success).map(r => r.pathLength));
        
        const isFewestNodes = result.nodesExplored === minNodes;
        const isShortestPath = result.success && result.pathLength === minPath;
        const badges = [
            isFewestNodes ? 'Fewest nodes' : null,
            isShortestPath ? 'Optimal path' : null
        ].filter(Boolean).join(' • ');

        card.innerHTML = `
            <h4>${result.algorithm}${badges ? ' - ' + badges : ''}</h4>
            <div class="result-stat">
                <span class="label">Status:</span>
                <span class="value">${result.success ? 'Found' : 'No Path'}</span>
            </div>
            <div class="result-stat">
                <span class="label">Nodes Explored:</span>
                <span class="value">${result.nodesExplored}${isFewestNodes ? ' (Best)' : ''}</span>
            </div>
            <div class="result-stat">
                <span class="label">Path Length:</span>
                <span class="value">${result.pathLength > 0 ? result.pathLength + (isShortestPath ? ' (Optimal)' : '') : 'N/A'}</span>
            </div>
            <div class="result-stat">
                <span class="label">Time Taken:</span>
                <span class="value">${parseFloat(result.timeTaken) < 0.001 ? (parseFloat(result.timeTaken) * 1000).toFixed(3) + ' ms' : (parseFloat(result.timeTaken) * 1000).toFixed(2) + ' ms'}</span>
            </div>
        `;
        
        resultsContent.appendChild(card);
    }
    
    // Add summary
    const summary = document.createElement('div');
    summary.style.cssText = 'grid-column: 1 / -1; padding: 15px; background: #f8f9fa; border-radius: 8px; margin-top: 15px;';
    
    const successfulResults = results.filter(r => r.success);
    if (successfulResults.length > 0) {
        const bestEfficiency = results.reduce((best, r) => 
            r.nodesExplored < best.nodesExplored ? r : best
        );
        
        summary.innerHTML = `
            <h4 style="margin: 0 0 10px 0;">Summary</h4>
            <p style="margin: 5px 0;"><strong>Most Efficient:</strong> ${bestEfficiency.algorithm} (${bestEfficiency.nodesExplored} nodes explored)</p>
            <p style="margin: 5px 0;"><strong>Optimal Path:</strong> ${successfulResults[0].pathLength} steps</p>
            <p style="margin: 5px 0; font-size: 12px; color: #666;">Legend: Fewest nodes explored; Optimal path length</p>
        `;
    } else {
        summary.innerHTML = '<p>No path found by any algorithm.</p>';
    }
    
    resultsContent.appendChild(summary);
}
