const Chessground = require("chessgroundx").Chessground;
import Module from "ffish-es6";

const VARIANT = "xiangqi-doublemove";
const RANKS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  ":",
  ";",
  "<",
  "=",
  ">",
  "?",
  "@",
];

function toCgKey(sq) {
  return sq.charAt(0) + RANKS[parseInt(sq.substring(1), 10) - 1];
}

function fromCgKey(key) {
  const rankIdx = RANKS.indexOf(key.charAt(1));
  return key.charAt(0) + String(rankIdx + 1);
}

function isPassMove(uci) {
  const m = uci.match(/[a-z]+[0-9]+/g);
  return m && m.length === 2 && m[0] === m[1];
}

function getDests(board) {
  const dests = new Map();
  const legal = board.legalMoves().trim();
  if (!legal) return dests;
  for (const mv of legal.split(/\s+/)) {
    const m = mv.match(/^([a-z]+[0-9]+)([a-z]+[0-9]+)/);
    if (!m) continue;
    const orig = toCgKey(m[1]);
    const dest = toCgKey(m[2]);
    if (!dests.has(orig)) dests.set(orig, []);
    dests.get(orig).push(dest);
  }
  return dests;
}

function getCheckSquares(board) {
  if (!board.isCheck()) return [];
  const pieces = board.fen().split(" ")[0].split("/");
  const kingChar = board.turn() ? "K" : "k";
  for (let r = 0; r < pieces.length; r++) {
    let file = 0;
    for (const ch of pieces[r]) {
      if (ch >= "0" && ch <= "9") {
        file += parseInt(ch, 10);
      } else {
        if (ch === kingChar) {
          const sq = String.fromCharCode(97 + file) + String(10 - r);
          return [toCgKey(sq)];
        }
        file++;
      }
    }
  }
  return [];
}

let ffish = null;
let board = null;
let cg = null;
let mode = "you-vs-bot"; // "you-vs-you" | "you-vs-bot" | "bot-vs-you"
let botMoveTime = 1000;
let moveHistory = []; // { uci, san, phaseBefore }
let gameGeneration = 0;

// WebSocket native engine state
let ws = null;
let wsReady = false;
let botReady = false;
let botThinking = false;
let engineId = "Fairy-Stockfish (Native)";
let engineCmd = "/usr/local/bin/stockfish";
let engineWd = "/app";
let engineOptions = [{ name: "VariantPath", current: "/app/variants.ini" }];
let stdoutBuf = "";

const elBoard = document.getElementById("board");
const elStatus = document.getElementById("status-text");
const elSubStatus = document.getElementById("substatus-text");
const elEngineStatus = document.getElementById("engine-status");
const elMoveList = document.getElementById("move-list");
const elFen = document.getElementById("fen-text");
const elThinkTime = document.getElementById("think-time");
const btnUndo = document.getElementById("btn-undo");
const btnNewGame = document.getElementById("btn-new-game");
const btnFlip = document.getElementById("btn-flip");
const modeButtons = document.querySelectorAll("[data-mode]");

function getPhase(fen) {
  const parts = fen.split(" ");
  if (parts.length >= 5 && (parts[4] === "p1" || parts[4] === "p2")) {
    return parts[4];
  }
  return "p0";
}

function isHumanTurn() {
  if (!board || board.isGameOver()) return false;
  const redTurn = board.turn();
  if (mode === "you-vs-you") return true;
  if (mode === "you-vs-bot") return redTurn;
  if (mode === "bot-vs-you") return !redTurn;
  return true;
}

function isBotTurn() {
  if (!board || board.isGameOver()) return false;
  const redTurn = board.turn();
  if (mode === "you-vs-bot") return !redTurn;
  if (mode === "bot-vs-you") return redTurn;
  return false;
}

function updateEngineBadge(text, ok) {
  elEngineStatus.textContent = text;
  elEngineStatus.className = "badge " + (ok ? "badge-ok" : "badge-warn");
}

