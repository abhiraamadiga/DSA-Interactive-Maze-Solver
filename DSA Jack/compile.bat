:: ============================================================================
:: FILE: compile.bat
:: 
:: PURPOSE:
::   Batch script to compile the C maze solver program using GCC (MinGW).
::   Uses MULTI-FILE approach with separate compilation for each module.
:: 
:: REQUIREMENTS:
::   - MinGW/GCC installed and in system PATH
::   - Source files: main.c, maze_solver.c, maze_utils.c, data_structures.c
::   - Header file: include\maze_solver.h
:: 
:: OUTPUT:
::   - Executable: bin\maze_solver.exe
:: 
:: COMPILATION FLAGS:
::   -c              : Compile only (create object files)
::   -o              : Output file location
::   -Iinclude       : Include directory for headers
::   -lm             : Link math library (for abs() function)
::   -Wall           : Enable all warnings
::   -Wextra         : Enable extra warnings
:: 
:: USAGE:
::   Simply run: compile.bat
:: ============================================================================

@echo off
echo ========================================
echo   Maze Solver Compilation
echo   Multi-File Approach
echo ========================================
echo.

:: Create bin directory if it doesn't exist
if not exist bin mkdir bin

:: Compile each source file to object file
echo [1/4] Compiling main.c...
gcc -c src\main.c -o bin\main.o -Iinclude -Wall -Wextra
if %errorlevel% neq 0 (
    echo ERROR: Compilation of main.c failed
    pause
    exit /b 1
)
echo       SUCCESS: main.o created

echo [2/4] Compiling maze_solver.c...
gcc -c src\maze_solver.c -o bin\maze_solver.o -Iinclude -Wall -Wextra
if %errorlevel% neq 0 (
    echo ERROR: Compilation of maze_solver.c failed
    pause
    exit /b 1
)
echo       SUCCESS: maze_solver.o created

echo [3/4] Compiling maze_utils.c...
gcc -c src\maze_utils.c -o bin\maze_utils.o -Iinclude -Wall -Wextra
if %errorlevel% neq 0 (
    echo ERROR: Compilation of maze_utils.c failed
    pause
    exit /b 1
)
echo       SUCCESS: maze_utils.o created

echo [4/4] Compiling data_structures.c...
gcc -c src\data_structures.c -o bin\data_structures.o -Iinclude -Wall -Wextra
if %errorlevel% neq 0 (
    echo ERROR: Compilation of data_structures.c failed
    pause
    exit /b 1
)
echo       SUCCESS: data_structures.o created

echo.
echo [5/5] Linking object files...
gcc bin\main.o bin\maze_solver.o bin\maze_utils.o bin\data_structures.o -o bin\maze_solver.exe -lm
if %errorlevel% neq 0 (
    echo ERROR: Linking failed
    pause
    exit /b 1
)
echo       SUCCESS: maze_solver.exe created

echo.
echo ========================================
echo   Compilation Complete!
echo ========================================
echo.
echo Project Structure:
echo   src\main.c            - Main entry point
echo   src\maze_solver.c     - Algorithm implementations (DFS, BFS, A*)
echo   src\maze_utils.c      - Utility functions and I/O
echo   src\data_structures.c - Stack and Queue implementations
echo   include\maze_solver.h - Function declarations and structures
echo   bin\maze_solver.exe   - Final executable
echo.
echo Object Files Created:
echo   bin\main.o
echo   bin\maze_solver.o
echo   bin\maze_utils.o
echo   bin\data_structures.o
echo.
echo Key Features:
echo   - No global variables (all data passed via parameters)
echo   - Dynamic memory allocation (malloc/free)
echo   - Proper error handling and boundary checks
echo   - Memory leak prevention
echo   - Multi-file modular approach
echo.
echo Usage:
echo   bin\maze_solver.exe ^< input.txt
echo.
pause
