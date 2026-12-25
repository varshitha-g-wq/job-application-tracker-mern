export async function request(method = "GET", id = "", data) {
  const response = await fetch("/api/applications" + (id ? "/" + id : ""), {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: JSON.stringify(data),
  }).catch(() => {
    throw new Error("Cannot reach the server. Check your connection.");
  });
  if (response.status === 204) return;
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Request failed.");
  return payload;
}
