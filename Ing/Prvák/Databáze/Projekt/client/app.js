
const API = "http://localhost:3000/api";

let allRaces = [];
let allCircuits = [];
let currentRaceResults = [];
let currentView = "home";

let currentPage = 1;
let pageSize = 5;
let displayedRaces = [];

// Escape HTML to safely display database values
function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// API helper
async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Request failed");
    }

    return data;
}

// Load initial data
async function initializeApp() {
    try {
        allCircuits = await apiRequest(`${API}/circuits`);
        await loadHome();
    } catch (error) {
        document.getElementById("racesList").innerHTML =
            `<p class="empty-state">${escapeHtml(error.message)}</p>`;
    }
}

// Load Home screen
async function loadHome() {
    currentView = "home";

    const main = document.querySelector("main");

    if (!main.querySelector("#racesList")) {
        location.reload();
        return;
    }

    try {
        allRaces = await apiRequest(`${API}/races`);

        currentRaceResults = allRaces;

        populateFilters();
        applyFilters();

    } catch (error) {
        document.getElementById("racesList").innerHTML =
            `<p class="empty-state">${escapeHtml(error.message)}</p>`;
    }
}

// Update statistics
function updateStatistics(races) {
    document.getElementById("totalRaces").textContent =
        races.length;

    const seasons = new Set(races.map(race => race.season));

    document.getElementById("totalSeasons").textContent =
        seasons.size;

    document.getElementById("totalCircuits").textContent =
        allCircuits.length;

    document.getElementById("raceCount").textContent =
        `${races.length} races`;
}

// Populate season and circuit filters
function populateFilters() {
    const seasonFilter = document.getElementById("seasonFilter");
    const circuitFilter = document.getElementById("circuitFilter");

    const seasons = [...new Set(allRaces.map(race => race.season))]
        .sort((a, b) => b - a);

    seasonFilter.innerHTML = `
        <option value="">All seasons</option>
        ${seasons.map(season => `
            <option value="${escapeHtml(season)}">${escapeHtml(season)}</option>
        `).join("")}
    `;

    circuitFilter.innerHTML = `
        <option value="">All circuits</option>
        ${allCircuits.map(circuit => `
            <option value="${escapeHtml(circuit.circuit_id)}">
                ${escapeHtml(circuit.name)}
            </option>
        `).join("")}
    `;
}

// Apply filters and sorting
function applyFilters() {
    const selectedSeason = document.getElementById("seasonFilter").value;
    const selectedCircuit = document.getElementById("circuitFilter").value;
    const sortOrder = document.getElementById("sortFilter").value;

    const filteredRaces = currentRaceResults.filter(race => {
        const matchesSeason =
            !selectedSeason || String(race.season) === selectedSeason;

        const matchesCircuit =
            !selectedCircuit || race.circuit_id === selectedCircuit;

        return matchesSeason && matchesCircuit;
    });

    // Sort races
    filteredRaces.sort((a, b) => {
        switch (sortOrder) {
            case "date-asc":
                return new Date(a.date) - new Date(b.date);

            case "date-desc":
                return new Date(b.date) - new Date(a.date);

            case "name-asc":
                return a.name.localeCompare(b.name);

            case "name-desc":
                return b.name.localeCompare(a.name);

            case "winner-asc":
                return a.winner.localeCompare(b.winner);

            default:
                return 0;
        }
    });

        currentPage = 1;

        renderRaces(filteredRaces);
        updateStatistics(filteredRaces);
}

// Render race list
// Render race list with pagination
function renderRaces(races) {
    const container = document.getElementById("racesList");

    displayedRaces = races;

    const totalPages = Math.max(1, Math.ceil(races.length / pageSize));

    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    if (races.length === 0) {
        container.innerHTML =
            `<p class="empty-state">No races found.</p>`;

        updatePagination(0);
        return;
    }

    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;

    const pageRaces = races.slice(startIndex, endIndex);

    container.innerHTML = pageRaces.map(race => {
        const circuit = allCircuits.find(
            item => item.circuit_id === race.circuit_id
        );

        const date = new Date(race.date).toLocaleDateString();

        return `
            <div class="race-card" data-id="${escapeHtml(race.race_id)}">
                <div class="race-info">
                    <h3>${escapeHtml(race.name)}</h3>
                    <p>
                        ${escapeHtml(race.season)}
                        &nbsp; • &nbsp;
                        ${escapeHtml(date)}
                        &nbsp; • &nbsp;
                        ${escapeHtml(circuit?.name || race.circuit_id)}
                    </p>
                </div>

                <div class="race-winner">
                    <span>Race Winner</span>
                    <strong>${escapeHtml(race.winner)}</strong>
                </div>

                <div class="race-arrow">›</div>
            </div>
        `;
    }).join("");

    container.querySelectorAll(".race-card").forEach(card => {
        card.addEventListener("click", () => {
            openDetails(Number(card.dataset.id));
        });
    });

    updatePagination(races.length);
}

