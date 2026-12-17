"""
Word Power Phrasal Verbs Portrait Desktop App
=============================================
Opens a native Windows desktop window styled in mobile portrait proportions
(440x860) using PyWebView (Edge WebView2), sharing the exact same UI and
1,410 MP3 audio files deployed to GitHub Pages.
"""

from __future__ import annotations

import functools
import http.server
import mimetypes
import socketserver
import threading
from pathlib import Path
from typing import Any

import webview

ROOT_DIR = Path(__file__).resolve().parent

# Ensure consistent MP3 / SVG / manifest MIME types on Windows
mimetypes.add_type("audio/mpeg", ".mp3")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("application/manifest+json", ".json")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        pass

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        super().end_headers()


class ThreadingLocalServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def start_local_server() -> tuple[ThreadingLocalServer, int]:
    handler = functools.partial(QuietHandler, directory=str(ROOT_DIR))
    server = ThreadingLocalServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def main() -> None:
    server, port = start_local_server()
    url = f"http://127.0.0.1:{port}/index.html"

    webview.create_window(
        title="Word Power 動詞片語學習",
        url=url,
        width=440,
        height=860,
        min_size=(360, 680),
        resizable=True,
        background_color="#1e3a8a",
    )
    try:
        webview.start(debug=False)
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
