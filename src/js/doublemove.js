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

const I18N = {
  zh: {
    title: "五个兵双步象棋",
    subtitle: "红方仅帅仕相五兵、每回合走两步（第二步走兵）vs 黑方标准象棋",
    modeYouVsYou: "双人对弈 (You vs You)",
    modeYouVsBot: "人机 · 执红先手 (You vs Bot)",
    modeBotVsYou: "人机 · 执黑后手 (Bot vs You)",
    newGame: "新对局",
    undo: "悔棋",
    flip: "翻转棋盘",
    botTime: "思考时间：",
    engineLoading: "正在加载本地引擎 (WASM)...",
    engineReady: "本地引擎就绪 (WASM)",
    engineError: "本地引擎加载失败",
    statusLoading: "加载中...",
    statusOverRed: "对局结束 — 红方胜！",
    statusOverBlack: "对局结束 — 黑方胜！",
    statusOverDraw: "对局结束 — 和棋",
    resultLabel: "结果：",
    statusP1: "红方双步：正在进入第二步...",
    subP1: "黑方强制停着过渡",
    statusRedStep2Bot: "红方 AI 思考中 — 第二步（只能走兵）...",
    statusRedStep2Human: "红方回合 — 第二步（只能走兵）",
    subStep2: "第二步必须走兵（同一兵可连走两步）",
    statusRedStep1Bot: "红方 AI 思考中 — 第一步...",
    statusRedStep1Human: "红方回合 — 第一步（任意棋子）",
    subStep1: "先走任意己方棋子，再走一步兵",
    statusBlackBot: "黑方 AI 思考中...",
    statusBlackHuman: "黑方回合",
    subBlack: "标准中国象棋走法",
    rulesTitle: "规则说明",
    rulesList: [
      "<strong>双方兵力：</strong>红方只有「帅、双士、双相、五个兵」；黑方为标准中国象棋完整开局（车马炮相士将卒）。",
      "<strong>红方双步：</strong>红方每回合走 2 步。第一步可走任意己方棋子；第二步<strong>只能走兵</strong>（同一个兵可以连走两步）。",
      "<strong>短时被将/对脸：</strong>红方走完第一步后，允许短暂处于被将军或帅将对脸状态，只要第二步走兵能够解除即可。",
      "<strong>无兵或无合法兵着：</strong>若红方已无兵，或有兵但没有任何合法兵着（且未被将军），则跳过第二步直接轮到黑方。",
      "<strong>胜负判定：</strong>红方走完第二步后再判定胜负；困毙（无合法着法）判负，三次重复局面判和。",
    ],
  },
  en: {
    title: "Five-Soldier Double-Move Xiangqi",
    subtitle:
      "Red (King, Advisors, Elephants, 5 Soldiers) moves twice per turn vs standard Black Xiangqi",
    modeYouVsYou: "You vs You",
    modeYouVsBot: "You vs Bot",
    modeBotVsYou: "Bot vs You",
    newGame: "New Game",
    undo: "Undo",
    flip: "Flip",
    botTime: "Bot:",
    engineLoading: "Loading Local Engine (WASM)...",
    engineReady: "Local Bot Ready (WASM)",
    engineError: "Local Engine Error",
    statusLoading: "Loading...",
    statusOverRed: "Game Over — Red Wins!",
    statusOverBlack: "Game Over — Black Wins!",
    statusOverDraw: "Game Over — Draw",
    resultLabel: "Result: ",
    statusP1: "Red Double-Move: Advancing to Step 2...",
    subP1: "Black mandatory pass",
    statusRedStep2Bot: "Red Bot Thinking — Step 2 (Soldier only)...",
    statusRedStep2Human: "Red's Turn — Step 2 (Soldier only)",
    subStep2: "Second move must be a Soldier (same Soldier may move twice)",
    statusRedStep1Bot: "Red Bot Thinking — Step 1...",
    statusRedStep1Human: "Red's Turn — Step 1 (Any piece)",
    subStep1: "Move any Red piece, then move a Soldier",
    statusBlackBot: "Black Bot Thinking...",
    statusBlackHuman: "Black's Turn",
    subBlack: "Standard Xiangqi move",
    rulesTitle: "Game Rules",
    rulesList: [
      "<strong>Starting Army:</strong> Red starts with only King, 2 Advisors, 2 Elephants, and 5 Soldiers; Black starts with a full standard Xiangqi army.",
      "<strong>Red Double-Move:</strong> Red makes 2 moves per turn. Step 1 can move any Red piece; Step 2 <strong>must move a Soldier</strong> (the same Soldier may move twice).",
      "<strong>Temporary Check / Flying General:</strong> Red may remain in check or facing the opposing General after Step 1, provided Step 2 resolves it.",
      "<strong>No Soldiers / No Legal Soldier Moves:</strong> If Red has no Soldiers left, or has Soldiers with no legal moves (and is not in check), Step 2 is skipped.",
      "<strong>Win / Loss:</strong> Adjudicated after Red completes Step 2. Stalemate (no legal moves) is a loss; 3-fold repetition is a draw.",
    ],
  },
};

let lang = "zh";

function t(key) {
  return (I18N[lang] && I18N[lang][key]) || I18N.zh[key] || key;
}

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

// Web Worker WASM search state
let worker = null;
let botReady = false;
let botThinking = false;
let searchSeq = 0;
let activeSearchId = 0;

