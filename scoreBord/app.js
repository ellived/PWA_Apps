const defaultData = {
  "U11 (2015)": {
    spelers: ["Lucas", "Noah", "Liam", "Mats", "Arthur"],
    wedstrijden: [
      { id: "w1", thuis: "Onze Club", uit: "KFC Pajot" },
      { id: "w2", thuis: "VK Lennik", uit: "Onze Club" }
    ]
  }
};

const EXCLUDED_SCORERS = ["Tegenstander", "Eigen doelpunt"];

let appData = JSON.parse(localStorage.getItem('pwa_app_data')) || defaultData;
let savedScores = JSON.parse(localStorage.getItem('pwa_scores_v2')) || {};

const lichtingSelect = document.getElementById('lichtingSelect');
const wedstrijdSelect = document.getElementById('wedstrijdSelect');
const spelerSelect = document.getElementById('spelerSelect');
const beheerLichtingSelect = document.getElementById('beheerLichtingSelect');
const topscoresLichtingSelect = document.getElementById('topscoresLichtingSelect');

function saveAll() {
  localStorage.setItem('pwa_app_data', JSON.stringify(appData));
  localStorage.setItem('pwa_scores_v2', JSON.stringify(savedScores));
}

function switchTab(tab) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));

  if (tab === 'scorebord') {
    document.getElementById('tabScorebord').classList.add('active');
    document.getElementById('viewScorebord').classList.add('active');
    loadLichtingData();
  } else if (tab === 'topscores') {
    document.getElementById('tabTopscores').classList.add('active');
    document.getElementById('viewTopscores').classList.add('active');
    topscoresLichtingSelect.value = lichtingSelect.value;
    renderLichtingTopscorers();
  } else {
    document.getElementById('tabBeheer').classList.add('active');
    document.getElementById('viewBeheer').classList.add('active');
    renderBeheerView();
  }
}

function populateLichtingen() {
  const huidigeKeuze = lichtingSelect.value;
  const huidigeBeheerKeuze = beheerLichtingSelect.value;
  const huidigeTopKeuze = topscoresLichtingSelect.value;

  lichtingSelect.innerHTML = '';
  beheerLichtingSelect.innerHTML = '';
  topscoresLichtingSelect.innerHTML = '';

  Object.keys(appData).forEach(lichting => {
    lichtingSelect.add(new Option(lichting, lichting));
    beheerLichtingSelect.add(new Option(lichting, lichting));
    topscoresLichtingSelect.add(new Option(lichting, lichting));
  });

  if (appData[huidigeKeuze]) lichtingSelect.value = huidigeKeuze;
  if (appData[huidigeBeheerKeuze]) beheerLichtingSelect.value = huidigeBeheerKeuze;
  if (appData[huidigeTopKeuze]) topscoresLichtingSelect.value = huidigeTopKeuze;

  loadLichtingData();
  renderBeheerView();
  renderLichtingTopscorers();
}

function loadLichtingData() {
  const huidigeLichting = appData[lichtingSelect.value];
  wedstrijdSelect.innerHTML = '';
  spelerSelect.innerHTML = '';

  if (!huidigeLichting) {
    renderMatch();
    return;
  }

  (huidigeLichting.wedstrijden || new Array()).forEach(w => {
    wedstrijdSelect.add(new Option(`${w.thuis} - ${w.uit}`, w.id));
  });

  spelerSelect.add(new Option("Tegenstander / Onbekend", "Tegenstander"));
  spelerSelect.add(new Option("Eigen doelpunt", "Eigen doelpunt"));
  (huidigeLichting.spelers || new Array()).forEach(speler => {
    spelerSelect.add(new Option(speler, speler));
  });

  renderMatch();
}
function getCurrentMatch() {
  const wedstrijden = appData[lichtingSelect.value]?.wedstrijden || new Array();
  return wedstrijden.find(w => w.id === wedstrijdSelect.value);
}

function calculateTopscorers(goalsArray) {
  const counts = {};
  goalsArray.forEach(g => {
    if (!g.speler || EXCLUDED_SCORERS.includes(g.speler)) return;
    counts[g.speler] = (counts[g.speler] || 0) + 1;
  });

  return Object.entries(counts)
    .map(([speler, aantal]) => ({ speler, aantal }))
    .sort((a, b) => b.aantal - a.aantal || a.speler.localeCompare(b.speler));
}

