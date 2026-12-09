#!/usr/bin/env python3
"""
Máy chủ Offline/LAN cho Web App: Giải Mã Bộ Não Máy Tính (Bộ môn KHMT - NTTU)
Chạy: python server.py 8088 --open
"""
import argparse
import functools
import http.server
import os
import socket
import socketserver
import webbrowser


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def get_lan_ip():
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.connect(("8.8.8.8", 80))
        ip = sock.getsockname()[0]
        sock.close()
        return ip
    except Exception:
        return "127.0.0.1"


def main():
    parser = argparse.ArgumentParser(description="STEM Lab KHMT Server")
    parser.add_argument("port", nargs="?", type=int, default=8088, help="Cổng lắng nghe (mặc định 8088)")
    parser.add_argument("--open", action="store_true", help="Tự mở trình duyệt")
    args = parser.parse_args()

    root_dir = os.path.dirname(os.path.abspath(__file__))
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root_dir)

    with ThreadingHTTPServer(("0.0.0.0", args.port), handler) as httpd:
        local_url = f"http://127.0.0.1:{args.port}/"
        lan_url = f"http://{get_lan_ip()}:{args.port}/"
        print("=" * 60)
        print("  GIAI MA BO NAO MAY TINH - BO MON KHMT (NTTU)")
        print(f"  Thu muc : {root_dir}")
        print(f"  Local   : {local_url}")
        print(f"  Mang LAN: {lan_url}")
        print("  Nhan Ctrl+C de dung may chu.")
        print("=" * 60)
        if args.open:
            webbrowser.open(local_url)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nDa dung may chu.")


if __name__ == "__main__":
    main()
