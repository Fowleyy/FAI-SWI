
const express = require("express");
const { MongoClient } = require("mongodb");

// ==========================================
// 1. CREATE API APPLICATION
// ==========================================

const app = express();
app.use(express.json());
app.use(express.static("public"));

const PORT = process.env.PORT || 3000;

// ==========================================
// 2. CONNECT TO MONGODB ATLAS
// ==========================================

if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is missing.");
    process.exit(1);
}

const client = new MongoClient(process.env.MONGODB_URI);
let db;

// ==========================================
// 3. TEST ENDPOINT
// ==========================================

app.get("/", (req, res) => {
    res.send("My API is running!");
});

// ==========================================
// 4. GET ALL COURSES
// ==========================================

app.get("/courses", async (req, res) => {
    try {
        const courses = await db.collection("courses")
            .find()
            .sort({ name: 1 })
            .toArray();

        res.status(200).json(courses);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not read courses from the database"
        });
    }
});

// ==========================================
// 5. GET COURSE COUNT
// ==========================================

app.get("/courses/count", async (req, res) => {
    try {
        const count = await db.collection("courses").countDocuments();
        res.status(200).json({ count: count });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not count courses"
        });
    }
});

// ==========================================
// 6. GET COURSES SEARCH
// ==========================================

app.get("/courses/search", async (req, res) => {
    try {
        const query = req.query.query;

        if (typeof query !== "string" || query.trim() === "") {
            return res.status(400).json({
                error: "Give a search term, for example /courses/search?query=data"
            });
        }

        let limit = 10;

        if (req.query.limit !== undefined) {
            limit = Number(req.query.limit);

            if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
                return res.status(400).json({
                    error: "limit must be a whole number from 1 to 50"
                });
            }
        }

        const filter = {
            $text: { $search: query }
        };

        if (req.query.department) {
            filter.department = req.query.department;
        }

        const courses = await db.collection("courses")
            .find(filter, {
                projection: {
                    score: { $meta: "textScore" }
                }
            })
            .sort({ score: { $meta: "textScore" } })
            .limit(limit)
            .toArray();

        res.status(200).json(courses);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not search the courses"
        });
    }
});

// ==========================================
// 7. GET ONE COURSE BY ID
// ==========================================

app.get("/courses/:id", async (req, res) => {
    try {
        const id = req.params.id.toUpperCase();

        const course = await db.collection("courses")
            .findOne(
                { course_id: id },
                { projection: { _id: 0 } }
            );

        if (!course) {
            return res.status(404).json({
                error: `Course ${id} not found`
            });
        }

        res.status(200).json(course);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not read the course from the database"
        });
    }
});

// ==========================================
// 8. GET ALL STUDENTS
// ==========================================

app.get("/students", async (req, res) => {
    try {
        const students = await db.collection("students")
            .find()
            .toArray();

        res.status(200).json(students);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not read students from the database"
        });
    }
});

// ==========================================
// 9. GET ONE STUDENT BY ID
// ==========================================

app.get("/students/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id)) {
            return res.status(400).json({
                error: "Student ID must be a whole number, for example 1001"
            });
        }

        const student = await db.collection("students")
            .findOne({ student_id: id });

        if (!student) {
            return res.status(404).json({
                error: `Student ${id} not found`
            });
        }

        res.status(200).json(student);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not read the student from the database"
        });
    }
});

// ==========================================
// 10. GET STUDENT ENROLLMENTS
// ==========================================

app.get("/students/:id/enrollments", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id)) {
            return res.status(400).json({
                error: "Student ID must be a whole number, for example 1001"
            });
        }

        const enrollments = await db.collection("enrollments")
            .find({ student_id: id })
            .toArray();

        res.status(200).json(enrollments);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not read enrollments from the database"
        });
    }
});

// ==========================================
// 11. POST NEW COURSE
// ==========================================

app.post("/courses", async (req, res) => {
    try {
        const body = req.body || {};
        const errors = [];

        if (typeof body.course_id !== "string" || body.course_id.trim() === "") {
            errors.push("course_id is required and must be text");
        }

        if (typeof body.name !== "string" || body.name.trim() === "") {
            errors.push("name is required and must be text");
        }

        if (!Number.isInteger(body.credits) || body.credits < 1 || body.credits > 30) {
            errors.push("credits is required and must be a whole number from 1 to 30");
        }

        if (errors.length > 0) {
            return res.status(400).json({ errors: errors });
        }

        const existing = await db.collection("courses")
            .findOne({ course_id: body.course_id });

        if (existing) {
            return res.status(409).json({
                error: `Course ${body.course_id} already exists`
            });
        }

        const newCourse = {
            course_id: body.course_id,
            name: body.name,
            credits: body.credits,
            teacher: body.teacher || "",
            department: body.department || "",
            description: body.description || ""
        };

        const result = await db.collection("courses").insertOne(newCourse);
        newCourse._id = result.insertedId;

        res.status(201).json(newCourse);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not add the course"
        });
    }
});

// ==========================================
// 12. POST NEW STUDENT
// ==========================================

