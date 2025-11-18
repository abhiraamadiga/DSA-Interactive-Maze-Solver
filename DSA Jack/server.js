/*
 * ============================================================================
 * FILE: server.js
 * 
 * PURPOSE:
 *   Node.js Express server that bridges the web frontend and C backend.
 *   Receives maze data from browser, runs C program, returns JSON results.
 * 
 * FUNCTIONALITY:
 *   1. Serves static web files (HTML, CSS, JS) from 'web' folder
 *   2. Provides API endpoint POST /solve to run C algorithms
 *   3. Converts JavaScript maze data to C input format
 *   4. Spawns C program (bin/maze_solver.exe) as child process
 *   5. Parses JSON output from C program
 *   6. Returns structured results to browser for animation
 * 
 * API ENDPOINT:
 *   POST /solve
 *   Body: { maze: 2D array, algorithm: 'dfs'|'bfs'|'astar' }
 *   Returns: { algorithm, success, pathLength, nodesExplored, visitedSteps, path }
 * 
 * DEPENDENCIES:
 *   - express: Web server framework
 *   - child_process: Spawn C executable
 * ============================================================================
 */

const express = require('express');
const { spawn } = require('child_process');
const path = require('path');
const app = express();

app.use(express.json());          // Parse JSON request bodies
app.use(express.static('web'));   // Serve static files from 'web' folder

// API endpoint to run C algorithm
app.post('/solve', (req, res) => {
    const { maze, algorithm } = req.body;
    
    console.log(`\nReceived request: ${algorithm}`);
    console.log(`Maze size: ${maze.length}x${maze[0].length}`);
    
    // Prepare input for C program
    const rows = maze.length;
    const cols = maze[0].length;
    let input = `${rows} ${cols}\n`;
    
    // Find start and end positions first
    let start = null, end = null;
    for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
            if (maze[i][j] === 'S') {
                start = { r: i, c: j };
            } else if (maze[i][j] === 'E') {
                end = { r: i, c: j };
            }
        }
    }
    
    if (!start || !end) {
        return res.status(400).json({ error: 'Start or End position not found' });
    }
    
    console.log(`Start: (${start.r}, ${start.c}), End: (${end.r}, ${end.c})`);
    
    // Add maze data (convert S and E to 0)
    for (let i = 0; i < rows; i++) {
        let row = [];
        for (let j = 0; j < cols; j++) {
            if (maze[i][j] === 'S' || maze[i][j] === 'E') {
                row.push(0);
            } else {
                row.push(maze[i][j]);
            }
        }
        input += row.join(' ') + '\n';
    }
    
    input += `${start.r} ${start.c}\n`;
    input += `${end.r} ${end.c}\n`;
    
    console.log('Input prepared for C program');
    
    // Run C program with algorithm argument
    const cProgram = spawn('bin\\maze_solver.exe', [algorithm]);
    
    let output = '';
    let errorOutput = '';
    
    cProgram.stdin.write(input);
    cProgram.stdin.end();
    
    cProgram.stdout.on('data', (data) => {
        output += data.toString();
    });
    
    cProgram.stderr.on('data', (data) => {
        errorOutput += data.toString();
    });
    
    cProgram.on('close', (code) => {
        console.log(`C program finished with code: ${code}`);
        
        if (code !== 0) {
            console.error('Error:', errorOutput);
            return res.status(500).json({ error: 'Algorithm failed', details: errorOutput, output: output });
        }
        
        // Parse JSON output from C program
        const map = { dfs: 'DFS', bfs: 'BFS', astar: 'A*' };
        const algoName = map[algorithm?.toLowerCase?.()] || algorithm?.toUpperCase?.() || 'DFS';
        const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const algoEscaped = escapeRegex(algoName);
        const jsonPattern = new RegExp(`===JSON_${algoEscaped}_START===([\\s\\S]*?)===JSON_${algoEscaped}_END===`);
        const jsonMatch = output.match(jsonPattern);
        
        if (!jsonMatch) {
            console.error('Could not find JSON output for', algoName);
            console.log('Output:', output);
            return res.status(500).json({ error: 'Could not parse JSON output', output: output });
        }
        
        try {
            const result = JSON.parse(jsonMatch[1]);
            console.log(`Result: ${result.pathLength} steps, ${result.nodesExplored} nodes`);
            res.json(result);
        } catch (err) {
            console.error('JSON parse error:', err);
            return res.status(500).json({ error: 'Invalid JSON from C program', details: err.message });
        }
    });
    
    cProgram.on('error', (err) => {
        console.error('Failed to start C program:', err);
        res.status(500).json({ error: 'Failed to start C program', details: err.message });
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`\nMaze Solver Server Running`);
    console.log(`Open: http://localhost:${PORT}`);
    console.log(`\nC algorithms connected to web interface\n`);
});