const elBoard = document.getElementById("board");
const elTitle = document.getElementById("page-title");
const elSubtitle = document.getElementById("page-subtitle");
const elStatus = document.getElementById("status-text");
const elSubStatus = document.getElementById("substatus-text");
const elEngineStatus = document.getElementById("engine-status");
const elMoveList = document.getElementById("move-list");
const elFen = document.getElementById("fen-text");
const elThinkTime = document.getElementById("think-time");
const elBotLabel = document.getElementById("bot-time-label");
const elRulesTitle = document.getElementById("rules-title");
const elRulesList = document.getElementById("rules-list");
const btnUndo = document.getElementById("btn-undo");
const btnNewGame = document.getElementById("btn-new-game");
const btnFlip = document.getElementById("btn-flip");
const btnLang = document.getElementById("btn-lang");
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

function updateEngineBadge() {
  if (botReady) {
    elEngineStatus.textContent = t("engineReady");
    elEngineStatus.className = "badge badge-ok";
  } else {
    elEngineStatus.textContent = t("engineLoading");
    elEngineStatus.className = "badge badge-warn";
  }
}

function applyI18n() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.title = t("title");
  elTitle.textContent = t("title");
  elSubtitle.textContent = t("subtitle");
  document.querySelector('[data-mode="you-vs-you"]').textContent =
    t("modeYouVsYou");
  document.querySelector('[data-mode="you-vs-bot"]').textContent =
    t("modeYouVsBot");
  document.querySelector('[data-mode="bot-vs-you"]').textContent =
    t("modeBotVsYou");
  btnNewGame.textContent = t("newGame");
  btnUndo.textContent = t("undo");
  btnFlip.textContent = t("flip");
  elBotLabel.textContent = t("botTime");
  btnLang.textContent = lang === "zh" ? "English" : "中文";
  elRulesTitle.textContent = t("rulesTitle");
  elRulesList.innerHTML = t("rulesList")
    .map((item) => `<li>${item}</li>`)
    .join("");
  updateEngineBadge();
  render();
}

function initWorker() {
  worker = new Worker("./lib/doublemove.worker.js");
  worker.onmessage = (ev) => {
    const data = ev.data || {};
    if (data.type === "ready") {
      botReady = true;
      updateEngineBadge();
      maybeTriggerNextAction(gameGeneration);
    } else if (data.type === "result") {
      if (data.id !== activeSearchId || !botThinking) return;
      botThinking = false;
      const best = data.bestmove;
      if (best && best !== "(none)" && best !== "0000" && isBotTurn()) {
        applyMove(best);
      } else {
        render();
      }
    }
  };
  worker.onerror = () => {
    botReady = false;
    botThinking = false;
    elEngineStatus.textContent = t("engineError");
    elEngineStatus.className = "badge badge-warn";
  };
}

function requestBotMove() {
  if (!botReady || botThinking || !isBotTurn()) return;
  botThinking = true;
  activeSearchId = ++searchSeq;
  const moves = moveHistory.map((m) => m.uci).join(" ");
  worker.postMessage({
    id: activeSearchId,
    type: "search",
    variant: VARIANT,
    fen: "",
    moves,
    movetime: botMoveTime,
  });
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
        ? t("statusOverRed")
        : res === "0-1"
          ? t("statusOverBlack")
          : t("statusOverDraw");
    elStatus.className = "status-text status-end";
    elSubStatus.textContent = `${t("resultLabel")}${res}`;
  } else if (phase === "p1") {
    elStatus.textContent = t("statusP1");
    elStatus.className = "status-text status-red";
    elSubStatus.textContent = t("subP1");
  } else if (phase === "p2") {
    elStatus.textContent = redTurn
      ? isBotTurn()
        ? t("statusRedStep2Bot")
        : t("statusRedStep2Human")
      : t("statusBlackHuman");
    elStatus.className = "status-text status-step2";
    elSubStatus.textContent = t("subStep2");
  } else if (redTurn) {
    elStatus.textContent = isBotTurn()
      ? t("statusRedStep1Bot")
      : t("statusRedStep1Human");
    elStatus.className = "status-text status-red";
    elSubStatus.textContent = t("subStep1");
  } else {
    elStatus.textContent = isBotTurn()
      ? t("statusBlackBot")
      : t("statusBlackHuman");
    elStatus.className = "status-text status-black";
    elSubStatus.textContent = t("subBlack");
  }

  elFen.textContent = fen;
  btnUndo.disabled = moveHistory.length === 0;
  renderMoveList();
}

function startNewGame(newMode) {
  if (newMode) mode = newMode;
  gameGeneration++;
  activeSearchId = ++searchSeq;
  botThinking = false;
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
  activeSearchId = ++searchSeq;
  botThinking = false;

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

const mainWasmUrl = new URL("./ffish.wasm", window.location.href).href;
new Module({
  locateFile: (f) => (f.endsWith(".wasm") ? mainWasmUrl : "./" + f),
}).then((loaded) => {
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
  btnLang.addEventListener("click", () => {
    lang = lang === "zh" ? "en" : "zh";
    applyI18n();
  });
  elThinkTime.addEventListener("change", () => {
    botMoveTime = parseInt(elThinkTime.value, 10) || 1000;
  });

  applyI18n();
  initWorker();
});