function renderTopscorerList(containerId, ranking, emptyText) {
  const list = document.getElementById(containerId);
  list.innerHTML = '';

  if (ranking.length === 0) {
    list.innerHTML = `<li class="empty-msg">${emptyText}</li>`;
    return;
  }

  ranking.forEach((item, index) => {
    const li = document.createElement('li');
    const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
    li.innerHTML = `
      <div>
        <span class="rank-num">${medal}</span>
        <strong>${item.speler}</strong>
      </div>
      <span class="goal-count">${item.aantal} ⚽</span>
    `;
    list.appendChild(li);
  });
}

function renderMatch() {
  const match = getCurrentMatch();
  const list = document.getElementById('goalsList');

  if (!match) {
    document.getElementById('teamThuis').textContent = "Thuis";
    document.getElementById('teamUit').textContent = "Uit";
    document.getElementById('scoreThuis').textContent = "0";
    document.getElementById('scoreUit').textContent = "0";
    list.innerHTML = '<li class="empty-msg">Voeg eerst een wedstrijd toe via Beheer</li>';
    renderTopscorerList('matchTopscorersList', new Array(), 'Geen wedstrijd geselecteerd');
    return;
  }

  const state = savedScores[match.id] || { thuis: 0, uit: 0, goals: new Array() };
  document.getElementById('teamThuis').textContent = match.thuis;
  document.getElementById('teamUit').textContent = match.uit;
  document.getElementById('scoreThuis').textContent = state.thuis;
  document.getElementById('scoreUit').textContent = state.uit;

  const matchRanking = calculateTopscorers(state.goals);
  renderTopscorerList('matchTopscorersList', matchRanking, 'Nog geen eigen doelpuntenmakers');

  list.innerHTML = '';
  if (state.goals.length === 0) {
    list.innerHTML = '<li class="empty-msg">Nog geen doelpunten gescoord</li>';
    return;
  }

  state.goals.forEach((g, index) => {
    const li = document.createElement('li');
    const badgeClass = g.kant === 'thuis' ? 'badge-home' : 'badge-away';
    li.innerHTML = `
      <div>
        <span class="badge ${badgeClass}">${g.team}</span>
        <strong>${g.speler}</strong> <span style="color: var(--muted); font-size: 0.8rem;">(${g.tijd})</span>
      </div>
      <button class="delete-btn" onclick="removeGoal(${index})">✕</button>
    `;
    list.appendChild(li);
  });
}

function renderLichtingTopscorers() {
  const lichting = topscoresLichtingSelect.value;
  const wedstrijden = appData[lichting]?.wedstrijden || new Array();
  let alleGoals = new Array();

  wedstrijden.forEach(w => {
    const matchState = savedScores[w.id];
    if (matchState && matchState.goals) {
      alleGoals = alleGoals.concat(matchState.goals);
    }
  });

  const ranking = calculateTopscorers(alleGoals);
  renderTopscorerList('lichtingTopscorersList', ranking, 'Nog geen doelpunten gescoord in deze lichting');
}

function addGoal(kant) {
  const match = getCurrentMatch();
  if (!match) return;
  if (!savedScores[match.id]) savedScores[match.id] = { thuis: 0, uit: 0, goals: new Array() };

  const speler = spelerSelect.value;
  const teamNaam = kant === 'thuis' ? match.thuis : match.uit;
  const tijd = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  savedScores[match.id][kant]++;
  savedScores[match.id].goals.push({ kant, team: teamNaam, speler, tijd });

  saveAll();
  renderMatch();
}

function removeGoal(index) {
  const match = getCurrentMatch();
  const goal = savedScores[match.id].goals.at(index);
  savedScores[match.id][goal.kant]--;
  savedScores[match.id].goals.splice(index, 1);
  saveAll();
  renderMatch();
}

function resetMatch() {
  const match = getCurrentMatch();
  if (!match) return;
  delete savedScores[match.id];
  saveAll();
  renderMatch();
}
function addLichting() {
  const input = document.getElementById('newLichtingInput');
  const naam = input.value.trim();
  if (!naam || appData[naam]) return;

  appData[naam] = { spelers: new Array(), wedstrijden: new Array() };
  saveAll();
  input.value = '';
  populateLichtingen();
  beheerLichtingSelect.value = naam;
  renderBeheerView();
}

