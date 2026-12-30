const Chessground = require("chessgroundx").Chessground;
import Module from "ffish-es6";

const ASSET_VER = "20261230-mix";
let currentVariant = "jieqi"; // "jieqi" | "jieqi-mix"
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
    variantStandard: "标准揭棋（各自洗牌）",
    variantMix: "全盘混洗（红黑混洗）",
    title: "标准揭棋",
    subtitle:
      "非将帅暗子各自随机洗牌、按原位走法起手翻牌、士象翻开可过河（离线终端算力）",
    titleMix: "全盘混洗揭棋",
    subtitleMix:
      "除将帅外全部 30 枚红黑棋子全盘随机混洗，己方地盘可能翻出敌子（离线终端算力）",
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
    statusRedBot: "红方 AI 思考中...",
    statusRedHuman: "红方回合",
    statusBlackBot: "黑方 AI 思考中...",
    statusBlackHuman: "黑方回合",
    subHiddenPrefix: "场上剩余暗子：",
    subHiddenUnit: " 枚",
    rulesTitle: "规则说明",
    rulesList: [
      "<strong>暗子开局：</strong>除双方「帅 / 将」明置外，其余 15 枚棋子背面朝上随机洗牌后摆放在标准象棋初始位置。",
      "<strong>原位走法与翻开：</strong>未翻开的暗子第一步按所处初始格位的棋子走法行棋，落子后立即翻开显示真实身份。",
      "<strong>士象过河：</strong>翻开后的「仕 / 士」可出九宫、「相 / 象」可过河，全盘均可按斜步/田字走法活动。",
      "<strong>信息隔离与离线 AI：</strong>本地 WASM 引擎仅看到已翻开明子与剩余暗子池，通过蒙特卡洛（PIMC）采样思考，完全在浏览器离线运行。",
      "<strong>胜负判定：</strong>将死或困毙（无合法着法）判负，长将/三次重复局面依规则判定。",
    ],
    rulesListMix: [
      "<strong>全盘混洗开局：</strong>除双方「帅 / 将」明置外，红黑双方其余全部 <strong>30 枚棋子合并随机洗牌</strong>，摆放在全部 30 个暗子初始位置——己方地盘也可能翻出敌方棋子！",
      "<strong>操控权限：</strong>玩家只能操控<strong>己方地盘上未翻开的暗子</strong>，以及<strong>全盘已翻开的己方棋子</strong>；若翻出敌方棋子，该子立即归敌方所有。",
      "<strong>原位走法与士象过河：</strong>暗子第一步按所在格位原位走法行棋并翻开；翻开后的「仕 / 士」与「相 / 象」均可过河全盘活动。",
      "<strong>自杀翻牌判定：</strong>若行棋翻出的敌方棋子当场直接攻击己方将/帅，对方可立即吃将获胜。",
      "<strong>信息隔离与离线 AI：</strong>本地 WASM 引擎同样不知道暗子颜色与子力，按全盘剩余红黑暗子池进行 PIMC 采样思考，完全在浏览器离线运行。",
    ],
  },
  en: {
    variantStandard: "Standard Jieqi",
    variantMix: "Mix-Color Jieqi",
    title: "Standard Jieqi (Mystery Xiangqi)",
    subtitle:
      "Face-down shuffled army per side, move by starting square to reveal, revealed Advisors & Elephants cross the river (Offline WASM)",
    titleMix: "Mix-Color Jieqi (Full-Board Shuffle)",
    subtitleMix:
      "All 30 non-king Red & Black pieces shuffled together across both sides — your own territory may reveal enemy pieces! (Offline WASM)",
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
    statusRedBot: "Red Bot Thinking...",
    statusRedHuman: "Red's Turn",
    statusBlackBot: "Black Bot Thinking...",
    statusBlackHuman: "Black's Turn",
    subHiddenPrefix: "Hidden pieces remaining: ",
    subHiddenUnit: "",
    rulesTitle: "Game Rules",
    rulesList: [
      "<strong>Concealed Start:</strong> Both Kings start face-up; all other 15 pieces per side are shuffled face-down onto standard Xiangqi starting squares.",
      "<strong>Move & Reveal:</strong> A face-down piece moves according to its starting square's piece type on its first move, then flips face-up to reveal its true identity.",
      "<strong>Unrestricted Advisors & Elephants:</strong> Once revealed, Advisors may leave the palace and Elephants may cross the river.",
      "<strong>Fair Offline AI:</strong> The local WASM engine receives only the concealed FEN and remaining hidden pool, using PIMC sampling entirely on your device.",
      "<strong>Win / Loss:</strong> Checkmate or stalemate (no legal moves) loses.",
    ],
    rulesListMix: [
      "<strong>Full-Board Mixed Shuffle:</strong> Both Kings start face-up, while all other <strong>30 Red & Black pieces are shuffled together</strong> across all 30 concealed squares — flipping a piece on your own side may reveal an enemy piece!",
      "<strong>Control Rules:</strong> You may only move <strong>unrevealed pieces on your own side</strong> and <strong>already-revealed pieces of your own color</strong>; any revealed enemy piece belongs to the opponent.",
      "<strong>Move & Unrestricted Reveal:</strong> Concealed pieces move by their starting square on their first move and flip on landing; revealed Advisors & Elephants may cross the river.",
      "<strong>Self-Check Reveal:</strong> If you flip an enemy piece that immediately attacks your own King, the opponent wins immediately.",
      "<strong>Fair Offline AI:</strong> The local WASM engine samples from the combined Red & Black remaining hidden pool via PIMC, running 100% offline on your device.",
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

function sanitizeFenForCg(fen) {
  const boardPart = fen.split(" ")[0];
  return boardPart.replace(/\?/g, "").replace(/\{[^}]*\}/g, "");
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
  const pieces = sanitizeFenForCg(board.fen()).split("/");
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
let mode = "you-vs-bot";
let botMoveTime = 1000;
let moveHistory = []; // { uci, san }
let gameGeneration = 0;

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
const variantButtons = document.querySelectorAll("[data-variant]");
const modeButtons = document.querySelectorAll("[data-mode]");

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

function syncHiddenPieces() {
  if (!board || typeof board.hiddenSquares !== "function") return;
  const hiddenStr = board.hiddenSquares().trim();
  const hiddenKeys = new Set(
    hiddenStr
      ? hiddenStr
          .split(/\s+/)
          .filter(Boolean)
          .map((sq) => toCgKey(sq))
      : [],
  );
  const pieces = elBoard.getElementsByTagName("piece");
  for (let i = 0; i < pieces.length; i++) {
    const pieceEl = pieces[i];
    if (pieceEl.cgKey && hiddenKeys.has(pieceEl.cgKey)) {
      pieceEl.classList.add("jieqi-hidden");
    } else {
      pieceEl.classList.remove("jieqi-hidden");
    }
  }
}

function applyI18n() {
  const isMix = currentVariant === "jieqi-mix";
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.title = t(isMix ? "titleMix" : "title");
  elTitle.textContent = t(isMix ? "titleMix" : "title");
  elSubtitle.textContent = t(isMix ? "subtitleMix" : "subtitle");
  document.querySelector('[data-variant="jieqi"]').textContent =
    t("variantStandard");
  document.querySelector('[data-variant="jieqi-mix"]').textContent =
    t("variantMix");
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
  elRulesList.innerHTML = t(isMix ? "rulesListMix" : "rulesList")
    .map((item) => `<li>${item}</li>`)
    .join("");
  updateEngineBadge();
  render();
}

function initWorker() {
  worker = new Worker(`./lib/jieqi.worker.js?v=${ASSET_VER}`);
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
    elEngineStatus.textContent = t("engineError");
    elEngineStatus.className = "badge badge-warn";
  };
}

function requestBotMove() {
  if (!botReady || botThinking || !isBotTurn()) return;
  botThinking = true;
  activeSearchId = ++searchSeq;
  render();
  const concealedFen = board.concealedFen(board.turn() ? "w" : "b");
  worker.postMessage({
    type: "search",
    id: activeSearchId,
    variant: currentVariant,
    fen: concealedFen,
    moves: "",
    movetime: botMoveTime,
  });
}

function maybeTriggerNextAction(gen) {
  if (gen !== gameGeneration || !board || board.isGameOver()) return;
  if (isBotTurn()) {
    requestBotMove();
  }
}

function applyMove(uci) {
  if (!board || board.isGameOver()) return false;
  let san = uci;
  try {
    san = board.sanMove(uci) || uci;
  } catch (e) {
    san = uci;
  }
  if (!board.push(uci)) {
    render();
    return false;
  }
  moveHistory.push({ uci, san });
  render();
  maybeTriggerNextAction(gameGeneration);
  return true;
}

function renderMoveList() {
  elMoveList.innerHTML = "";
  let turnNum = 1;
  for (let i = 0; i < moveHistory.length; i += 2) {
    const row = document.createElement("div");
    row.className = "move-row";

    const num = document.createElement("span");
    num.className = "move-num";
    num.textContent = `${turnNum}.`;
    row.appendChild(num);

    const redMove = document.createElement("span");
    redMove.className = "move-cell move-red";
    redMove.textContent = moveHistory[i].san || moveHistory[i].uci;
    row.appendChild(redMove);

    const blackMove = document.createElement("span");
    blackMove.className = "move-cell move-black";
    if (i + 1 < moveHistory.length) {
      blackMove.textContent = moveHistory[i + 1].san || moveHistory[i + 1].uci;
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
  const cgFen = sanitizeFenForCg(fen);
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
    fen: cgFen,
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
  syncHiddenPieces();

  const hiddenCount = board.hiddenSquares().trim()
    ? board.hiddenSquares().trim().split(/\s+/).filter(Boolean).length
    : 0;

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
  } else if (redTurn) {
    elStatus.textContent = isBotTurn()
      ? t("statusRedBot")
      : t("statusRedHuman");
    elStatus.className = "status-text status-red";
    elSubStatus.textContent = `${t("subHiddenPrefix")}${hiddenCount}${t("subHiddenUnit")}`;
  } else {
    elStatus.textContent = isBotTurn()
      ? t("statusBlackBot")
      : t("statusBlackHuman");
    elStatus.className = "status-text status-black";
    elSubStatus.textContent = `${t("subHiddenPrefix")}${hiddenCount}${t("subHiddenUnit")}`;
  }

  elFen.textContent = fen;
  btnUndo.disabled = moveHistory.length === 0;
  renderMoveList();
}

function startNewGame(newMode, newVariant) {
  if (newMode) mode = newMode;
  if (newVariant) currentVariant = newVariant;
  gameGeneration++;
  activeSearchId = ++searchSeq;
  botThinking = false;
  board.delete();
  board = new ffish.Board(currentVariant);
  board.initJieqi(currentVariant);
  moveHistory = [];

  variantButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.variant === currentVariant);
  });
  modeButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });

  if (mode === "bot-vs-you") {
    cg.set({ orientation: "black" });
  } else {
    cg.set({ orientation: "white" });
  }

  applyI18n();
  maybeTriggerNextAction(gameGeneration);
}

