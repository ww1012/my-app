<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import {
  COLS, ROWS, COLORS, SHAPES,
  createBoard, randomPiece, getCells, isValid,
  mergePiece, clearLines, scoreForLines, levelForLines, speedForLevel,
} from './tetris.js'

const board = ref(createBoard())
const current = ref(null)
const nextPiece = ref(randomPiece())
const score = ref(0)
const totalLines = ref(0)
const level = ref(0)
const gameOver = ref(false)
const paused = ref(false)
const started = ref(false)

let timer = null

// 用于渲染的棋盘 = 已固定方块 + 当前下落方块
const displayBoard = computed(() => {
  const grid = board.value.map(row => [...row])
  if (current.value) {
    getCells(current.value).forEach(([r, c]) => {
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
        grid[r][c] = current.value.color
      }
    })
  }
  return grid
})

// 下一个方块预览 (4x4 网格)
const nextGrid = computed(() => {
  const grid = Array.from({ length: 4 }, () => Array(4).fill(0))
  const p = nextPiece.value
  const cells = SHAPES[p.type].rotations[0]
  cells.forEach(([r, c]) => { grid[r][c] = p.color })
  return grid
})

function spawn() {
  current.value = nextPiece.value
  current.value.row = 0
  current.value.col = Math.floor((COLS - 4) / 2)
  nextPiece.value = randomPiece()
  // 若一出生就碰撞 => 游戏结束
  if (!isValid(current.value, board.value)) {
    endGame()
  }
}

function tick() {
  if (paused.value || gameOver.value || !current.value) return
  move(1, 0) || lockPiece()
}

// 尝试移动;成功返回 true
function move(dr, dc) {
  const moved = { ...current.value, row: current.value.row + dr, col: current.value.col + dc }
  if (isValid(moved, board.value)) {
    current.value = moved
    return true
  }
  return false
}

function rotate() {
  if (!current.value || paused.value || gameOver.value) return
  const rotations = SHAPES[current.value.type].rotations
  const nextRot = (current.value.rotation + 1) % rotations.length
  // 尝试旋转,配合踢墙 (wall kick)
  for (const offset of [0, -1, 1, -2, 2]) {
    const rotated = { ...current.value, rotation: nextRot, col: current.value.col + offset }
    if (isValid(rotated, board.value)) {
      current.value = rotated
      return
    }
  }
}

function lockPiece() {
  board.value = mergePiece(current.value, board.value)
  const { board: cleared, lines } = clearLines(board.value)
  board.value = cleared
  if (lines > 0) {
    score.value += scoreForLines(lines, level.value)
    totalLines.value += lines
    const newLevel = levelForLines(totalLines.value)
    if (newLevel !== level.value) {
      level.value = newLevel
      restartTimer()
    }
  }
  spawn()
}

function hardDrop() {
  if (!current.value || paused.value || gameOver.value) return
  while (move(1, 0)) { /* 一直下落到底 */ }
  lockPiece()
}

function restartTimer() {
  if (timer) clearInterval(timer)
  timer = setInterval(tick, speedForLevel(level.value))
}

function startGame() {
  board.value = createBoard()
  score.value = 0
  totalLines.value = 0
  level.value = 0
  gameOver.value = false
  paused.value = false
  started.value = true
  nextPiece.value = randomPiece()
  spawn()
  restartTimer()
}

function togglePause() {
  if (gameOver.value || !started.value) return
  paused.value = !paused.value
}

function endGame() {
  gameOver.value = true
  if (timer) clearInterval(timer)
}

function handleKey(e) {
  if (!started.value) {
    if (e.key === 'Enter' || e.key === ' ') startGame()
    return
  }
  switch (e.key) {
    case 'ArrowLeft':  e.preventDefault(); if (!paused.value) move(0, -1); break
    case 'ArrowRight': e.preventDefault(); if (!paused.value) move(0, 1); break
    case 'ArrowDown':  e.preventDefault(); if (!paused.value && move(1, 0)) score.value += 1; break
    case 'ArrowUp':    e.preventDefault(); rotate(); break
    case ' ':          e.preventDefault(); hardDrop(); break
    case 'p': case 'P': togglePause(); break
    case 'r': case 'R': startGame(); break
  }
}

onMounted(() => window.addEventListener('keydown', handleKey))
onUnmounted(() => {
  window.removeEventListener('keydown', handleKey)
  if (timer) clearInterval(timer)
})
</script>

