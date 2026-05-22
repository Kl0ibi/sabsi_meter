import cors from "cors";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import {
  createSubject,
  deleteSubject,
  initDb,
  listSubjects,
  updateSubjectProgress
} from "./db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, "../dist");
const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get("/api/progress", async (_request, response) => {
  const subjects = await listSubjects();
  response.json({ subjects });
});

app.post("/api/subjects", async (request, response) => {
  const name = String(request.body.name || "").trim();
  const progress = Number(request.body.progress);

  if (!name) {
    return response.status(400).json({ error: "Fachname fehlt." });
  }

  if (Number.isNaN(progress) || progress < 0 || progress > 100) {
    return response
      .status(400)
      .json({ error: "Lernstand muss zwischen 0 und 100 liegen." });
  }

  try {
    const subject = await createSubject(name, Math.round(progress));
    return response.status(201).json(subject);
  } catch (error) {
    if (error.code === "23505") {
      return response.status(409).json({ error: "Dieses Fach gibt es schon." });
    }

    return response.status(500).json({ error: "Speichern fehlgeschlagen." });
  }
});

app.put("/api/subjects/:id", async (request, response) => {
  const id = Number(request.params.id);
  const progress = Number(request.body.progress);

  if (Number.isNaN(id) || Number.isNaN(progress) || progress < 0 || progress > 100) {
    return response.status(400).json({ error: "Ungültige Eingabe." });
  }

  const subject = await updateSubjectProgress(id, Math.round(progress));

  if (!subject) {
    return response.status(404).json({ error: "Fach nicht gefunden." });
  }

  return response.json(subject);
});

app.delete("/api/subjects/:id", async (request, response) => {
  const id = Number(request.params.id);

  if (Number.isNaN(id)) {
    return response.status(400).json({ error: "Ungültige Eingabe." });
  }

  const subject = await deleteSubject(id);

  if (!subject) {
    return response.status(404).json({ error: "Fach nicht gefunden." });
  }

  return response.status(204).send();
});

app.use(express.static(distPath));

app.get("*", (_request, response) => {
  response.sendFile(path.join(distPath, "index.html"));
});

initDb()
  .then(() => {
    app.listen(port, () => {
      console.log(`Sabsi Meter server listening on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("Database initialization failed", error);
    process.exit(1);
  });
