/* ======= ÉTAT GLOBAL ======= */


let state = JSON.parse(localStorage.getItem("dartTournament")) || {
    players: [],
    pools: { A: [], B: [] },
    matches: { A: [], B: [] },
    finals: [],
    started: false,
    publicMode: false
};

/* ======= GESTION DE L'AFFICHAGE PUBLIC ======= */

function togglePublicMode() {
    state.publicMode = !state.publicMode;
    save();
    renderApp();
}

function renderApp() {
    if (state.publicMode) {
        renderPublicScreen();
    } else {
        location.reload(); // retour mode organisateur
    }
}

function renderPublicScreen() {
    document.body.innerHTML = `
    <div class="container-fluid bg-dark text-light min-vh-100 p-4">
        <div class="d-flex justify-content-between align-items-center mb-3">
            <div>
                <h1 class="mb-0">🎯 Tournoi de fléchettes</h1>
                <small class="text-warning">📺 Écran public</small>
            </div>
            <button class="btn btn-outline-warning"
                    onclick="exitPublicMode()">
                🔑 Retour admin
            </button>
        </div>

        ${renderPublicPools()}
        ${renderPublicMatches()}
        ${renderPublicFinals()}
        ${renderPublicRanking()}
    </div>
    `;

    // Rafraîchissement automatique
    setTimeout(() => {
        state = JSON.parse(localStorage.getItem("dartTournament"));
        if (state.publicMode) {
            renderPublicScreen();
        }
    }, 1000);
}

function exitPublicMode() {
    state.publicMode = false;
    save();
    location.reload(); // retour à l'interface admin complète
}


function renderPublicPools() {
    return ["A", "B"].map(pool => `
        <div class="mb-5">
            <h3 class="text-warning">Poule ${pool}</h3>
            <table class="table table-dark table-bordered table-lg">
                <thead>
                    <tr>
                        <th>Cl.</th>
                        <th>Équipe</th>
                        <th>V</th>
                        <th>D</th>
                        <th>PF</th>
                        <th>PA</th>
                        <th>+/-</th>
                    </tr>
                </thead>
                <tbody>
                    ${state.pools[pool].map((p, i) => {
                        const diff = p.pf - p.pa;
                        return `
                        <tr>
                            <td><strong>${i + 1}</strong></td>
                            <td>${p.name}</td>
                            <td>${p.wins}</td>
                            <td>${p.losses}</td>
                            <td>${p.pf}</td>
                            <td>${p.pa}</td>
                            <td class="${diff >= 0 ? 'text-success' : 'text-danger'}">
                                ${diff}
                            </td>
                        </tr>`;
                    }).join("")}
                </tbody>
            </table>
        </div>
    `).join("");
}


function renderPublicMatches() {
    return `
    <div class="mb-4">
        <h3>Matchs de poules</h3>
        ${["A","B"].map(pool => `
            <h5>Poule ${pool}</h5>
            ${state.matches[pool].map(m => `
                <div>
                    ${m.p1} 
                    <strong>${m.s1 ?? "-"}</strong>
                    -
                    <strong>${m.s2 ?? "-"}</strong>
                    ${m.p2}
                </div>
            `).join("")}
        `).join("")}
    </div>`;
}

function renderPublicFinals() {
    if (!state.finals.length) return "";

    const total = state.finals.length;

    return `
    <div class="mb-5">
        <h3 class="text-warning">Matchs de classement</h3>
        ${state.finals.map((m, i) => {
            let label = "";
            if (i === total - 1) label = "🏆 Finale";
            else if (i === total - 2) label = "🥉 Petite finale";
            else label = `Match ${2 * (total - i)}ᵉ place`;

            return `
            <div class="mb-3 fs-4">
                <div class="text-muted">${label}</div>
                <strong>${m.a}</strong>
                <span class="mx-2">${m.sa ?? "-"}</span>
                -
                <span class="mx-2">${m.sb ?? "-"}</span>
                <strong>${m.b}</strong>
            </div>`;
        }).join("")}
    </div>`;
}


function renderPublicRanking() {
    const ranking = [];

    for (let i = state.finals.length - 1; i >= 0; i--) {
        const m = state.finals[i];
        if (m.sa === null || m.sb === null) return "";

        const winner = m.sa > m.sb ? m.a : m.b;
        const loser  = m.sa > m.sb ? m.b : m.a;
        ranking.push(winner, loser);
    }

    if (!ranking.length) return "";

    return `
    <div class="mt-5">
        <h2 class="text-warning text-center mb-4">🏆 Classement final</h2>
        <ol class="fs-3" style="list-style: none;">
            ${ranking.map((team, i) => `
                <li class="mb-2">
                    <strong>${["🥇","🥈","🥉"][i] ?? (i+1+".")}</strong>
                    ${team}
                </li>
            `).join("")}
        </ol>
    </div>`;
}



/* ======= SAUVEGARDE ======= */
function save() {
    localStorage.setItem("dartTournament", JSON.stringify(state));
}