<template>
  <div class="game">
    <h1>俄罗斯方块</h1>

    <div class="layout">
      <!-- 主棋盘 -->
      <div class="board-wrap">
        <div class="board">
          <div v-for="(row, r) in displayBoard" :key="r" class="row">
            <div
              v-for="(cell, c) in row"
              :key="c"
              class="cell"
              :class="{ filled: cell !== 0 }"
              :style="{ background: cell !== 0 ? COLORS[cell] : '' }"
            />
          </div>
        </div>

        <!-- 覆盖层:开始 / 暂停 / 结束 -->
        <div v-if="!started" class="overlay">
          <p>方向键移动 · ↑ 旋转 · 空格速降</p>
          <button @click="startGame">开始游戏</button>
        </div>
        <div v-else-if="gameOver" class="overlay">
          <p class="big">游戏结束</p>
          <p>得分 {{ score }}</p>
          <button @click="startGame">再来一局</button>
        </div>
        <div v-else-if="paused" class="overlay">
          <p class="big">已暂停</p>
          <button @click="togglePause">继续</button>
        </div>
      </div>

      <!-- 侧边信息 -->
      <div class="sidebar">
        <div class="panel">
          <span class="label">得分</span>
          <span class="value">{{ score }}</span>
        </div>
        <div class="panel">
          <span class="label">消行</span>
          <span class="value">{{ totalLines }}</span>
        </div>
        <div class="panel">
          <span class="label">等级</span>
          <span class="value">{{ level }}</span>
        </div>

        <div class="panel next">
          <span class="label">下一个</span>
          <div class="next-grid">
            <div v-for="(row, r) in nextGrid" :key="r" class="row">
              <div
                v-for="(cell, c) in row"
                :key="c"
                class="mini-cell"
                :style="{ background: cell !== 0 ? COLORS[cell] : '' }"
              />
            </div>
          </div>
        </div>

        <div class="controls-hint">
          <p>← → 移动</p>
          <p>↑ 旋转</p>
          <p>↓ 加速</p>
          <p>空格 速降</p>
          <p>P 暂停 · R 重开</p>
        </div>
      </div>
    </div>

    <!-- 移动端触控按钮 -->
    <div class="touch-controls">
      <button @click="move(0, -1)">←</button>
      <button @click="rotate">旋转</button>
      <button @click="move(0, 1)">→</button>
      <button @click="move(1, 0)">↓</button>
      <button @click="hardDrop">速降</button>
      <button @click="togglePause">暂停</button>
    </div>
  </div>
</template>

<style scoped>
.game {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

h1 {
  font-size: 1.6rem;
  font-weight: 700;
  letter-spacing: 2px;
  background: linear-gradient(90deg, #00f0f0, #a000f0, #f0a000);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.layout {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

.board-wrap {
  position: relative;
}

.board {
  display: grid;
  grid-template-rows: repeat(20, 1fr);
  background: #0d0d1a;
  border: 3px solid #2a2a45;
  border-radius: 6px;
  padding: 3px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.5);
}

.row { display: flex; }

.cell {
  width: 26px;
  height: 26px;
  border: 1px solid rgba(255, 255, 255, 0.03);
  border-radius: 2px;
}

.cell.filled {
  border: 1px solid rgba(255, 255, 255, 0.25);
  box-shadow: inset 0 0 4px rgba(255, 255, 255, 0.3);
}

.overlay {
  position: absolute;
  inset: 0;
  background: rgba(10, 10, 25, 0.9);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  border-radius: 6px;
  text-align: center;
  padding: 20px;
}

.overlay p { font-size: 0.9rem; color: #b0b0c0; }
.overlay .big {
  font-size: 1.8rem;
  font-weight: 700;
  color: #fff;
}

button {
  background: linear-gradient(135deg, #a000f0, #6000c0);
  color: #fff;
  border: none;
  padding: 10px 22px;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.1s, box-shadow 0.2s;
}
button:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(160, 0, 240, 0.4); }
button:active { transform: translateY(0); }

.sidebar {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 120px;
}

.panel {
  background: rgba(42, 42, 69, 0.5);
  border: 1px solid #2a2a45;
  border-radius: 8px;
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.label { font-size: 0.75rem; color: #8888a0; text-transform: uppercase; letter-spacing: 1px; }
.value { font-size: 1.4rem; font-weight: 700; color: #fff; }

.next-grid { margin-top: 6px; }
.mini-cell {
  width: 20px;
  height: 20px;
  border-radius: 2px;
  border: 1px solid rgba(255, 255, 255, 0.04);
}

.controls-hint {
  margin-top: 4px;
  font-size: 0.75rem;
  color: #7a7a95;
  line-height: 1.7;
}

.touch-controls {
  display: none;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
  max-width: 340px;
}
.touch-controls button {
  padding: 12px 16px;
  font-size: 0.9rem;
  background: rgba(42, 42, 69, 0.8);
}

/* 触屏设备显示触控按钮 */
@media (hover: none) and (pointer: coarse) {
  .touch-controls { display: flex; }
  .controls-hint { display: none; }
  .cell { width: 22px; height: 22px; }
}

@media (max-width: 480px) {
  .cell { width: 20px; height: 20px; }
  .mini-cell { width: 16px; height: 16px; }
}
</style>
