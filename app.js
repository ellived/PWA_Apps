let gameState = {
  started: false,
  maxRounds: 6,
  players: new Array(),
  rounds: new Array()
};

let currentCards = {};
let activePlayerIndex = 0;
let activeSlotIndex = 0;

try {
  const saved = JSON.parse(localStorage.getItem('beverbende_state_v1'));
  if (saved && Array.isArray(saved.players)) {
    gameState = saved;
  }
} catch (e) {}

function saveState() {
  localStorage.setItem('beverbende_state_v1', JSON.stringify(gameState));
}

function renderSetup() {
  document.getElementById('maxRoundsInput').value = gameState.maxRounds;
  const list = document.getElementById('setupPlayersList');
  list.innerHTML = '';

  if (gameState.players.length === 0) {
    list.innerHTML = '<li style="color:var(--muted); justify-content:center;">Voeg minimaal 2 spelers toe</li>';
    return;
  }

  gameState.players.forEach((name, idx) => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${name}</span> <button class="delete-btn" onclick="removePlayer(${idx})">✕</button>`;
    list.appendChild(li);
  });
}

function addPlayer() {
  const input = document.getElementById('playerNameInput');
  const name = input.value.trim();
  if (!name || gameState.players.length >= 6) return;

  gameState.players.push(name);
  input.value = '';
  saveState();
  renderSetup();
}

function removePlayer(idx) {
  gameState.players.splice(idx, 1);
  saveState();
  renderSetup();
}

function startGame() {
  if (gameState.players.length < 2) {
    alert("Voeg eerst minimaal 2 spelers toe.");
    return;
  }
  const roundsVal = parseInt(document.getElementById('maxRoundsInput').value, 10);
  gameState.maxRounds = (roundsVal >= 1 && roundsVal <= 30) ? roundsVal : 6;
  gameState.started = true;
  gameState.rounds = new Array();
  resetCurrentCards();
  saveState();
  showScreen();
}

function confirmNewGame() {
  if (!confirm("Huidig spel stoppen en een nieuw spel instellen?")) return;
  gameState.started = false;
  gameState.rounds = new Array();
  saveState();
  showScreen();
}

function resetCurrentCards() {
  currentCards = {};
  gameState.players.forEach((_, idx) => {
    currentCards[idx] = [null, null, null, null];
  });
  activePlayerIndex = 0;
  activeSlotIndex = 0;
}
function selectSlot(pIdx, sIdx) {
  activePlayerIndex = pIdx;
  activeSlotIndex = sIdx;
  renderCardInputs();
}

function pickCardValue(val) {
  currentCards[activePlayerIndex][activeSlotIndex] = val;

  // Spring automatisch naar het volgende lege vakje
  if (activeSlotIndex < 3) {
    activeSlotIndex++;
  } else if (activePlayerIndex < gameState.players.length - 1) {
    activePlayerIndex++;
    activeSlotIndex = 0;
  }
  renderCardInputs();
}

function renderCardInputs() {
  const container = document.getElementById('playersCardsContainer');
  container.innerHTML = '';

  gameState.players.forEach((player, pIdx) => {
    const cards = currentCards[pIdx] || [null, null, null, null];
    const sum = cards.reduce((acc, v) => acc + (v !== null ? v : 0), 0);

    const box = document.createElement('div');
    box.className = 'player-card-box';

    let slotsHtml = '<div class="slots-row">';
    cards.forEach((val, sIdx) => {
      const filledClass = val !== null ? 'filled' : '';
      const activeClass = (pIdx === activePlayerIndex && sIdx === activeSlotIndex) ? 'active-slot' : '';
      const displayVal = val !== null ? val : '?';
      slotsHtml += `<div class="card-slot ${filledClass} ${activeClass}" onclick="selectSlot(${pIdx}, ${sIdx})">${displayVal}</div>`;
    });
    slotsHtml += '</div>';

    let numpadHtml = '';
    if (pIdx === activePlayerIndex) {
      numpadHtml = '<div class="numpad-grid">';
      for (let n = 0; n <= 9; n++) {
        const extraClass = n === 0 ? 'zero-btn' : (n === 9 ? 'nine-btn' : '');
        numpadHtml += `<button class="num-btn ${extraClass}" onclick="pickCardValue(${n})">${n}</button>`;
      }
      numpadHtml += '</div>';
    }

    box.innerHTML = `
      <div class="player-card-top" onclick="selectSlot(${pIdx}, 0)">
        <strong>${player}</strong>
        <span class="score-pill">${sum} pt</span>
      </div>
      ${slotsHtml}
      ${numpadHtml}
    `;
    container.appendChild(box);
  });
}

function saveRound() {
  // Check of alle 4 kaarten voor elke speler zijn ingevuld
  for (let pIdx = 0; pIdx < gameState.players.length; pIdx++) {
    const cards = currentCards[pIdx];
    if (cards.some(v => v === null)) {
      alert(`Vul nog alle 4 kaarten in voor ${gameState.players.at(pIdx)}.`);
      activePlayerIndex = pIdx;
      activeSlotIndex = cards.findIndex(v => v === null);
      renderCardInputs();
      return;
    }
  }

  const roundScores = gameState.players.map((_, pIdx) => {
    const cards = currentCards[pIdx];
    return {
      cards: cards.slice(),
      total: cards.reduce((a, b) => a + b, 0)
    };
  });

  gameState.rounds.push(roundScores);
  resetCurrentCards();
  saveState();
  renderGame();
}

function renderGame() {
  const currentRoundNum = gameState.rounds.length + 1;
  const isFinished = gameState.rounds.length >= gameState.maxRounds;

  document.getElementById('roundBadge').textContent = isFinished
    ? `Eindstand (${gameState.maxRounds}/${gameState.maxRounds})`
    : `Ronde ${currentRoundNum} van ${gameState.maxRounds}`;

  document.getElementById('standingsTitle').textContent = isFinished
    ? '🏆 Eindstand (Winnaar bovenaan)'
    : '📊 Tussenstand (laagste wint)';

  // Bereken totaal per speler en sorteer van laag naar hoog
  const ranking = gameState.players.map((name, idx) => {
    const total = gameState.rounds.reduce((sum, r) => sum + r.at(idx).total, 0);
    return { name, total };
  }).sort((a, b) => a.total - b.total);

  const standingsList = document.getElementById('standingsList');
  standingsList.innerHTML = '';
  ranking.forEach((item, pos) => {
    const li = document.createElement('li');
    if (pos === 0 && gameState.rounds.length > 0) li.className = 'leader-row';
    const prefix = pos === 0 && gameState.rounds.length > 0 ? '👑 ' : `${pos + 1}. `;
    li.innerHTML = `<span><strong>${prefix}${item.name}</strong></span> <span class="score-pill">${item.total} pt</span>`;
    standingsList.appendChild(li);
  });

  const inputCard = document.getElementById('roundInputCard');
  if (isFinished) {
    inputCard.style.display = 'none';
  } else {
    inputCard.style.display = 'block';
    document.getElementById('inputTitle').textContent = `🃏 Ronde ${currentRoundNum} invoeren`;
    renderCardInputs();
  }

  // Ronde-overzicht onderaan
  const history = document.getElementById('historyContainer');
  history.innerHTML = '';
  if (gameState.rounds.length === 0) {
    history.innerHTML = '<p class="hint" style="margin:0;">Nog geen rondes gespeeld.</p>';
    return;
  }

  gameState.rounds.forEach((roundData, rIdx) => {
    const div = document.createElement('div');
    div.className = 'history-round';
    const details = gameState.players.map((name, pIdx) => {
      const r = roundData.at(pIdx);
      return `${name}: <strong>${r.total}</strong> (${r.cards.join('+')})`;
    }).join(' • ');
    div.innerHTML = `<strong>Ronde ${rIdx + 1}</strong>${details}`;
    history.appendChild(div);
  });
}

function showScreen() {
  document.getElementById('setupView').classList.remove('active');
  document.getElementById('gameView').classList.remove('active');

  if (gameState.started) {
    document.getElementById('gameView').classList.add('active');
    renderGame();
  } else {
    document.getElementById('setupView').classList.add('active');
    renderSetup();
  }
}

if (gameState.started) {
  resetCurrentCards();
}
showScreen();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}
