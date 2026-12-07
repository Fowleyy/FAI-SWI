
const API = "http://localhost:3000/api";

let allCircuits = [];
let currentPage = 1;
let pageSize = 5;

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Load circuits
async function loadCircuits() {
    const container = document.getElementById("circuitsList");

    try {
        const response = await fetch(`${API}/circuits`);

        if (!response.ok) {
            throw new Error("Failed to load circuits");
        }

        allCircuits = await response.json();

        // Update statistics
        document.getElementById("totalCircuits").textContent =
            allCircuits.length;

        document.getElementById("totalCountries").textContent =
            new Set(allCircuits.map(c => c.country)).size;

        document.getElementById("totalLaps").textContent =
            allCircuits.reduce((sum, c) => sum + Number(c.laps), 0);

        document.getElementById("circuitCount").textContent =
            `${allCircuits.length} circuits`;

        currentPage = 1;
        renderCircuits();

    } catch (error) {
        container.innerHTML =
            `<p class="empty-state">${escapeHtml(error.message)}</p>`;
    }
}

// Render circuits with pagination
function renderCircuits() {
    const container = document.getElementById("circuitsList");

    const totalPages = Math.max(
        1,
        Math.ceil(allCircuits.length / pageSize)
    );

    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;

    const pageCircuits = allCircuits.slice(startIndex, endIndex);

    container.innerHTML = pageCircuits.map(circuit => `
        <div class="circuit-card"
             data-id="${escapeHtml(circuit.circuit_id)}">

            <h2>${escapeHtml(circuit.name)}</h2>

            <p class="circuit-location">
                ${escapeHtml(circuit.city)},
                ${escapeHtml(circuit.country)}
            </p>

            <div class="circuit-stats">
                <div class="circuit-stat">
                    <span>Length</span>
                    <strong>${escapeHtml(circuit.length_km)} km</strong>
                </div>

                <div class="circuit-stat">
                    <span>Laps</span>
                    <strong>${escapeHtml(circuit.laps)}</strong>
                </div>
            </div>
        </div>
    `).join("");

    container.querySelectorAll(".circuit-card").forEach(card => {
        card.addEventListener("click", () => {
            openCircuitDetails(card.dataset.id);
        });
    });

    updatePagination();
}

// Update pagination controls
function updatePagination() {
    const totalPages = Math.max(
        1,
        Math.ceil(allCircuits.length / pageSize)
    );

    const start = allCircuits.length === 0
        ? 0
        : (currentPage - 1) * pageSize + 1;

    const end = Math.min(
        currentPage * pageSize,
        allCircuits.length
    );

    document.getElementById("paginationInfo").textContent =
        `Showing ${start}-${end} of ${allCircuits.length} circuits | Page ${currentPage} of ${totalPages}`;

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
            renderCircuits();
        });

        pageNumbers.appendChild(button);
    }
}

// Open circuit details
async function openCircuitDetails(id) {
    const main = document.querySelector("main");

    try {
        const [circuitResponse, racesResponse] = await Promise.all([
            fetch(`${API}/circuits/${encodeURIComponent(id)}`),
            fetch(`${API}/races`)
        ]);

        if (!circuitResponse.ok || !racesResponse.ok) {
            throw new Error("Failed to load circuit details");
        }

        const circuit = await circuitResponse.json();
        const races = await racesResponse.json();

        const circuitRaces = races.filter(
            race => race.circuit_id === circuit.circuit_id
        );

        main.innerHTML = `
            <button class="back-btn" id="backCircuits">
                ← Back to circuits
            </button>

            <section class="page-heading">
                <div class="circuit-detail-header">
                    <p class="subtitle">CIRCUIT DETAILS</p>
                    <h1>${escapeHtml(circuit.name)}</h1>
                    <p class="description">
                        ${escapeHtml(circuit.city)},
                        ${escapeHtml(circuit.country)}
                    </p>
                </div>
            </section>

            <section class="details-card">
                <h2>Circuit Information</h2>

                <div class="details-grid">
                    <div class="detail-item">
                        <span>Circuit ID</span>
                        <strong>${escapeHtml(circuit.circuit_id)}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Country</span>
                        <strong>${escapeHtml(circuit.country)}</strong>
                    </div>

                    <div class="detail-item">
                        <span>City</span>
                        <strong>${escapeHtml(circuit.city)}</strong>
                    </div>

                    <div class="detail-item">
                        <span>Track Length</span>
                        <strong>${escapeHtml(circuit.length_km)} km</strong>
                    </div>

                    <div class="detail-item">
                        <span>Race Laps</span>
                        <strong>${escapeHtml(circuit.laps)}</strong>
                    </div>
                </div>

                <div class="circuit-panel">
                    <h3>About the Circuit</h3>
                    <p>${escapeHtml(circuit.description)}</p>
                </div>
            </section>

            <section class="races-section" style="margin-top: 35px;">
                <div class="section-heading">
                    <h2>Associated Races</h2>
                    <span>${circuitRaces.length} races</span>
                </div>

                <div class="races-list">
                    ${circuitRaces.length > 0
                        ? circuitRaces.map(race => `
                            <div class="race-card"
                                 data-id="${escapeHtml(race.race_id)}">
                                <div class="race-info">
                                    <h3>${escapeHtml(race.name)}</h3>
                                    <p>Season ${escapeHtml(race.season)}</p>
                                </div>

                                <div class="race-winner">
                                    <span>Race Winner</span>
                                    <strong>${escapeHtml(race.winner)}</strong>
                                </div>

                                <div class="race-arrow">›</div>
                            </div>
                        `).join("")
                        : `<p class="empty-state">No associated races.</p>`
                    }
                </div>
            </section>
        `;

        document.getElementById("backCircuits").onclick = loadCircuits;

        main.querySelectorAll(".race-card").forEach(card => {
            card.addEventListener("click", () => {
                window.location.href =
                    `index.html?race=${encodeURIComponent(card.dataset.id)}`;
            });
        });

    } catch (error) {
        alert(error.message);
    }
}

// Pagination events
document.getElementById("prevPageBtn").addEventListener(
    "click",
    () => {
        if (currentPage > 1) {
            currentPage--;
            renderCircuits();
        }
    }
);

document.getElementById("nextPageBtn").addEventListener(
    "click",
    () => {
        const totalPages = Math.ceil(allCircuits.length / pageSize);

        if (currentPage < totalPages) {
            currentPage++;
            renderCircuits();
        }
    }
);

document.getElementById("pageSize").addEventListener(
    "change",
    event => {
        pageSize = Number(event.target.value);
        currentPage = 1;
        renderCircuits();
    }
);

loadCircuits();
