"""Servidor local para testar o site no PC e no celular (mesmo Wi-Fi).

Uso: python scripts/servidor-local.py [porta]   (padrão: http://localhost:8080)

Igual ao "python -m http.server", mas manda o navegador não guardar cache,
para cada edição aparecer ao recarregar a página. Só para desenvolvimento.
"""
import http.server
import os
import socketserver
import sys

PORTA = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class SemCache(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=RAIZ, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


socketserver.ThreadingTCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(("", PORTA), SemCache) as servidor:
    print(f"Servindo {RAIZ} em http://localhost:{PORTA}")
    servidor.serve_forever()
