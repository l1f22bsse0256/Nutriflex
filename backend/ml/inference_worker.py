"""
Persistent ML inference worker — loads model + dataset once, serves JSON-line requests.
Started by Node at backend boot (see src/services/mlWorker.js).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from predict_workout import predict, warm_cache  # noqa: E402


def main() -> int:
    warm_cache()
    print(json.dumps({"ready": True}), flush=True)

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
            req_id = req.get("id")
            payload = req.get("payload") or req
            if payload.get("ping"):
                print(json.dumps({"id": req_id, "pong": True}), flush=True)
                continue
            result = predict(payload)
            print(json.dumps({"id": req_id, **result}), flush=True)
        except Exception as exc:
            req_id = None
            try:
                req_id = json.loads(line).get("id")
            except Exception:
                pass
            print(json.dumps({"id": req_id, "error": str(exc)}), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