function undoMove() {
  if (moveHistory.length === 0) return;
  gameGeneration++;
  activeSearchId = ++searchSeq;
  botThinking = false;

  board.pop();
  moveHistory.pop();

  while (moveHistory.length > 0 && !isHumanTurn()) {
    board.pop();
    moveHistory.pop();
  }

  render();
  if (isBotTurn()) {
    maybeTriggerNextAction(gameGeneration);
  }
}

const mainWasmUrl = new URL(`./ffish.wasm?v=${ASSET_VER}`, window.location.href)
  .href;
const urlParams = new URLSearchParams(window.location.search);
if (
  urlParams.get("variant") === "jieqi-mix" ||
  urlParams.get("mode") === "mix"
) {
  currentVariant = "jieqi-mix";
}
variantButtons.forEach((btn) => {
  btn.classList.toggle("active", btn.dataset.variant === currentVariant);
  btn.addEventListener("click", () => {
    const nextVariant = btn.dataset.variant;
    if (!board) {
      currentVariant = nextVariant;
      variantButtons.forEach((b) =>
        b.classList.toggle("active", b.dataset.variant === currentVariant),
      );
      applyI18n();
      return;
    }
    startNewGame(undefined, nextVariant);
  });
});
new Module({
  locateFile: (f) => (f.endsWith(".wasm") ? mainWasmUrl : "./" + f),
}).then((loaded) => {
  ffish = loaded;
  board = new ffish.Board(currentVariant);
  board.initJieqi(currentVariant);
  cg = Chessground(elBoard, {
    dimensions: { width: 9, height: 10 },
    variant: currentVariant,
    fen: sanitizeFenForCg(board.fen()),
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
