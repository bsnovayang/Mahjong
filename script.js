const playerNames = ["你", "NPC-東", "NPC-南", "NPC-西"];
const tileMap = {
  1: "🀇",
  2: "🀈",
  3: "🀉",
  4: "🀊",
  5: "🀋",
  6: "🀌",
  7: "🀍",
  8: "🀎",
  9: "🀏",
};

const state = {
  round: 1,
  totalTurns: 0,
  wins: [0, 0, 0, 0],
  sessionOver: false,
  turn: 0,
  deck: [],
  hands: [[], [], [], []],
  winner: null,
  awaitingDiscard: false,
};

const els = {
  startScreen: document.getElementById("start-screen"),
  gameScreen: document.getElementById("game-screen"),
  resultScreen: document.getElementById("result-screen"),
  startBtn: document.getElementById("start-btn"),
  drawBtn: document.getElementById("draw-btn"),
  endSessionBtn: document.getElementById("end-session-btn"),
  nextRoundBtn: document.getElementById("next-round-btn"),
  backToStartBtn: document.getElementById("back-to-start-btn"),
  roundTitle: document.getElementById("round-title"),
  deckInfo: document.getElementById("deck-info"),
  turnInfo: document.getElementById("turn-info"),
  npcArea: document.getElementById("npc-area"),
  playerHand: document.getElementById("player-hand"),
  logList: document.getElementById("log-list"),
  resultTitle: document.getElementById("result-title"),
  resultDetails: document.getElementById("result-details"),
};

function createDeck() {
  const deck = [];
  for (let rank = 1; rank <= 9; rank += 1) {
    for (let i = 0; i < 4; i += 1) {
      deck.push(rank);
    }
  }
  return shuffle(deck);
}

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function dealInitialHands() {
  state.hands = [[], [], [], []];
  for (let round = 0; round < 5; round += 1) {
    for (let p = 0; p < 4; p += 1) {
      state.hands[p].push(state.deck.pop());
    }
  }
  state.hands.forEach((hand) => hand.sort((a, b) => a - b));
}

function tileToEmoji(rank) {
  return tileMap[rank] ?? "🀫";
}

function countByRank(hand) {
  return hand.reduce((acc, rank) => {
    acc[rank] = (acc[rank] || 0) + 1;
    return acc;
  }, {});
}

function isWinningHand(hand) {
  if (hand.length !== 5) {
    return false;
  }
  const counts = Object.values(countByRank(hand));
  return counts.includes(3) && counts.includes(2);
}

function resetRound() {
  state.winner = null;
  state.turn = 0;
  state.awaitingDiscard = false;
  state.deck = createDeck();
  dealInitialHands();
  clearLog();
  log(`${playerNames[state.turn]} 先手。`);
  updateUI();
}

function clearLog() {
  els.logList.innerHTML = "";
}

function log(message) {
  const li = document.createElement("li");
  li.textContent = message;
  els.logList.prepend(li);
}

function drawTile(playerIndex) {
  const drawn = state.deck.pop();
  if (drawn === undefined) {
    return null;
  }
  state.hands[playerIndex].push(drawn);
  state.hands[playerIndex].sort((a, b) => a - b);
  return drawn;
}

function discardTile(playerIndex, tileIndex) {
  const [removed] = state.hands[playerIndex].splice(tileIndex, 1);
  return removed;
}

function chooseNpcDiscard(hand) {
  const counts = countByRank(hand);
  let candidateIndex = 0;
  let lowestScore = Infinity;
  hand.forEach((tile, index) => {
    const sameCount = counts[tile];
    const score = sameCount >= 2 ? 10 : 1;
    if (score < lowestScore) {
      lowestScore = score;
      candidateIndex = index;
    }
  });
  return candidateIndex;
}

function updateUI() {
  els.roundTitle.textContent = `第 ${state.round} 局`;
  els.deckInfo.textContent = `牌堆：${state.deck.length}`;
  renderNpcArea();
  renderPlayerHand();
  const turnName = playerNames[state.turn];
  els.turnInfo.textContent = state.winner
    ? `${playerNames[state.winner]} 胡牌！`
    : `輪到 ${turnName}`;

  const isPlayerTurn = state.turn === 0;
  els.drawBtn.disabled = !isPlayerTurn || state.awaitingDiscard || !!state.winner;
}

function renderNpcArea() {
  els.npcArea.innerHTML = "";
  for (let i = 1; i < 4; i += 1) {
    const panel = document.createElement("div");
    panel.className = "npc-panel";
    const title = document.createElement("p");
    title.textContent = `${playerNames[i]}（手牌 ${state.hands[i].length} 張）`;
    const row = document.createElement("div");
    row.className = "tile-row";
    state.hands[i].forEach(() => {
      const tile = document.createElement("span");
      tile.className = "tile";
      tile.textContent = "🀫";
      row.appendChild(tile);
    });
    panel.append(title, row);
    els.npcArea.appendChild(panel);
  }
}