// Update pagination controls
function updatePagination(totalRaces) {
    const totalPages = Math.max(1, Math.ceil(totalRaces / pageSize));

    const start = totalRaces === 0
        ? 0
        : (currentPage - 1) * pageSize + 1;

    const end = Math.min(currentPage * pageSize, totalRaces);

    document.getElementById("paginationInfo").textContent =
        `Showing ${start}-${end} of ${totalRaces} races | Page ${currentPage} of ${totalPages}`;

    document.getElementById("prevPageBtn").disabled =
        currentPage === 1;

    document.getElementById("nextPageBtn").disabled =
        currentPage === totalPages;

    const pageNumbers = document.getElementById("pageNumbers");

    pageNumbers.innerHTML = "";

    for (let i = 1; i <= totalPages; i++) {
        const button = document.createElement("button");

        button.textContent = i;
        button.className = "page-number";

        if (i === currentPage) {
            button.classList.add("active");
        }

        button.addEventListener("click", () => {
            currentPage = i;
            renderRaces(displayedRaces);
        });

        pageNumbers.appendChild(button);
    }
}

// Search races using MongoDB text index
async function searchRaces() {
    const query = document.getElementById("searchInput").value.trim();

    if (!query) {
        currentRaceResults = allRaces;
        applyFilters();
        return;
    }

    try {
        currentRaceResults = await apiRequest(
            `${API}/races/search?query=${encodeURIComponent(query)}`
        );

        applyFilters();

    } catch (error) {
        document.getElementById("racesList").innerHTML =
            `<p class="empty-state">${escapeHtml(error.message)}</p>`;
    }
}

// Open Details screen
async function openDetails(id) {
    try {
        const race = await apiRequest(`${API}/races/${id}`);

        const circuit = await apiRequest(
            `${API}/circuits/${encodeURIComponent(race.circuit_id)}`
        );

        currentView = "details";

        document.querySelector("main").innerHTML = `
            <button class="back-btn" id="backBtn">← Back to races</button>

            <section class="page-heading">
                <div>
                    <p class="subtitle">RACE DETAILS</p>
                    <h1>${escapeHtml(race.name)}</h1>
                    <p class="description">
                        Formula 1 Season ${escapeHtml(race.season)}
                    </p>
                </div>
            </section>

            <section class="details-card">
                <h2>Race Information</h2>

                <div class="details-grid">
                    <div class="detail-item">
                        <span>Race ID</span>
                        <strong>${escapeHtml(race.race_id)}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Season</span>
                        <strong>${escapeHtml(race.season)}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Date</span>
                        <strong>${escapeHtml(new Date(race.date).toLocaleDateString())}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Winner</span>
                        <strong>${escapeHtml(race.winner)}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Pole Position</span>
                        <strong>${escapeHtml(race.pole_position)}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Fastest Lap</span>
                        <strong>${escapeHtml(race.fastest_lap)}</strong>
                    </div>
                </div>

                <div class="circuit-panel">
                    <h2>${escapeHtml(circuit.name)}</h2>

                    <p>
                        ${escapeHtml(circuit.city)},
                        ${escapeHtml(circuit.country)}
                    </p>

                    <p>
                        Length: ${escapeHtml(circuit.length_km)} km
                        &nbsp; • &nbsp;
                        Laps: ${escapeHtml(circuit.laps)}
                    </p>

                    <p>${escapeHtml(circuit.description)}</p>
                </div>

                <div class="circuit-panel">
                    <h3>Race Description</h3>
                    <p>${escapeHtml(race.description)}</p>
                </div>

                <div class="actions">
                    <button class="primary-btn" id="editBtn">
                        Edit Race
                    </button>

                    <button class="danger-btn" id="deleteBtn">
                        Delete Race
                    </button>
                </div>
            </section>
        `;

        document.getElementById("backBtn").onclick = loadHome;

        document.getElementById("editBtn").onclick = () => {
            showRaceForm(race);
        };

        document.getElementById("deleteBtn").onclick = () => {
            deleteRace(race.race_id);
        };

    } catch (error) {
        alert(error.message);
    }
}

// New race
function createNewRace() {
    showRaceForm(null);
}

