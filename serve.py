#!/usr/bin/env python3
"""Local preview server for this page.

Python's built-in http.server ignores Range requests, so videos cannot be
dragged to a new position. This one answers them (GitHub Pages does too).

It also reloads the open page when the checkout moves to a new commit (for
example after the auto-pull job fast-forwards it): /__version returns the
current commit, and a small script added to index.html (here only, not in
the file) polls it every few seconds.

    python3 serve.py [port]
"""
import os
import re
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
RELOAD = b"""<script>/* added by serve.py: reload when the checkout moves to a new commit */
(function(){var v=null;setInterval(function(){fetch('/__version',{cache:'no-store'}).then(function(r){return r.text()})
.then(function(t){if(v!==null&&t!==v)location.reload();v=t}).catch(function(){})},4000)})();</script>
"""


def head_commit():
    git = os.path.join(ROOT, ".git")
    try:
        ref = open(os.path.join(git, "HEAD")).read().strip()
        if ref.startswith("ref: "):
            name = ref[5:]
            path = os.path.join(git, name)
            if os.path.exists(path):
                return open(path).read().strip()
            for line in open(os.path.join(git, "packed-refs")):
                if line.rstrip().endswith(" " + name):
                    return line.split()[0]
        return ref
    except OSError:
        return ""


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_GET(self):
        page = self.path.split("?")[0]
        if page == "/__version":
            return self._send(head_commit().encode(), "text/plain")
        if page in ("/", "/index.html"):
            html = open(os.path.join(ROOT, "index.html"), "rb").read()
            return self._send(html.replace(b"</body>", RELOAD + b"</body>", 1), "text/html; charset=utf-8")
        return super().do_GET()

    def _send(self, body, kind):
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_head(self):
        rng = self.headers.get("Range")
        path = self.translate_path(self.path)
        m = re.match(r"bytes=(\d*)-(\d*)$", rng or "")
        if not m or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        start = int(m.group(1)) if m.group(1) else max(0, size - int(m.group(2) or 0))
        end = int(m.group(2)) if m.group(1) and m.group(2) else size - 1
        end = min(end, size - 1)
        if start > end:
            self.send_error(416, "Requested Range Not Satisfiable")
            return None
        f = open(path, "rb")
        f.seek(start)
        self._left = end - start + 1
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(self._left))
        self.end_headers()
        return f

    def copyfile(self, source, outputfile):
        left = getattr(self, "_left", None)
        if left is None:
            return super().copyfile(source, outputfile)
        while left > 0:
            chunk = source.read(min(64 * 1024, left))
            if not chunk:
                break
            outputfile.write(chunk)
            left -= len(chunk)
        self._left = None

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 4317
    with ThreadingHTTPServer(("127.0.0.1", port), Handler) as httpd:
        print(f"Serving {ROOT} at http://localhost:{port}", flush=True)
        try:
            httpd.serve_forever()
        except (KeyboardInterrupt, BrokenPipeError):
            pass
