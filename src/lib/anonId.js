// client/src/lib/anonId.js
// Generates and persists the anonymous visitor id sent as X-Anon-Id so logged-out
// users can be given a capped number of free lookups. Falls back to an in-memory
// id if localStorage is unavailable (private browsing, blocked storage, etc).

let memoryAnonId = null;

export function getAnonId() {
  try {
    let id = localStorage.getItem('anon_id');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('anon_id', id);
    }
    return id;
  } catch {
    if (!memoryAnonId) memoryAnonId = crypto.randomUUID();
    return memoryAnonId;
  }
}
