// --- Game State Object ---
const gameState = {
    pegA: [],
    pegB: [],
    pegC: [],
    selectedDisk: null,
    selectedPeg: null,
    moveCount: 0,
    timer: 0,
    timerInterval: null,
    isAutoSolving: false,
    diskCount: 3
};

// --- DOM Elements ---
const dom = {
    pegs: document.querySelectorAll('.peg-column'),
    disksContainer: document.querySelector('.disks-container'), // Will be re-assigned
    diskCountSlider: document.getElementById('diskCount'),
    countDisplay: document.getElementById('countDisplay'),
    moveCountDisplay: document.getElementById('moveCount'),
    resetBtn: document.getElementById('resetBtn'),
    autoSolveBtn: document.getElementById('autoSolveBtn'),
    victoryModal: document.getElementById('victoryModal'),
    finalMoves: document.getElementById('finalMoves'),
    finalTime: document.getElementById('finalTime'),
    playAgainBtn: document.getElementById('playAgainBtn'),
    timerDisplay: document.getElementById('timer')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', initGame);

function initGame() {
    setupEventListeners();
    resetGame(3); // Start with default 3 disks
}

function setupEventListeners() {
    // Slider
    dom.diskCountSlider.addEventListener('input', (e) => {
        dom.countDisplay.textContent = e.target.value;
    });
    
    dom.diskCountSlider.addEventListener('change', (e) => {
        const newCount = parseInt(e.target.value);
        resetGame(newCount);
    });

    // Buttons
    dom.resetBtn.addEventListener('click', () => resetGame(gameState.diskCount));
    dom.autoSolveBtn.addEventListener('click', startAutoSolve);
    dom.playAgainBtn.addEventListener('click', () => {
        dom.victoryModal.classList.add('hidden');
        resetGame(gameState.diskCount);
    });

    // Peg Click Events (Delegated)
    dom.pegs.forEach(peg => {
        peg.addEventListener('click', handlePegClick);
    });
}

// --- Game Logic ---

function resetGame(diskCount) {
    stopTimer();
    gameState.diskCount = diskCount;
    gameState.moveCount = 0;
    gameState.selectedDisk = null;
    gameState.selectedPeg = null;
    gameState.isAutoSolving = false;

    // Clear existing disks visually
    document.querySelectorAll('.disk').forEach(d => d.remove());
    
    // Reset internal state arrays
    gameState.pegA = [];
    gameState.pegB = [];
    gameState.pegC = [];

    // Create disks
    const colors = [
        'linear-gradient(135deg, #ff9a9e 0%, #fad0c4 100%)',
        'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)',
        'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
        'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)',
        'linear-gradient(135deg, #d299c2 0%, #fef9d7 100%)',
        'linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)',
        'linear-gradient(135deg, #f6d365 0%, #fda085 100%)',
        'linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)'
    ];

    for (let i = diskCount; i >= 1; i--) {
        const disk = document.createElement('div');
        disk.classList.add('disk');
        disk.style.width = `${40 + (i * 20)}px`; // Smallest to largest
        disk.style.background = colors[(i-1) % colors.length];
        disk.dataset.size = i;
        
        // Add number to disk if space allows
        if (diskCount <= 5) {
            disk.textContent = i;
        }

        // Append to Peg A's container visually
        dom.pegs[0].querySelector('.disks-container').appendChild(disk);
        
        // Push to state array
        gameState.pegA.push(i);
    }

    updateMoveCounter();
    startTimer();
    dom.autoSolveBtn.disabled = false;
    dom.autoSolveBtn.textContent = "Auto Solve";
}

function handlePegClick(e) {
    if (gameState.isAutoSolving) return; // Block clicks during auto-solve

    const peg = e.currentTarget;
    const pegName = peg.dataset.peg;
    const topDisk = peg.querySelector('.disk:last-child'); // Get visual top disk

    // Case 1: No disk is currently selected -> Try to select from this peg
    if (!gameState.selectedDisk) {
        if (topDisk) {
            // Select this disk
            gameState.selectedDisk = topDisk;
            gameState.selectedPeg = pegName;
            topDisk.style.opacity = '0.6';
            topDisk.style.transform = 'translateY(-10px) scale(1.05)'; // Lift effect
        }
    } 
    // Case 2: A disk IS selected -> Try to place it here
    else {
        // If clicking the same peg again -> Deselect
        if (pegName === gameState.selectedPeg) {
            gameState.selectedDisk.style.opacity = '1';
            gameState.selectedDisk.style.transform = 'translateY(0) scale(1)';
            gameState.selectedDisk = null;
            gameState.selectedPeg = null;
            return;
        }

        // Check if move is valid
        const isValid = isValidMove(gameState.selectedPeg, pegName);
        
        if (isValid) {
            moveDisk(gameState.selectedPeg, pegName);
            checkWinCondition();
        } else {
            // Invalid move feedback (optional, could add a shake animation)
            console.log("Invalid move!");
        }

        // Deselect regardless of validity
        gameState.selectedDisk.style.opacity = '1';
        gameState.selectedDisk.style.transform = 'translateY(0) scale(1)';
        gameState.selectedDisk = null;
        gameState.selectedPeg = null;
    }
}

function isValidMove(fromPeg, toPeg) {
    // Can't move to the same peg
    if (fromPeg === toPeg) return false;
    
    // Can't move if no disk is selected
    if (!gameState.selectedDisk) return false;

    // Get the size of the disk we're trying to move
    const diskSize = parseInt(gameState.selectedDisk.dataset.size);
    
    // Get the top disk of the destination peg
    let topDiskSize = Infinity;
    if (gameState[toPeg].length > 0) {
        topDiskSize = gameState[toPeg][gameState[toPeg].length - 1];
    }

    // Valid if destination is empty OR top disk is larger than the one we're moving
    return diskSize < topDiskSize;
}

function moveDisk(fromPeg, toPeg) {
    // 1. Update State Array
    const diskSize = gameState[fromPeg].pop();
    gameState[toPeg].push(diskSize);
    
    // 2. Update Visuals
    const diskElement = dom.pegs[getPegIndex(fromPeg)].querySelector('.disks-container').lastElementChild;
    dom.pegs[getPegIndex(toPeg)].querySelector('.disks-container').appendChild(diskElement);
    
    // 3. Increment Move Counter
    gameState.moveCount++;
    updateMoveCounter();
}

function getPegIndex(pegName) {
    return pegName === 'A' ? 0 : pegName === 'B' ? 1 : 2;
}

// --- Auto Solver (Recursive Algorithm) ---
async function startAutoSolve() {
    if (gameState.isAutoSolving) return;
    
    gameState.isAutoSolving = true;
    dom.autoSolveBtn.disabled = true;
    dom.autoSolveBtn.textContent = "Solving...";
    
    // Clear selection just in case
    if(gameState.selectedDisk) {
        gameState.selectedDisk.style.opacity = '1';
        gameState.selectedDisk = null;
    }

    // Get current state as arrays
    const currentState = {
        A: [...gameState.pegA],
        B: [...gameState.pegB],
        C: [...gameState.pegC]
    };

    // Solve
    await solveHanoi(gameState.diskCount, 'A', 'C', 'B');
    
    // Check if actually won (in case it was already solved)
    checkWinCondition();
    
    dom.autoSolveBtn.disabled = false;
    dom.autoSolveBtn.textContent = "Auto Solve";
    gameState.isAutoSolving = false;
}

function solveHanoi(n, source, target, auxiliary) {
    return new Promise(resolve => {
        if (n === 1) {
            // Base case: Move single disk
            setTimeout(() => {
                if (gameState[source].length > 0) { // Safety check
                    moveDisk(source, target);
                }
                resolve();
            }, 500); // Delay for animation
        } else {
            // Recursive steps
            solveHanoi(n - 1, source, auxiliary, target).then(() => {
                return new Promise(r => setTimeout(r, 500));
            }).then(() => {
                if (gameState[source].length > 0) {
                    moveDisk(source, target);
                }
                return new Promise(r => setTimeout(r, 500));
            }).then(() => {
                return solveHanoi(n - 1, auxiliary, target, source);
            }).then(resolve);
        }
    });
}


// --- Win Condition ---
function checkWinCondition() {
    // Win if all disks are on Peg B or Peg C (not A)
    if (gameState.pegB.length === gameState.diskCount || gameState.pegC.length === gameState.diskCount) {
        // Check if it wasn't auto-solved (or allow auto-solve to trigger win too)
        if (!gameState.isAutoSolving) {
            showVictory();
        } else {
            // If auto-solving, check if we reached the goal state fully
             if (gameState.pegC.length === gameState.diskCount) {
                 showVictory();
             }
        }
    }
}

function showVictory() {
    stopTimer();
    dom.finalMoves.textContent = gameState.moveCount;
    dom.finalTime.textContent = dom.timerDisplay.textContent;
    dom.victoryModal.classList.remove('hidden');
}

// --- UI Updates ---
function updateMoveCounter() {
    dom.moveCountDisplay.textContent = gameState.moveCount;
}

// --- Timer ---
function startTimer() {
    stopTimer(); // Clear existing interval
    gameState.timer = 0;
    updateTimerDisplay();
    gameState.timerInterval = setInterval(() => {
        gameState.timer++;
        updateTimerDisplay();
    }, 1000);
}

function stopTimer() {
    clearInterval(gameState.timerInterval);
}

function updateTimerDisplay() {
    const minutes = Math.floor(gameState.timer / 60).toString().padStart(2, '0');
    const seconds = (gameState.timer % 60).toString().padStart(2, '0');
    dom.timerDisplay.textContent = `${minutes}:${seconds}`;
}