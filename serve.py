"""Uyandır yerel web sunucusu: http.server + önbellek kapalı (demo sırasında eski dosya görünmesin)."""
import functools, http.server, os, sys


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript",
                      ".wasm": "application/wasm"}

    def send_header(self, key, value):
        if key.lower() != "last-modified":
            super().send_header(key, value)

    def end_headers(self):
        super().send_header("Cache-Control", "no-store")
        super().end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
root = os.path.dirname(os.path.abspath(__file__))
print(f"Uyandir http://127.0.0.1:{port}/", flush=True)
http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Handler, directory=root)).serve_forever()
