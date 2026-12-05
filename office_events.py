"""Kullanıcının bağladığı yerel terminal olaylarının kısa süreli görünümü."""
from threading import Lock
from time import monotonic, time


class TerminalActivity:
    ttl = 180
    limit = 128

    def __init__(self):
        self._active = {}
        self._lock = Lock()

    def _prune(self, now):
        for key, (expires, _) in list(self._active.items()):
            if expires <= now:
                del self._active[key]

    def update(self, agent, session, model, status):
        now = monotonic()
        key = (agent, session)
        with self._lock:
            self._prune(now)
            if status == "idle":
                self._active.pop(key, None)
                return True
            previous = self._active.get(key)
            if not previous and len(self._active) >= self.limit:
                return False
            started = previous[1]["startedAt"] if previous else int(time() * 1000)
            entry = {"agent": agent, "session": session, "model": model, "startedAt": started}
            self._active[key] = (now + self.ttl, entry)
            return True

    def snapshot(self):
        with self._lock:
            self._prune(monotonic())
            return [entry for _, entry in self._active.values()]
