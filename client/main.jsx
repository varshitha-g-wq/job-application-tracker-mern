import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  Plus,
  Search,
  ChevronRight,
  CalendarDays,
  ArrowDownWideNarrow,
} from "lucide-react";
import { stages } from "../stages";
import { request } from "./api";
import Editor from "./Editor";
import "./style.css";

function App() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("Loading…");
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("All");
  const [sort, setSort] = useState("Latest updates");
  const [editing, setEditing] = useState(null);
  async function refresh() {
    setStatus("Loading…");
    try {
      setItems(await request());
      setStatus("");
    } catch (e) {
      setStatus(e.message);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  function changed(id, saved) {
    const rest = items.filter((i) => i._id !== id);
    setItems(saved ? [saved, ...rest] : rest);
    setEditing(null);
    if (saved) {
      setStage("All");
      setQuery("");
    }
  }
  const visible = items.filter(
    (i) =>
      (stage === "All" || stage === i.stage) &&
      [i.company, i.role].some((v) =>
        v.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );
  if (sort === "Follow-up date")
    visible.sort((a, b) =>
      (a.followUp || "z").localeCompare(b.followUp || "z"),
    );
  return (
    <>
      <header>
        <div className="row wrap">
          <strong>
            <Layers />
            Shortlist
          </strong>
          <span>Personal workspace</span>
        </div>
      </header>
      <main className="wrap">
        <div className="row heading">
          <h1>Applications</h1>
          <button
            className="primary"
            disabled={!!status}
            onClick={() => setEditing({})}
          >
            <Plus />
            Add application
          </button>
        </div>
        <nav aria-label="Filter by stage">
          {["All", ...stages].map((s) => (
            <button
              key={s}
              aria-pressed={stage === s}
              onClick={() => setStage(s)}
            >
              {s}
              <b>
                {s === "All"
                  ? items.length
                  : items.filter((i) => i.stage === s).length}
              </b>
            </button>
          ))}
        </nav>
        <section>
          <div className="row tools">
            <label>
              <Search />
              <input
                aria-label="Search"
                placeholder="Search company or role"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label>
              <ArrowDownWideNarrow />
              <select
                aria-label="Sort"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option>Latest updates</option>
                <option>Follow-up date</option>
              </select>
            </label>
          </div>
          <div className="grid head">
            <span>Company & role</span>
            <span>Stage</span>
            <span>Follow-up</span>
          </div>
          {status ? (
            <p role="status">
              {status}
              {status !== "Loading…" && (
                <button onClick={refresh}>Retry</button>
              )}
            </p>
          ) : visible.length ? (
            visible.map((i) => (
              <button
                className="grid entry"
                key={i._id}
                onClick={() => setEditing(i)}
              >
                <span className="job">
                  <i className={i.stage}>{i.company[0].toUpperCase()}</i>
                  <span>
                    {i.company}
                    <small>{i.role}</small>
                  </span>
                </span>
                <span className={"pill " + i.stage}>{i.stage}</span>
                <span className="date">
                  <CalendarDays />
                  {i.followUp
                    ? new Date(i.followUp + "T00:00:00").toLocaleDateString(
                        "en-GB",
                        { day: "numeric", month: "short", year: "numeric" },
                      )
                    : "No date"}
                </span>
                <ChevronRight />
              </button>
            ))
          ) : (
            <p>
              {items.length
                ? "No matches. Try another company or stage."
                : "Add your first application to start tracking follow-ups."}
            </p>
          )}
        </section>
      </main>
      {editing && (
        <Editor
          item={editing}
          onClose={() => setEditing(null)}
          onChange={changed}
        />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