/* ======= PARTICIPANTS ======= */
function addPlayer() {
    const name = playerName.value.trim();
    if (!name) return;
    state.players.push({ name });
    playerName.value = "";
    save();
    renderPlayers();
}

function renderPlayers() {
    playerList.innerHTML = "";

    state.players.forEach((p, index) => {
        playerList.innerHTML += `
        <li class="list-group-item d-flex align-items-center">
            <input class="form-control me-2"
                   value="${p.name}"
                   ${state.started ? "disabled" : ""}
                   onchange="renameTeam(${index}, this.value)">
            ${state.started
                ? `<span class="badge bg-danger">🔒 verrouillé</span>`
                : `<span class="badge bg-success">✏️ modifiable</span>`
            }
        </li>`;
    });
}


function renameTeam(index, newName) {
    if (state.started) {
            alert("Les noms sont verrouillés après le début du tournoi.");
            renderPlayers();
            return;
        }

    newName = newName.trim();
    if (!newName) return;

    const oldName = state.players[index].name;
    if (oldName === newName) return;

    // Players
    state.players[index].name = newName;

    // Poules
    ["A", "B"].forEach(pool => {
        state.pools[pool].forEach(p => {
            if (p.name === oldName) p.name = newName;
        });

        // Matchs de poules
        state.matches[pool]?.forEach(m => {
            if (m.p1 === oldName) m.p1 = newName;
            if (m.p2 === oldName) m.p2 = newName;
        });
    });

    // Matchs de classement
    state.finals.forEach(m => {
        if (m.a === oldName) m.a = newName;
        if (m.b === oldName) m.b = newName;
    });

    save();
    renderPlayers();
    renderPools();
    renderFinals();
    renderRanking();
}

/* ======= CRÉATION DES POULES ======= */
function createPools() {
    if (state.started) return;

    if (state.players.length < 4 || state.players.length % 2 !== 0) {
        alert("Nombre pair ≥ 4 requis");
        return;
    }

    state.started = true;

    const shuffled = [...state.players].sort(()=>Math.random()-0.5);

    state.pools = { A: [], B: [] };
    shuffled.forEach((p,i)=>{
        state.pools[i%2===0?"A":"B"].push({
            ...p, wins:0, losses:0, pf:0, pa:0
        });
    });

    generatePoolMatches();
}

/* ======= MATCHS DE POULES ======= */
function generatePoolMatches() {
    ["A", "B"].forEach(pool => {

        // 1️⃣ Génération brute des matchs
        let rawMatches = [];
        const teams = state.pools[pool];

        for (let i = 0; i < teams.length; i++) {
            for (let j = i + 1; j < teams.length; j++) {
                rawMatches.push({
                    p1: teams[i].name,
                    p2: teams[j].name,
                    s1: null,
                    s2: null
                });
            }
        }

        // 2️⃣ Ordonnancement intelligent
        let ordered = [];
        let lastTeams = [];

        while (rawMatches.length > 0) {
            let index = rawMatches.findIndex(m =>
                !lastTeams.includes(m.p1) && !lastTeams.includes(m.p2)
            );

            // Si impossible, on prend quand même un match
            if (index === -1) index = 0;

            const match = rawMatches.splice(index, 1)[0];
            ordered.push(match);
            lastTeams = [match.p1, match.p2];
        }

        state.matches[pool] = ordered;
    });

    save();
    renderPools();
}

/* ======= AFFICHAGE DES POULES ======= */
function renderPools() {
    pools.innerHTML = "";
    ["A","B"].forEach(pool=>{
        pools.innerHTML += `<h5>Poule ${pool}</h5>`;
        pools.innerHTML += poolTable(pool);

        state.matches[pool].forEach((m,i)=>{
            pools.innerHTML += `
            <div class="match-line mb-2">
            ${m.p1}
            <input type="number" value="${m.s1??""}" min="0"
                onchange="updateMatch('${pool}',${i},this.value,null)">
            -
            <input type="number" value="${m.s2??""}" min="0"
                onchange="updateMatch('${pool}',${i},null,this.value)">
            ${m.p2}
            </div>`;
        });
    });
}

function poolTable(pool){
    return `
    <table class="table table-sm table-bordered mb-3">
        <thead class="table-light">
            <tr>
                <th>Cl.</th>
                <th>Équipe</th>
                <th>V</th>
                <th>D</th>
                <th>PF</th>
                <th>PA</th>
                <th>+/-</th>
            </tr>
        </thead>
        <tbody>
            ${state.pools[pool].map((p, i) => `
                <tr>
                    <td><strong>${i + 1}</strong></td>
                    <td>${p.name}</td>
                    <td>${p.wins}</td>
                    <td>${p.losses}</td>
                    <td>${p.pf}</td>
                    <td>${p.pa}</td>
                    <td class="${(p.pf - p.pa) >= 0 ? 'text-success' : 'text-danger'}">
                        ${p.pf - p.pa}
                    </td>
                </tr>
            `).join("")}
        </tbody>
    </table>`;
}