function renderPlayerHand() {
  els.playerHand.innerHTML = "";
  state.hands[0].forEach((rank, idx) => {
    const tile = document.createElement("button");
    tile.className = "tile";
    if (state.awaitingDiscard) {
      tile.classList.add("playable");
      tile.addEventListener("click", () => {
        playerDiscard(idx);
      });
    }
    tile.textContent = tileToEmoji(rank);
    els.playerHand.appendChild(tile);
  });
}

function endRound(winner) {
  state.winner = winner;
  state.wins[winner] += 1;
  showResultScreen();
}

function showScreen(mode) {
  const map = {
    start: [true, false, false],
    game: [false, true, false],
    result: [false, false, true],
  };
  const [showStart, showGame, showResult] = map[mode];
  els.startScreen.className = `card ${showStart ? "visible" : "hidden"}`;
  els.gameScreen.className = `card ${showGame ? "visible" : "hidden"}`;
  els.resultScreen.className = `card ${showResult ? "visible" : "hidden"}`;
}

function showResultScreen() {
  showScreen("result");
  const winnerName = playerNames[state.winner] || "流局";
  els.resultTitle.textContent = `第 ${state.round} 局結束：${winnerName}`;
  els.resultDetails.innerHTML = [
    `總回合數（操作步數）：<strong>${state.totalTurns}</strong>`,
    `你贏了：<strong>${state.wins[0]}</strong> 局`,
    `NPC 合計贏了：<strong>${state.wins[1] + state.wins[2] + state.wins[3]}</strong> 局`,
  ].join("<br />");
}

function finishSession() {
  state.sessionOver = true;
  state.winner = 0;
  showResultScreen();
  els.resultTitle.textContent = "本次對戰結束";
  els.resultDetails.innerHTML += "<br />你可以按『下一局』繼續，或回首頁重新開始。";
}

function advanceTurn() {
  state.turn = (state.turn + 1) % 4;
  updateUI();
  if (state.turn !== 0) {
    setTimeout(npcAct, 500);
  }
}

function afterDiscard(playerIndex, discardedTile) {
  log(`${playerNames[playerIndex]} 打出 ${tileToEmoji(discardedTile)}。`);
  state.totalTurns += 1;

  if (isWinningHand(state.hands[playerIndex])) {
    log(`${playerNames[playerIndex]} 胡牌！`);
    endRound(playerIndex);
    return;
  }

  if (state.deck.length === 0) {
    log("牌堆耗盡，流局。重新開局。");
    state.winner = 0;
    showResultScreen();
    els.resultTitle.textContent = `第 ${state.round} 局流局`;
    return;
  }

  advanceTurn();
}

function playerDraw() {
  const drawn = drawTile(0);
  if (drawn === null) {
    log("牌堆沒牌了。無法摸牌。");
    return;
  }
  log(`你摸到 ${tileToEmoji(drawn)}，請打出一張牌。`);
  state.awaitingDiscard = true;
  updateUI();
}

function playerDiscard(tileIndex) {
  if (!state.awaitingDiscard) {
    return;
  }
  const discarded = discardTile(0, tileIndex);
  state.awaitingDiscard = false;
  updateUI();
  afterDiscard(0, discarded);
}

function npcAct() {
  if (state.winner !== null || state.turn === 0) {
    return;
  }
  const npcIndex = state.turn;
  const drawn = drawTile(npcIndex);
  if (drawn === null) {
    log("牌堆耗盡，流局。重新開局。");
    state.winner = 0;
    showResultScreen();
    els.resultTitle.textContent = `第 ${state.round} 局流局`;
    return;
  }
  log(`${playerNames[npcIndex]} 摸牌。`);
  const discardIndex = chooseNpcDiscard(state.hands[npcIndex]);
  const discarded = discardTile(npcIndex, discardIndex);
  updateUI();
  afterDiscard(npcIndex, discarded);
}

els.startBtn.addEventListener("click", () => {
  state.round = 1;
  state.totalTurns = 0;
  state.wins = [0, 0, 0, 0];
  state.sessionOver = false;
  showScreen("game");
  resetRound();
});

els.drawBtn.addEventListener("click", playerDraw);

els.nextRoundBtn.addEventListener("click", () => {
  state.round += 1;
  showScreen("game");
  resetRound();
  if (state.turn !== 0) {
    npcAct();
  }
});

els.backToStartBtn.addEventListener("click", () => {
  showScreen("start");
});

els.endSessionBtn.addEventListener("click", () => {
  finishSession();
});

showScreen("start");
