
require("dotenv").config();

const express = require("express");
const path = require("path");
const cors = require("cors");
const { MongoClient } = require("mongodb");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "client")));

if (!process.env.MONGO_URI || !process.env.DB_NAME) {
    console.error("Missing MONGO_URI or DB_NAME in backend/.env");
    process.exit(1);
}

const client = new MongoClient(process.env.MONGO_URI);

let db;

// ==========================================
// GET - všechny závody
// ==========================================
app.get("/api/races", async (req, res) => {
    try {
        const races = await db.collection("races")
            .find()
            .toArray();

        res.status(200).json(races);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==========================================
// GET - vyhledávání závodů
// DŮLEŽITÉ: musí být před /api/races/:id
// ==========================================
app.get("/api/races/search", async (req, res) => {
    try {
        const query = req.query.query;

        if (!query || !query.trim()) {
            return res.status(400).json({
                error: "Search query is required"
            });
        }

        const races = await db.collection("races")
            .find({
                $text: { $search: query }
            })
            .toArray();

        res.status(200).json(races);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==========================================
// GET - jeden závod podle ID
// ==========================================
app.get("/api/races/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id)) {
            return res.status(400).json({
                error: "Invalid race ID"
            });
        }

        const race = await db.collection("races")
            .findOne({ race_id: id });

        if (!race) {
            return res.status(404).json({
                error: "Race not found"
            });
        }

        res.status(200).json(race);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==========================================
// GET - jeden okruh podle ID
// ==========================================


// GET - všechny okruhy
app.get("/api/circuits", async (req, res) => {
    try {
        const circuits = await db.collection("circuits")
            .find()
            .toArray();

        res.status(200).json(circuits);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


app.get("/api/circuits/:id", async (req, res) => {
    try {
        const circuit = await db.collection("circuits")
            .findOne({
                circuit_id: req.params.id
            });

        if (!circuit) {
            return res.status(404).json({
                error: "Circuit not found"
            });
        }

        res.status(200).json(circuit);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==========================================
// POST - přidání nového závodu
// ==========================================
app.post("/api/races", async (req, res) => {
    try {
        const {
            race_id,
            name,
            season,
            date,
            winner,
            pole_position,
            fastest_lap,
            circuit_id,
            description
        } = req.body;

        if (
            !Number.isInteger(race_id) ||
            !name?.trim() ||
            !Number.isInteger(season) ||
            !date ||
            !winner?.trim() ||
            !pole_position?.trim() ||
            !fastest_lap?.trim() ||
            !circuit_id?.trim() ||
            !description?.trim()
        ) {
            return res.status(400).json({
                error: "Invalid or missing fields"
            });
        }

        const parsedDate = new Date(date);

        if (isNaN(parsedDate.getTime())) {
            return res.status(400).json({
                error: "Invalid date"
            });
        }

        const circuit = await db.collection("circuits")
            .findOne({ circuit_id });

        if (!circuit) {
            return res.status(400).json({
                error: "Circuit does not exist"
            });
        }

        const existing = await db.collection("races")
            .findOne({ race_id });

        if (existing) {
            return res.status(409).json({
                error: "Race ID already exists"
            });
        }

        const newRace = {
            race_id,
            name: name.trim(),
            season,
            date: parsedDate,
            winner: winner.trim(),
            pole_position: pole_position.trim(),
            fastest_lap: fastest_lap.trim(),
            circuit_id,
            description: description.trim()
        };

        await db.collection("races").insertOne(newRace);

        res.status(201).json(newRace);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==========================================
// PUT - úprava existujícího závodu
// ==========================================
app.put("/api/races/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id)) {
            return res.status(400).json({
                error: "Invalid race ID"
            });
        }

        const allowedFields = [
            "name",
            "season",
            "date",
            "winner",
            "pole_position",
            "fastest_lap",
            "circuit_id",
            "description"
        ];

        const updateData = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                error: "No fields to update"
            });
        }

        if (updateData.date !== undefined) {
            const parsedDate = new Date(updateData.date);

            if (isNaN(parsedDate.getTime())) {
                return res.status(400).json({
                    error: "Invalid date"
                });
            }

            updateData.date = parsedDate;
        }

        if (
            updateData.season !== undefined &&
            !Number.isInteger(updateData.season)
        ) {
            return res.status(400).json({
                error: "Invalid season"
            });
        }

        for (const field of [
            "name",
            "winner",
            "pole_position",
            "fastest_lap",
            "description"
        ]) {
            if (updateData[field] !== undefined) {
                if (
                    typeof updateData[field] !== "string" ||
                    !updateData[field].trim()
                ) {
                    return res.status(400).json({
                        error: `Invalid ${field}`
                    });
                }

                updateData[field] = updateData[field].trim();
            }
        }

        if (updateData.circuit_id !== undefined) {
            if (typeof updateData.circuit_id !== "string") {
                return res.status(400).json({
                    error: "Invalid circuit ID"
                });
            }

            const circuit = await db.collection("circuits")
                .findOne({
                    circuit_id: updateData.circuit_id
                });

            if (!circuit) {
                return res.status(400).json({
                    error: "Circuit does not exist"
                });
            }
        }

        const result = await db.collection("races").updateOne(
            { race_id: id },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                error: "Race not found"
            });
        }

        res.status(200).json({
            message: "Race updated successfully"
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==========================================
// DELETE - smazání závodu
// ==========================================
app.delete("/api/races/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id)) {
            return res.status(400).json({
                error: "Invalid race ID"
            });
        }

        const result = await db.collection("races")
            .deleteOne({
                race_id: id
            });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                error: "Race not found"
            });
        }

        res.status(200).json({
            message: "Race deleted successfully"
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==========================================
// START SERVER
// ==========================================
async function startServer() {
    try {
        await client.connect();

        db = client.db(process.env.DB_NAME);

        console.log("MongoDB connected successfully!");

        app.listen(process.env.PORT || 3000, () => {
            console.log(
                `Server running on http://localhost:${process.env.PORT || 3000}`
            );
        });

    } catch (error) {
        console.error("Server error:", error);
    }
}

startServer();
