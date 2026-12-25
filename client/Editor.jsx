import React, { useEffect, useRef, useState } from "react";
import { X, Trash2 } from "lucide-react";
import { stages } from "../stages";
import { request } from "./api";

export default function Editor({ item, onClose, onChange }) {
  const dialog = useRef();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  async function submit(event) {
    event.preventDefault();
    const remove = event.nativeEvent.submitter?.value === "delete";
    if (remove && !confirm("Delete this application permanently?")) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      const saved = await request(
        remove ? "DELETE" : item._id ? "PUT" : "POST",
        item._id,
        remove ? undefined : data,
      );
      onChange(item._id, saved);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="title"
      onCancel={(e) => (busy ? e.preventDefault() : onClose())}
    >
      <form onSubmit={submit}>
        <div className="row">
          <h2 id="title">{item._id ? "Edit" : "New"} application</h2>
          <button
            disabled={busy}
            type="button"
            aria-label="Close"
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        <label>
          Company
          <input
            required
            maxLength={80}
            name="company"
            defaultValue={item.company}
          />
        </label>
        <label>
          Role
          <input
            required
            maxLength={100}
            name="role"
            defaultValue={item.role}
          />
        </label>
        <label>
          Stage
          <select name="stage" defaultValue={item.stage}>
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Follow-up date
          <input type="date" name="followUp" defaultValue={item.followUp} />
        </label>
        <label>
          Notes
          <textarea maxLength={600} name="notes" defaultValue={item.notes} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="row">
          <button disabled={busy} className="primary">
            {busy ? "Saving…" : "Save application"}
          </button>
          {item._id && (
            <button
              disabled={busy}
              value="delete"
              formNoValidate
              className="danger"
            >
              <Trash2 />
              Delete
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