function connectEngine() {
  const port = window.location.port ? Number(window.location.port) + 1 : 5016;
  const code = String(Math.floor(Math.random() * 100000));
  ws = new WebSocket(`ws://${window.location.hostname}:${port}`);

  ws.onopen = () => {
    ws.send(`CONNECT\x10${code}`);
  };

  ws.onmessage = (ev) => {
    const raw = ev.data;
    if (typeof raw !== "string") return;
    if (!wsReady) {
      if (raw === code) {
        wsReady = true;
        ws.send("READYOK");
      }
      return;
    }
    const msg = raw.split("\x10");
    if (msg[0] === "UPDATE_DATA") {
      ws.send("GET_ENGINE_LIST");
    } else if (msg[0] === "ENGINE_LIST") {
      const entries = (msg[1] || "").split("\x01");
      for (const e of entries) {
        const parts = e.split(";");
        if (parts.length === 5 && parts[0]) {
          engineId = parts[0];
          engineCmd = parts[1];
          engineWd = parts[2];
          engineOptions = parts[4]
            .split(",")
            .map((p) => p.split("="))
            .filter((p) => p.length === 2)
            .map(([name, current]) => ({ name, current }));
          break;
        }
      }
      ws.send(
        `LOAD_ENGINE\x10${engineId}\x10WHITE\x10UCI\x10${engineCmd}\x10${engineWd}\x1015000`,
      );
    } else if (
      msg[0] === "ENGINE_STDOUT" &&
      msg[1] === engineId &&
      msg[2] === "WHITE"
    ) {
      stdoutBuf += msg[3].replace(/\r\n|\r/g, "\n");
      let nl;
      while ((nl = stdoutBuf.indexOf("\n")) >= 0) {
        const line = stdoutBuf.slice(0, nl).trim();
        stdoutBuf = stdoutBuf.slice(nl + 1);
        handleEngineLine(line);
      }
    } else if (msg[0] === "ERROR") {
      updateEngineBadge("Engine Error", false);
      botReady = false;
      botThinking = false;
    }
  };

  ws.onclose = () => {
    wsReady = false;
    botReady = false;
    botThinking = false;
    updateEngineBadge("Engine Disconnected", false);
  };
}

function sendUci(cmd) {
  if (ws && wsReady) {
    ws.send(`POST_MSG\x10${engineId}\x10WHITE\x10${cmd}`);
  }
}

let engineLoadingStage = 0; // 0=init, 1=wait_readyok, 2=ready
function handleEngineLine(line) {
  if (!line) return;
  if (engineLoadingStage === 0 && line === "uciok") {
    engineLoadingStage = 1;
    for (const opt of engineOptions) {
      sendUci(`setoption name ${opt.name} value ${opt.current}`);
    }
    sendUci(`setoption name UCI_Variant value ${VARIANT}`);
    sendUci("isready");
  } else if (engineLoadingStage === 1 && line === "readyok") {
    engineLoadingStage = 2;
    ws.send(`ENGINE_READY\x10${engineId}\x10WHITE`);
    sendUci("ucinewgame");
    botReady = true;
    updateEngineBadge("Bot Ready (Native)", true);
    maybeTriggerNextAction(gameGeneration);
  } else if (line.startsWith("bestmove")) {
    const parts = line.split(/\s+/);
    const best = parts[1];
    if (!botThinking) return;
    botThinking = false;
    if (best && best !== "(none)" && best !== "0000" && isBotTurn()) {
      applyMove(best);
    } else {
      render();
    }
  }
}

function requestBotMove() {
  if (!botReady || botThinking || !isBotTurn()) return;
  botThinking = true;
  const moves = moveHistory.map((m) => m.uci).join(" ");
  if (moves) {
    sendUci(`position startpos moves ${moves}`);
  } else {
    sendUci("position startpos");
  }
  sendUci(`go movetime ${botMoveTime}`);
  render();
}

function applyMove(uci) {
  const fenBefore = board.fen();
  const phaseBefore = getPhase(fenBefore);
  const san = board.sanMove(uci);
  if (!board.push(uci)) return false;
  moveHistory.push({ uci, san, phaseBefore });
  render();
  maybeTriggerNextAction(gameGeneration);
  return true;
}

function maybeTriggerNextAction(gen) {
  if (gen !== gameGeneration || !board || board.isGameOver()) return;
  const legalStr = board.legalMoves().trim();
  if (legalStr && !legalStr.includes(" ") && isPassMove(legalStr)) {
    setTimeout(() => {
      if (gen !== gameGeneration || !board || board.isGameOver()) return;
      if (board.legalMoves().trim() === legalStr) {
        applyMove(legalStr);
      }
    }, 80);
    return;
  }
  if (isBotTurn()) {
    setTimeout(() => {
      if (gen === gameGeneration) requestBotMove();
    }, 80);
  }
}

function renderMoveList() {
  elMoveList.innerHTML = "";
  const visible = moveHistory.filter((m) => !isPassMove(m.uci));
  let i = 0;
  let turnNum = 1;
  while (i < visible.length) {
    const row = document.createElement("div");
    row.className = "move-row";

    const num = document.createElement("span");
    num.className = "move-num";
    num.textContent = `${turnNum}.`;
    row.appendChild(num);

    const redMoves = document.createElement("span");
    redMoves.className = "move-cell move-red";
    if (visible[i]) {
      let text = visible[i].san || visible[i].uci;
      i++;
      if (i < visible.length && visible[i].phaseBefore === "p2") {
        text += ` → ${visible[i].san || visible[i].uci}`;
        i++;
      }
      redMoves.textContent = text;
    }
    row.appendChild(redMoves);

    const blackMove = document.createElement("span");
    blackMove.className = "move-cell move-black";
    if (i < visible.length && visible[i].phaseBefore === "p0") {
      blackMove.textContent = visible[i].san || visible[i].uci;
      i++;
    }
    row.appendChild(blackMove);

    elMoveList.appendChild(row);
    turnNum++;
  }
  elMoveList.scrollTop = elMoveList.scrollHeight;
}

