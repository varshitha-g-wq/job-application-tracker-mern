import { MongoClient } from "mongodb";
import { createApp } from "./app.js";
const client = new MongoClient(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/shortlist",
  { serverSelectionTimeoutMS: 5000 },
);
try {
  await client.connect();
  const port = Number(process.env.PORT || 3000);
  const server = createApp(client.db().collection("applications")).listen(
    port,
    "127.0.0.1",
    () => console.log(`http://127.0.0.1:${port}`),
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => server.close(() => client.close()));
} catch {
  console.error(
    "Cannot connect to MongoDB. Check MONGODB_URI and start MongoDB.",
  );
  await client.close();
  process.exitCode = 1;
}