/* ======= CALCUL DES SCORES ======= */
function updateMatch(pool,index,s1,s2){
    const m = state.matches[pool][index];
    if(s1!==null) m.s1=parseInt(s1);
    if(s2!==null) m.s2=parseInt(s2);
    calculatePool(pool);
}

function calculatePool(pool){
    state.pools[pool].sort((a, b) => {
    // 1️⃣ Nombre de victoires
    if (b.wins !== a.wins) {
        return b.wins - a.wins;
    }

    // 2️⃣ Différence de points
    const diffA = a.pf - a.pa;
    const diffB = b.pf - b.pa;
    if (diffB !== diffA) {
        return diffB - diffA;
    }

    // 3️⃣ Points pour (optionnel, sécurité)
    return b.pf - a.pf;
});


    state.matches[pool].forEach(m=>{
        if(m.s1===null||m.s2===null) return;
        const p1=state.pools[pool].find(p=>p.name===m.p1);
        const p2=state.pools[pool].find(p=>p.name===m.p2);

        p1.pf+=m.s1; p1.pa+=m.s2;
        p2.pf+=m.s2; p2.pa+=m.s1;

        if(m.s1>m.s2){ p1.wins++; p2.losses++; }
        else { p2.wins++; p1.losses++; }
    });

    state.pools[pool].sort((a,b)=>b.wins-a.wins||(b.pf-b.pa)-(a.pf-a.pa));
    save();
    renderPools();
    generateFinals();
}

/* ======= MATCHS DE CLASSEMENT ======= */
function generateFinals(){
    finals.innerHTML = "";
    state.finals = [];

    // On commence par les moins bien classés
    for (let i = state.pools.A.length - 1; i >= 0; i--) {
        state.finals.push({
            a: state.pools.A[i].name,
            b: state.pools.B[i].name,
            sa: null,
            sb: null
        });
    }

    save();
    renderFinals();
}

function renderFinals(){
    finals.innerHTML = "";

    const total = state.finals.length;

    state.finals.forEach((m, i) => {
        let label = "";
        if (i === total - 1) label = "🏆 Finale";
        else if (i === total - 2) label = "🥉 Petite finale";
        //else label = `Match ${2 * (total - i)}ᵉ place`;

        finals.innerHTML += `
        <div class="card mb-2 p-3">
            <div class="text-muted mb-1">${label}</div>
            <div class="match-line">
                ${m.a}
                <input type="number" value="${m.sa ?? ""}" min="0"
                    onchange="finalScore(${i},this.value,null)">
                -
                <input type="number" value="${m.sb ?? ""}" min="0"
                    onchange="finalScore(${i},null,this.value)">
                ${m.b}
            </div>
        </div>`;
    });
}


function finalScore(i,sa,sb){
    if(sa!==null) state.finals[i].sa=parseInt(sa);
    if(sb!==null) state.finals[i].sb=parseInt(sb);
    save();
    renderRanking();
}

/* ======= CLASSEMENT FINAL ======= */
function renderRanking() {
    finalRanking.innerHTML = "";

    if (!state.finals.length) return;

    const ranking = [];

    // On part de la finale vers le bas
    for (let i = state.finals.length - 1; i >= 0; i--) {
        const m = state.finals[i];
        if (m.sa === null || m.sb === null) return;

        const winner = m.sa > m.sb ? m.a : m.b;
        const loser  = m.sa > m.sb ? m.b : m.a;
        ranking.push(winner, loser);
    }

    const medals = ["🥇", "🥈", "🥉"];

    ranking.forEach((team, i) => {
        const li = document.createElement("li");
        li.className = "mb-2 fs-5";
        li.innerHTML = `
            <strong>${medals[i] ?? (i + 1 + ".")}</strong>
            ${team}
        `;
        finalRanking.appendChild(li);
    });
}


/* ======= INIT ======= */
renderPlayers();
renderPools();
renderFinals();
renderRanking();

function resetTournament() {

    // Confirmation 1
    if (!confirm(
        "⚠️ ATTENTION ⚠️\n\n" +
        "Cette action va SUPPRIMER DÉFINITIVEMENT :\n" +
        "- les équipes\n" +
        "- les poules\n" +
        "- tous les scores\n" +
        "- le classement\n\n" +
        "Souhaitez-vous continuer ?"
    )) {
        return;
    }

    // Confirmation 2
    const code = prompt(
        "Dernière confirmation\n\n" +
        "Tapez exactement RESET pour confirmer :"
    );

    if (code !== "RESET") {
        alert("Réinitialisation annulée.");
        return;
    }

    // Reset total
    localStorage.removeItem("dartTournament");

    state = {
        players: [],
        pools: { A: [], B: [] },
        matches: { A: [], B: [] },
        finals: [],
        started: false
    };

    renderPlayers();
    renderPools();
    renderFinals();
    renderRanking();

    alert("✅ Le tournoi a été entièrement réinitialisé.");
}