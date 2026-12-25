import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { MongoClient, ObjectId } from "mongodb";
import { createApp } from "../server/app.js";
let db, client, records, server, url;
before(async () => {
  db = await MongoMemoryServer.create({
    binary: { version: "7.0.24" },
    instance: { args: ["--nounixsocket"] },
  });
  client = await MongoClient.connect(db.getUri());
  records = client.db("test").collection("applications");
  server = createApp(records).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  url = "http://127.0.0.1:" + server.address().port + "/api/applications";
});
after(async () => {
  server?.close();
  await client?.close();
  await db?.stop();
});
const data = {
  company: "  Orbit ",
  role: "Developer",
  stage: "Saved",
  followUp: "2028-02-29",
};
function send(method, body, id = "") {
  return fetch(url + id, {
    method,
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
}
test("create, list, update, verify stored document and delete", async () => {
  const result = await send("POST", { ...data, extra: 1 });
  assert.equal(result.status, 201);
  const item = await result.json();
  assert.equal(item.company, "Orbit");
  assert.equal(item.extra, undefined);
  assert.deepEqual(await (await fetch(url)).json(), [item]);
  const path = "/" + item._id;
  assert.equal(
    (await send("PUT", { ...data, stage: "Offer" }, path)).status,
    200,
  );
  assert.equal(
    (await records.findOne({ _id: new ObjectId(item._id) })).stage,
    "Offer",
  );
  assert.equal((await send("DELETE", undefined, path)).status, 204);
  assert.equal(await records.countDocuments(), 0);
  assert.equal((await send("DELETE", undefined, path)).status, 404);
});
test("invalid input never reaches storage", async () => {
  for (const bad of [
    { role: " " },
    { company: {} },
    { followUp: "2027-02-29" },
    { stage: "Invalid" },
    { notes: "x".repeat(601) },
  ]) {
    assert.equal((await send("POST", { ...data, ...bad })).status, 400);
  }
  assert.equal(await records.countDocuments(), 0);
});
test("bad ID and missing record", async () => {
  assert.equal((await send("DELETE", undefined, "/oops")).status, 400);
  assert.equal((await send("PUT", data, "/" + new ObjectId())).status, 404);
});
test("malformed JSON and oversized requests", async () => {
  assert.equal(
    (
      await fetch(url, {
        method: "POST",
        body: "{",
        headers: { "Content-Type": "application/json" },
      })
    ).status,
    400,
  );
  assert.equal((await send("POST", { notes: "z".repeat(20000) })).status, 413);
});
