// 俄罗斯方块核心逻辑

export const COLS = 10
export const ROWS = 20

// 7 种方块 (tetromino),每个用 4x4 旋转状态定义
// 颜色索引对应 COLORS 数组
export const COLORS = [
  'transparent', // 0 = 空
  '#00f0f0',     // 1 = I
  '#f0f000',     // 2 = O
  '#a000f0',     // 3 = T
  '#00f000',     // 4 = S
  '#f00000',     // 5 = Z
  '#0000f0',     // 6 = J
  '#f0a000',     // 7 = L
]

// 每种方块的各旋转态 (使用相对坐标 [row, col])
export const SHAPES = {
  I: { color: 1, rotations: [
    [[1, 0], [1, 1], [1, 2], [1, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 1], [1, 1], [2, 1], [3, 1]],
  ]},
  O: { color: 2, rotations: [
    [[0, 1], [0, 2], [1, 1], [1, 2]],
  ]},
  T: { color: 3, rotations: [
    [[0, 1], [1, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 1]],
    [[0, 1], [1, 0], [1, 1], [2, 1]],
  ]},
  S: { color: 4, rotations: [
    [[0, 1], [0, 2], [1, 0], [1, 1]],
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[1, 1], [1, 2], [2, 0], [2, 1]],
    [[0, 0], [1, 0], [1, 1], [2, 1]],
  ]},
  Z: { color: 5, rotations: [
    [[0, 0], [0, 1], [1, 1], [1, 2]],
    [[0, 2], [1, 1], [1, 2], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 2]],
    [[0, 1], [1, 0], [1, 1], [2, 0]],
  ]},
  J: { color: 6, rotations: [
    [[0, 0], [1, 0], [1, 1], [1, 2]],
    [[0, 1], [0, 2], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 0], [2, 1]],
  ]},
  L: { color: 7, rotations: [
    [[0, 2], [1, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 0], [1, 1], [1, 2], [2, 0]],
    [[0, 0], [0, 1], [1, 1], [2, 1]],
  ]},
}

const TYPES = Object.keys(SHAPES)

// 创建空棋盘
export function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0))
}

// 随机生成一个新方块
export function randomPiece() {
  const type = TYPES[Math.floor(Math.random() * TYPES.length)]
  const shape = SHAPES[type]
  return {
    type,
    color: shape.color,
    rotation: 0,
    // 初始位置:水平居中,顶部
    row: 0,
    col: Math.floor((COLS - 4) / 2),
  }
}

// 获取方块在棋盘上的绝对格子坐标
export function getCells(piece) {
  const rotations = SHAPES[piece.type].rotations
  const cells = rotations[piece.rotation % rotations.length]
  return cells.map(([r, c]) => [piece.row + r, piece.col + c])
}

// 检测碰撞:是否越界或与已有方块重叠
export function isValid(piece, board) {
  return getCells(piece).every(([r, c]) => {
    if (c < 0 || c >= COLS || r >= ROWS) return false
    if (r < 0) return true // 允许在顶部上方
    return board[r][c] === 0
  })
}

// 将方块固定进棋盘
export function mergePiece(piece, board) {
  const newBoard = board.map(row => [...row])
  getCells(piece).forEach(([r, c]) => {
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
      newBoard[r][c] = piece.color
    }
  })
  return newBoard
}

// 消除满行,返回 { board, lines }
export function clearLines(board) {
  const remaining = board.filter(row => row.some(cell => cell === 0))
  const lines = ROWS - remaining.length
  const newRows = Array.from({ length: lines }, () => Array(COLS).fill(0))
  return { board: [...newRows, ...remaining], lines }
}

// 计分规则(经典 Nintendo 计分)
export function scoreForLines(lines, level) {
  const base = [0, 40, 100, 300, 1200]
  return base[lines] * (level + 1)
}

// 根据消除总行数计算等级
export function levelForLines(totalLines) {
  return Math.floor(totalLines / 10)
}

// 根据等级计算下落间隔(毫秒)
export function speedForLevel(level) {
  return Math.max(80, 800 - level * 70)
}