function render() {
  if (!board || !cg) return;
  const fen = board.fen();
  const phase = getPhase(fen);
  const redTurn = board.turn();
  const gameOver = board.isGameOver();
  const dests = isHumanTurn() ? getDests(board) : new Map();

  let lastMove;
  if (moveHistory.length > 0) {
    const last = moveHistory[moveHistory.length - 1].uci;
    const sqs = last.match(/[a-z]+[0-9]+/g);
    if (sqs && sqs.length === 2) {
      lastMove = [toCgKey(sqs[0]), toCgKey(sqs[1])];
    }
  }

  cg.set({
    fen,
    turnColor: redTurn ? "white" : "black",
    check: getCheckSquares(board),
    lastMove,
    movable: {
      free: false,
      color: isHumanTurn() ? (redTurn ? "white" : "black") : undefined,
      dests,
      showDests: true,
    },
  });

  if (gameOver) {
    const res = board.result();
    elStatus.textContent =
      res === "1-0"
        ? "Game Over — Red Wins!"
        : res === "0-1"
          ? "Game Over — Black Wins!"
          : "Game Over — Draw";
    elStatus.className = "status-text status-end";
    elSubStatus.textContent = `Result: ${res}`;
  } else if (phase === "p1") {
    elStatus.textContent = "Red Double-Move: Advancing to Step 2...";
    elStatus.className = "status-text status-red";
    elSubStatus.textContent = "Black mandatory pass";
  } else if (phase === "p2") {
    elStatus.textContent = redTurn
      ? isBotTurn()
        ? "Red Bot Thinking — Step 2 (Soldier only)..."
        : "Red's Turn — Step 2 (Soldier only)"
      : "Black's Turn";
    elStatus.className = "status-text status-step2";
    elSubStatus.textContent = "Second move must be a Soldier";
  } else if (redTurn) {
    elStatus.textContent = isBotTurn()
      ? "Red Bot Thinking — Step 1..."
      : "Red's Turn — Step 1 (Any piece)";
    elStatus.className = "status-text status-red";
    elSubStatus.textContent = "Move any piece, then move a Soldier";
  } else {
    elStatus.textContent = isBotTurn()
      ? "Black Bot Thinking..."
      : "Black's Turn";
    elStatus.className = "status-text status-black";
    elSubStatus.textContent = "Standard Xiangqi move";
  }

  elFen.textContent = fen;
  btnUndo.disabled = moveHistory.length === 0;
  renderMoveList();
}

function startNewGame(newMode) {
  if (newMode) mode = newMode;
  gameGeneration++;
  if (botThinking) {
    sendUci("stop");
    botThinking = false;
  }
  sendUci("ucinewgame");
  board.delete();
  board = new ffish.Board(VARIANT);
  moveHistory = [];

  modeButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });

  if (mode === "bot-vs-you") {
    cg.set({ orientation: "black" });
  } else {
    cg.set({ orientation: "white" });
  }

  render();
  maybeTriggerNextAction(gameGeneration);
}

function undoMove() {
  if (moveHistory.length === 0) return;
  gameGeneration++;
  if (botThinking) {
    sendUci("stop");
    botThinking = false;
  }

  board.pop();
  moveHistory.pop();

  while (moveHistory.length > 0) {
    const lastUci = moveHistory[moveHistory.length - 1].uci;
    if (isPassMove(lastUci) || !isHumanTurn()) {
      board.pop();
      moveHistory.pop();
    } else {
      break;
    }
  }

  render();
  if (isBotTurn()) {
    maybeTriggerNextAction(gameGeneration);
  }
}

new Module({ locateFile: (f) => "./" + f }).then((loaded) => {
  ffish = loaded;
  board = new ffish.Board(VARIANT);
  cg = Chessground(elBoard, {
    dimensions: { width: 9, height: 10 },
    variant: VARIANT,
    fen: board.fen(),
    orientation: "white",
    coordinates: true,
    notation: 6,
    movable: {
      free: false,
      color: "white",
      dests: getDests(board),
      showDests: true,
      events: {
        after: (orig, dest) => {
          const uci = fromCgKey(orig) + fromCgKey(dest);
          applyMove(uci);
        },
      },
    },
    draggable: { enabled: true },
    selectable: { enabled: true },
  });

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => startNewGame(btn.dataset.mode));
  });
  btnNewGame.addEventListener("click", () => startNewGame());
  btnUndo.addEventListener("click", undoMove);
  btnFlip.addEventListener("click", () => cg.toggleOrientation());
  elThinkTime.addEventListener("change", () => {
    botMoveTime = parseInt(elThinkTime.value, 10) || 1000;
  });

  render();
  connectEngine();
});