// Display New / Edit form
function showRaceForm(race = null) {
    currentView = race ? "edit" : "new";

    const isEdit = race !== null;

    document.querySelector("main").innerHTML = `
        <button class="back-btn" id="backBtn">← Back to races</button>

        <p class="subtitle">FORMULA 1 DATABASE</p>
        <h1>${isEdit ? "Edit Race" : "New Race"}</h1>

        <section class="form-card">
            <h2>${isEdit ? "Update Race Information" : "Create New Race"}</h2>

            <form id="raceForm">
                <div class="form-grid">

                    <div class="form-group">
                        <label>Race ID</label>
                        <input type="number" name="race_id"
                            value="${escapeHtml(race?.race_id ?? "")}"
                            ${isEdit ? "disabled" : "required"}>
                    </div>

                    <div class="form-group">
                        <label>Race Name</label>
                        <input type="text" name="name"
                            value="${escapeHtml(race?.name ?? "")}"
                            required>
                    </div>

                    <div class="form-group">
                        <label>Season</label>
                        <input type="number" name="season"
                            value="${escapeHtml(race?.season ?? "")}"
                            required>
                    </div>

                    <div class="form-group">
                        <label>Date</label>
                        <input type="date" name="date"
                            value="${race?.date ? new Date(race.date).toISOString().slice(0, 10) : ""}"
                            required>
                    </div>

                    <div class="form-group">
                        <label>Winner</label>
                        <input type="text" name="winner"
                            value="${escapeHtml(race?.winner ?? "")}"
                            required>
                    </div>

                    <div class="form-group">
                        <label>Pole Position</label>
                        <input type="text" name="pole_position"
                            value="${escapeHtml(race?.pole_position ?? "")}"
                            required>
                    </div>

                    <div class="form-group">
                        <label>Fastest Lap</label>
                        <input type="text" name="fastest_lap"
                            value="${escapeHtml(race?.fastest_lap ?? "")}"
                            required>
                    </div>

                    <div class="form-group">
                        <label>Circuit</label>
                        <select name="circuit_id" required>
                            ${allCircuits.map(circuit => `
                                <option value="${escapeHtml(circuit.circuit_id)}"
                                    ${race?.circuit_id === circuit.circuit_id ? "selected" : ""}>
                                    ${escapeHtml(circuit.name)}
                                </option>
                            `).join("")}
                        </select>
                    </div>

                    <div class="form-group full">
                        <label>Description</label>
                        <textarea name="description" required>${escapeHtml(race?.description ?? "")}</textarea>
                    </div>

                </div>

                <p class="form-message" id="formMessage"></p>

                <div class="actions">
                    <button type="submit" class="primary-btn">
                        ${isEdit ? "Save Changes" : "Create Race"}
                    </button>

                    <button type="button" class="secondary-btn" id="cancelBtn">
                        Cancel
                    </button>
                </div>
            </form>
        </section>
    `;

    document.getElementById("backBtn").onclick = loadHome;
    document.getElementById("cancelBtn").onclick = isEdit
        ? () => openDetails(race.race_id)
        : loadHome;

    document.getElementById("raceForm").onsubmit = async event => {
        event.preventDefault();

        const form = new FormData(event.target);

        const data = Object.fromEntries(form.entries());

        data.race_id = Number(data.race_id);
        data.season = Number(data.season);

        const message = document.getElementById("formMessage");

        try {
            if (isEdit) {
                await apiRequest(`${API}/races/${race.race_id}`, {
                    method: "PUT",
                    body: JSON.stringify(data)
                });
            } else {
                await apiRequest(`${API}/races`, {
                    method: "POST",
                    body: JSON.stringify(data)
                });
            }

            await loadHome();

        } catch (error) {
            message.textContent = error.message;
        }
    };
}

// Delete race
async function deleteRace(id) {
    if (!confirm("Are you sure you want to delete this race?")) {
        return;
    }

    try {
        await apiRequest(`${API}/races/${id}`, {
            method: "DELETE"
        });

        await loadHome();

    } catch (error) {
        alert(error.message);
    }
}


// Button events
document.getElementById("searchBtn").addEventListener(
    "click",
    searchRaces
);

document.getElementById("searchInput").addEventListener(
    "keydown",
    event => {
        if (event.key === "Enter") {
            searchRaces();
        }
    }
);

document.getElementById("resetBtn").addEventListener(
    "click",
    () => {
        document.getElementById("searchInput").value = "";
        currentRaceResults = allRaces;
        applyFilters();
    }
);

// Filter events
document.getElementById("seasonFilter").addEventListener(
    "change",
    applyFilters
);

document.getElementById("circuitFilter").addEventListener(
    "change",
    applyFilters
);

document.getElementById("sortFilter").addEventListener(
    "change",
    applyFilters
);

// Clear selected filters
document.getElementById("clearFiltersBtn").addEventListener(
    "click",
    () => {
        document.getElementById("seasonFilter").value = "";
        document.getElementById("circuitFilter").value = "";
        document.getElementById("sortFilter").value = "date-desc";

        applyFilters();
    }
);

document.getElementById("newRaceBtn").addEventListener(
    "click",
    createNewRace
);

// Pagination events
document.getElementById("prevPageBtn").addEventListener(
    "click",
    () => {
        if (currentPage > 1) {
            currentPage--;
            renderRaces(displayedRaces);
        }
    }
);

document.getElementById("nextPageBtn").addEventListener(
    "click",
    () => {
        const totalPages = Math.ceil(displayedRaces.length / pageSize);

        if (currentPage < totalPages) {
            currentPage++;
            renderRaces(displayedRaces);
        }
    }
);

document.getElementById("pageSize").addEventListener(
    "change",
    event => {
        pageSize = Number(event.target.value);
        currentPage = 1;
        renderRaces(displayedRaces);
    }
);

// Start application
initializeApp();