app.post("/students", async (req, res) => {
    try {
        const body = req.body || {};
        const errors = [];

        if (!Number.isInteger(body.student_id)) {
            errors.push("student_id must be a whole number");
        }

        if (typeof body.name !== "string" || body.name.trim() === "") {
            errors.push("name is required");
        }

        if (typeof body.email !== "string" || !body.email.includes("@")) {
            errors.push("email must contain @");
        }

        if (errors.length > 0) {
            return res.status(400).json({ errors: errors });
        }

        const existing = await db.collection("students")
            .findOne({ student_id: body.student_id });

        if (existing) {
            return res.status(409).json({
                error: `Student ${body.student_id} already exists`
            });
        }

        const newStudent = {
            student_id: body.student_id,
            name: body.name,
            email: body.email,
            program: body.program || "",
            age: body.age || null
        };

        const result = await db.collection("students").insertOne(newStudent);
        newStudent._id = result.insertedId;

        res.status(201).json(newStudent);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not add the student"
        });
    }
});

// ==========================================
// 13. PUT /courses/:id
// CHANGE AN EXISTING COURSE
// ==========================================

app.put("/courses/:id", async (req, res) => {
    try {
        const id = req.params.id.toUpperCase();
        const body = req.body || {};

        const errors = [];

        // Validate only fields that were sent
        if (body.name !== undefined &&
            (typeof body.name !== "string" || body.name.trim() === "")) {
            errors.push("name must be text and not empty");
        }

        if (body.credits !== undefined &&
            (!Number.isInteger(body.credits) || body.credits < 1 || body.credits > 30)) {
            errors.push("credits must be a whole number from 1 to 30");
        }

        if (errors.length > 0) {
            return res.status(400).json({ errors: errors });
        }

        // Only these fields can be changed
        const allowed = ["name", "credits", "teacher", "department", "description"];
        const changes = {};

        for (const field of allowed) {
            if (body[field] !== undefined) {
                changes[field] = body[field];
            }
        }

        if (Object.keys(changes).length === 0) {
            return res.status(400).json({
                error: "Send at least one field to change: " + allowed.join(", ")
            });
        }

        // Update the course
        const result = await db.collection("courses").updateOne(
            { course_id: id },
            { $set: changes }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                error: `Course ${id} not found`
            });
        }

        // Return the updated course
        const course = await db.collection("courses")
            .findOne({ course_id: id });

        res.status(200).json(course);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not change the course"
        });
    }
});

// ==========================================
// 14. PUT /students/:id
// CHANGE AN EXISTING STUDENT
// ==========================================

app.put("/students/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id)) {
            return res.status(400).json({
                error: "Student ID must be a whole number, for example 1001"
            });
        }

        const body = req.body || {};
        const errors = [];

        if (body.name !== undefined &&
            (typeof body.name !== "string" || body.name.trim() === "")) {
            errors.push("name must be text and not empty");
        }

        if (body.email !== undefined &&
            (typeof body.email !== "string" || !body.email.includes("@"))) {
            errors.push("email must contain @");
        }

        if (body.age !== undefined &&
            (!Number.isInteger(body.age) || body.age < 15 || body.age > 100)) {
            errors.push("age must be a whole number from 15 to 100");
        }

        if (errors.length > 0) {
            return res.status(400).json({ errors: errors });
        }

        const allowed = ["name", "email", "program", "age"];
        const changes = {};

        for (const field of allowed) {
            if (body[field] !== undefined) {
                changes[field] = body[field];
            }
        }

        if (Object.keys(changes).length === 0) {
            return res.status(400).json({
                error: "Send at least one field to change: " + allowed.join(", ")
            });
        }

        const result = await db.collection("students").updateOne(
            { student_id: id },
            { $set: changes }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                error: `Student ${id} not found`
            });
        }

        const student = await db.collection("students")
            .findOne({ student_id: id });

        res.status(200).json(student);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not change the student"
        });
    }
});

// ==========================================
// 15. DELETE /courses/:id
// DELETE COURSE, BUT PROTECT ENROLLMENTS
// ==========================================

app.delete("/courses/:id", async (req, res) => {
    try {
        const id = req.params.id.toUpperCase();

        // Check whether students are enrolled in this course
        const enrolled = await db.collection("enrollments")
            .countDocuments({ course_id: id });

        if (enrolled > 0) {
            return res.status(409).json({
                error: `Course ${id} has ${enrolled} enrollments and cannot be deleted`
            });
        }

        // Delete the course
        const result = await db.collection("courses")
            .deleteOne({ course_id: id });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                error: `Course ${id} not found`
            });
        }

        res.status(200).json({
            message: `Course ${id} deleted`
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not delete the course"
        });
    }
});

// ==========================================
// 16. CONNECT AND START SERVER
// ==========================================

async function start() {
    await client.connect();

    db = client.db(process.env.DB_NAME);

    console.log("Connected to MongoDB Atlas");

    app.listen(PORT, (error) => {
        if (error) {
            console.error("Could not start the API:", error.message);
            process.exit(1);
        }

        console.log(`API running at http://localhost:${PORT}`);
    });
}

start().catch((error) => {
    console.error("Could not connect to MongoDB:", error.message);
    process.exit(1);
});
