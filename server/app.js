import express from "express";
import { ObjectId } from "mongodb";
import { fileURLToPath } from "node:url";
import { stages } from "../stages.js";

function parseRecord(body) {
  const record = {};
  for (const [field, max] of Object.entries({
    company: 80,
    role: 100,
    notes: 600,
  })) {
    const value = body?.[field] ?? "";
    if (
      typeof value !== "string" ||
      value.trim().length > max ||
      (field !== "notes" && !value.trim())
    )
      return { error: `Enter a valid ${field} (up to ${max} characters).` };
    record[field] = value.trim();
  }
  if (!stages.includes(body.stage)) return { error: "Choose a valid stage." };
  const date = body.followUp ?? "";
  if (
    typeof date !== "string" ||
    (date &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date))
  )
    return { error: "Choose a valid follow-up date." };
  return { ...record, stage: body.stage, followUp: date };
}
export function createApp(collection) {
  const app = express();
  app.use(express.json({ limit: "16kb" }));
  const path = "/api/applications";
  app.param("id", (req, res, next, id) => {
    if (!/^[a-f0-9]{24}$/i.test(id))
      return res.status(400).json({ error: "Invalid application ID." });
    req.key = { _id: new ObjectId(id) };
    next();
  });
  app.get(path, async (req, res) =>
    res.json(
      await collection.find().sort({ updatedAt: -1, _id: -1 }).toArray(),
    ),
  );
  function validate(req, res, next) {
    const data = parseRecord(req.body);
    if (data.error) return res.status(400).json(data);
    req.record = { ...data, updatedAt: new Date() };
    next();
  }
  app.post(path, validate, async (req, res) => {
    const { insertedId } = await collection.insertOne(req.record);
    res.status(201).json({ ...req.record, _id: insertedId });
  });
  app.put(path + "/:id", validate, async (req, res) => {
    const result = await collection.findOneAndUpdate(
      req.key,
      { $set: req.record },
      { returnDocument: "after" },
    );
    if (result) return res.json(result);
    res.status(404).json({ error: "Application no longer exists." });
  });
  app.delete(path + "/:id", async (req, res) => {
    const result = await collection.deleteOne(req.key);
    if (result.deletedCount) return res.sendStatus(204);
    res.status(404).json({ error: "Application no longer exists." });
  });
  app.use(
    express.static(fileURLToPath(new URL("../client/dist", import.meta.url))),
  );
  app.use((req, res) => res.status(404).json({ error: "Route not found." }));
  app.use((err, req, res, next) => {
    if (err.status === 413)
      return res.status(413).json({ error: "Request too large." });
    if (err.status === 400)
      return res.status(400).json({ error: "Invalid JSON." });
    console.error(err.name);
    res.status(503).json({ error: "Storage unavailable. Please try again." });
  });
  return app;
}