function deleteLichting() {
  const lichting = beheerLichtingSelect.value;
  if (!lichting || !confirm(`Weet je zeker dat je "${lichting}" wilt verwijderen?`)) return;

  delete appData[lichting];
  saveAll();
  populateLichtingen();
}

function renderBeheerView() {
  const lichting = beheerLichtingSelect.value;
  const matchList = document.getElementById('beheerMatchesList');
  const playerList = document.getElementById('beheerPlayersList');
  matchList.innerHTML = '';
  playerList.innerHTML = '';

  if (!lichting || !appData[lichting]) return;

  const wedstrijden = appData[lichting].wedstrijden || new Array();
  if (wedstrijden.length === 0) {
    matchList.innerHTML = '<li class="empty-msg">Nog geen wedstrijden</li>';
  } else {
    wedstrijden.forEach((w, index) => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${w.thuis} - ${w.uit}</span> <button class="delete-btn" onclick="removeMatch(${index})">✕</button>`;
      matchList.appendChild(li);
    });
  }

  const spelers = appData[lichting].spelers || new Array();
  if (spelers.length === 0) {
    playerList.innerHTML = '<li class="empty-msg">Nog geen spelers</li>';
  } else {
    spelers.forEach((speler, index) => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${speler}</span> <button class="delete-btn" onclick="removePlayer(${index})">✕</button>`;
      playerList.appendChild(li);
    });
  }
}

function addMatch() {
  const lichting = beheerLichtingSelect.value;
  const thuisInput = document.getElementById('newHomeTeam');
  const uitInput = document.getElementById('newAwayTeam');
  const thuis = thuisInput.value.trim();
  const uit = uitInput.value.trim();

  if (!lichting || !thuis || !uit) return;
  if (!appData[lichting].wedstrijden) appData[lichting].wedstrijden = new Array();

  appData[lichting].wedstrijden.push({
    id: 'w_' + Date.now(),
    thuis: thuis,
    uit: uit
  });

  saveAll();
  thuisInput.value = '';
  uitInput.value = '';
  renderBeheerView();
}

function removeMatch(index) {
  const lichting = beheerLichtingSelect.value;
  const removedList = appData[lichting].wedstrijden.splice(index, 1);
  const removed = removedList.at(0);
  if (removed) delete savedScores[removed.id];
  saveAll();
  renderBeheerView();
}

function addPlayer() {
  const input = document.getElementById('newPlayerInput');
  const naam = input.value.trim();
  const lichting = beheerLichtingSelect.value;

  if (!naam || !lichting) return;
  if (!appData[lichting].spelers) appData[lichting].spelers = new Array();

  appData[lichting].spelers.push(naam);
  saveAll();
  input.value = '';
  renderBeheerView();
}

function removePlayer(index) {
  const lichting = beheerLichtingSelect.value;
  appData[lichting].spelers.splice(index, 1);
  saveAll();
  renderBeheerView();
}

function exportBackup() {
  const backup = {
    exportDatum: new Date().toISOString(),
    appData: appData,
    savedScores: savedScores
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const datum = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `scorebord-backup-${datum}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

document.getElementById('jsonFileInput').addEventListener('change', function(event) {
  const file = event.target.files.item(0);
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const imported = JSON.parse(e.target.result);

      if (imported.appData) {
        appData = imported.appData;
        if (imported.savedScores) savedScores = imported.savedScores;
        document.getElementById('importStatus').textContent = "✅ Volledige backup hersteld!";
      } else {
        Object.keys(imported).forEach(lichting => {
          if (!imported[lichting].spelers) {
            imported[lichting].spelers = appData[lichting]?.spelers || new Array();
          }
        });
        appData = imported;
        document.getElementById('importStatus').textContent = "✅ Wedstrijden geladen!";
      }

      saveAll();
      populateLichtingen();
    } catch (err) {
      document.getElementById('importStatus').textContent = "❌ Ongeldig JSON-bestand.";
    }
  };
  reader.readAsText(file);
});

lichtingSelect.addEventListener('change', loadLichtingData);
wedstrijdSelect.addEventListener('change', renderMatch);
beheerLichtingSelect.addEventListener('change', renderBeheerView);
topscoresLichtingSelect.addEventListener('change', renderLichtingTopscorers);

populateLichtingen();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}
