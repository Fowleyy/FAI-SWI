# Formula 1 Archive – Semester Project

## 1. Student and project

- **Student ID:** A26349
- **Student name:** Daniel Václav Kubíček
- **Project title:** Formula 1 Archive
- **Description:** Webová aplikace pro prohlížení a správu historických závodů Formule 1 a závodních okruhů. Uživatel může procházet seznam závodů a okruhů, vyhledávat závody pomocí full-textového vyhledávání, zobrazit detail závodu včetně souvisejícího okruhu a vytvářet, upravovat a mazat závody.

## 2. Technology stack

- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas, MongoDB Node.js Driver
- **Client:** HTML, CSS, JavaScript
- **API testing tool:** Thunder Client

## 3. Data model

### Collection: `races`

Fields used by the application:

| Field | Description |
|---|---|
| `race_id` | Numeric identifier of the race |
| `name` | Race name |
| `season` | Season year |
| `date` | Race date |
| `winner` | Race winner |
| `pole_position` | Driver starting from pole position |
| `fastest_lap` | Driver with the fastest lap |
| `circuit_id` | Identifier of the related circuit |
| `description` | Race description |

### Collection: `circuits`

Fields used by the application:

| Field | Description |
|---|---|
| `circuit_id` | Circuit identifier |
| `name` | Circuit name |
| `country` | Country |
| `city` | City |
| `length_km` | Track length in kilometres |
| `laps` | Number of race laps |
| `description` | Circuit description |

### Relationship

The common field is `circuit_id`. The value of `races.circuit_id` references `circuits.circuit_id`. One circuit can be related to multiple races. The backend checks that a circuit exists before inserting a race or changing its circuit reference. The client uses this relationship to show circuit information related to a race.

## 4. Text index

The text index is created on the `races` collection and covers the fields `name`, `winner`, `pole_position`, `fastest_lap`, and `description`.

Create the index using the command in `database/indexes.txt`:

```javascript
db.races.createIndex({
  name: "text",
  winner: "text",
  pole_position: "text",
  fastest_lap: "text",
  description: "text"
})
```

The API endpoint `GET /api/races/search?query=...` uses MongoDB `$text` search:

```javascript
db.races.find({ $text: { $search: query } })
```

The client sends the entered search phrase to this endpoint. MongoDB performs the full-text search using the text index and the API returns matching races as JSON.

## 5. API endpoints

Base URL: `http://localhost:3000`

| Method | URL | Description |
|---|---|---|
| GET | `/api/races` | Returns all races |
| GET | `/api/races/search?query=...` | Searches races using the MongoDB text index |
| GET | `/api/races/:id` | Returns one race by `race_id` |
| POST | `/api/races` | Creates a race |
| PUT | `/api/races/:id` | Updates an existing race |
| DELETE | `/api/races/:id` | Deletes a race |
| GET | `/api/circuits` | Returns all circuits |
| GET | `/api/circuits/:id` | Returns one circuit by `circuit_id` |

## 6. How to run

### Requirements

- Node.js and npm
- MongoDB Atlas database and connection string
- Both collections imported into the database

### Setup

1. Create or select a MongoDB Atlas database.
2. Import `database/races.json` into a collection named `races`.
3. Import `database/circuits.json` into a collection named `circuits`.
4. Run the commands from `database/indexes.txt` in `mongosh` after selecting the database. Make sure the text index exists before using the search feature.
5. Open a terminal in the `backend` directory.
6. Copy `.env.example` to `.env`.
7. Set `MONGO_URI` to your MongoDB Atlas connection string and `DB_NAME` to your database name. Keep `.env` private and do not submit it.
8. Install dependencies:

   ```bash
   npm install
   ```

9. Start the backend:

   ```bash
   npm start
   ```

10. Open `http://localhost:3000` in a browser. The client is served by the Express backend.
