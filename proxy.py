"""Uyandır - yerel watsonx.ai proxy (D-018). Yalnızca Python standart kütüphanesi.

Görev: API anahtarını tarayıcıdan uzak tutmak, IAM token'a çevirmek (önbellekli), /api/vision ve /api/chat
uç noktalarını sunmak. Yalnızca 127.0.0.1:8787'de dinler; CORS yalnızca http://127.0.0.1 ve http://localhost
kaynaklarına açıktır (başka Origin'den gelen istek 403).

Modlar:
  live : WATSONX_APIKEY + WATSONX_PROJECT_ID var  -> gerçek watsonx.ai çağrısı
  mock : MOCK=1                                   -> sabit örnek yanıt (dışarı istek YOK), arayüzde "MOCK" yazar
  off  : anahtar yok                              -> /api/status "off" döner; arayüz çevrim dışı moda geçer

Ayarlar ortam değişkeninden ya da git'e girmeyen .env.local dosyasından okunur:
  WATSONX_APIKEY, WATSONX_PROJECT_ID, WATSONX_URL (varsayılan https://us-south.ml.cloud.ibm.com),
  WATSONX_CHAT_MODEL, WATSONX_VISION_MODEL (isteğe bağlı; yoksa /api/models listesinden seçilir), MOCK, PORT.
Çalıştır: python proxy.py
"""
import json
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
API_VERSION = "2024-05-31"          # watsonx.ai REST 'version' (YYYY-MM-DD) - VARSAYIM: belgede biçim doğrulandı, bu tarih değil
IAM_URL = "https://iam.cloud.ibm.com/identity/token"   # IBM Cloud IAM - VARSAYIM (bu oturumda belge sayfası açılamadı)
MAX_BODY = 8 * 1024 * 1024
ORIGIN_RE = re.compile(r"^http://(127\.0\.0\.1|localhost)(:\d+)?$")

# Öncelik listeleri. Kimlikler 2026-11-28'de IBM "Supported foundation models" sayfasından (pay-per-token) alındı.
# Granite Vision (granite-vision-3-3-2b, granite-vision-4-1-4b) o sayfada yalnızca "deploy on demand" listesinde,
# API kimliği verilmemiş; bu yüzden ilk sırada ama hesabınızda listede yoksa sıradaki görsel modele geçilir.
CHAT_PREF = ["ibm/granite-4-h-small", "ibm/granite-3-3-8b-instruct", "ibm/granite-3-8b-instruct"]
VISION_PREF = ["ibm/granite-vision-4-1-4b", "ibm/granite-vision-3-3-2b", "ibm/granite-vision-3-2-2b",
               "meta-llama/llama-4-maverick-17b-128e-instruct-fp8", "mistralai/mistral-small-3-1-24b-instruct-2503",
               "meta-llama/llama-3-2-11b-vision-instruct"]


def load_env():
    cfg = {}
    p = os.path.join(HERE, ".env.local")
    if os.path.exists(p):
        with open(p, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                cfg[k.strip()] = v.strip().strip('"').strip("'")
    for k in ("WATSONX_APIKEY", "WATSONX_PROJECT_ID", "WATSONX_URL", "WATSONX_CHAT_MODEL", "WATSONX_VISION_MODEL", "MOCK", "PORT"):
        if os.environ.get(k):
            cfg[k] = os.environ[k]
    cfg.setdefault("WATSONX_URL", "https://us-south.ml.cloud.ibm.com")
    cfg["WATSONX_URL"] = cfg["WATSONX_URL"].rstrip("/")
    return cfg


CFG = load_env()


def mode():
    if CFG.get("MOCK") == "1":
        return "mock"
    return "live" if CFG.get("WATSONX_APIKEY") and CFG.get("WATSONX_PROJECT_ID") else "off"


# ---------- IAM token (önbellekli) ----------
_tok = {"value": None, "exp": 0.0}
_tok_lock = threading.Lock()


def iam_token():
    with _tok_lock:
        if _tok["value"] and time.time() < _tok["exp"] - 300:
            return _tok["value"]
        body = urllib.parse.urlencode({"grant_type": "urn:ibm:params:oauth:grant-type:apikey",
                                       "apikey": CFG["WATSONX_APIKEY"]}).encode()
        req = urllib.request.Request(IAM_URL, data=body, headers={
            "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=20) as r:
            j = json.loads(r.read())
        _tok["value"] = j["access_token"]
        _tok["exp"] = float(j.get("expiration") or time.time() + int(j.get("expires_in", 3600)))
        return _tok["value"]


def wx(method, path, payload=None, query=None):
    q = {"version": API_VERSION, **(query or {})}
    url = f"{CFG['WATSONX_URL']}{path}?{urllib.parse.urlencode(q)}"
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={
        "Authorization": "Bearer " + iam_token(), "Content-Type": "application/json", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())


# ---------- Model seçimi ----------
_models = {"chat": CFG.get("WATSONX_CHAT_MODEL"), "vision": CFG.get("WATSONX_VISION_MODEL"), "available": None}


def pick(available, prefs, pred):
    ids = [m["id"] for m in available]
    for p in prefs:
        if p in ids:
            return p
    for m in available:
        if pred(m):
            return m["id"]
    return None


def list_models():
    if mode() == "mock":
        av = [{"id": "ibm/granite-4-h-small", "functions": ["text_chat"]},
              {"id": "meta-llama/llama-4-maverick-17b-128e-instruct-fp8", "functions": ["text_chat", "image_chat"]}]
    else:
        j = wx("GET", "/ml/v1/foundation_model_specs", query={"limit": 200})
        av = [{"id": r.get("model_id"), "functions": [f.get("id") for f in r.get("functions", [])]}
              for r in j.get("resources", []) if r.get("model_id")]
    _models["available"] = av
    if not _models["chat"]:
        _models["chat"] = pick(av, CHAT_PREF, lambda m: m["id"].startswith("ibm/granite") and "text_chat" in m["functions"])
    if not _models["vision"]:
        _models["vision"] = pick(av, VISION_PREF, lambda m: "image_chat" in m["functions"] or "vision" in m["id"])
    return {"chat": _models["chat"], "vision": _models["vision"],
            "vision_is_granite": bool(_models["vision"] and "granite" in _models["vision"]), "available": av}


def ensure_models():
    if not (_models["chat"] and _models["vision"]):
        list_models()


def chat(model, messages, max_tokens=500, json_mode=False):
    body = {"model_id": model, "project_id": CFG["WATSONX_PROJECT_ID"], "messages": messages,
            "max_tokens": max_tokens, "temperature": 0}
    if json_mode:
        body["response_format"] = {"type": "json_object"}
    j = wx("POST", "/ml/v1/text/chat", body)
    return j["choices"][0]["message"]["content"]


# ---------- Görsel: marka/model tahmini ----------
VISION_PROMPT = ("Bu fotoğraftaki elektronik cihazı incele. Yalnızca şu JSON nesnesini döndür, başka metin yazma: "
                 '{"logo_seen": string|null, "brand": string|null, "model": string|null, "year_guess": string|null, '
                 '"condition_notes": string (Türkçe, en fazla 1 cümle), "confidence": 0 ile 1 arası sayı}. '
                 "logo_seen: fotoğrafta GERÇEKTEN gördüğün marka logosunun ya da yazısının markası; görmüyorsan null. "
                 "Popüler bir modeli varsayma. Kamera yerleşimi ve kasa ayrıntıları modeli ayırt etmeye yetmiyorsa model null olsun. "
                 "Emin değilsen null ve düşük confidence ver.")
MOCK_VISION = {"brand": "Apple", "model": "iPhone 11", "year_guess": "2019",
               "condition_notes": "MOCK yanıt: ekran sağlam görünüyor, kasada hafif çizikler.", "confidence": 0.72}


def parse_json_obj(text):
    m = re.search(r"\{.*\}", text or "", re.S)
    if not m:
        raise ValueError("modelden JSON gelmedi")
    o = json.loads(m.group(0))
    c = o.get("confidence")
    try:
        c = max(0.0, min(1.0, float(c)))
    except (TypeError, ValueError):
        c = None
    s = lambda v: (str(v).strip()[:80] or None) if v not in (None, "", "null") else None
    brand, model, year, logo = s(o.get("brand")), s(o.get("model")), s(o.get("year_guess")), s(o.get("logo_seen"))
    # Görünür logo/yazı yoksa ya da markayla çelişiyorsa model tahmini gösterilmez (uydurma "iPhone 11" koruması).
    if not logo or logo.lower() == "null":
        brand = model = year = None
    elif not brand or logo.lower() not in brand.lower() and brand.lower() not in logo.lower():
        brand, model, year = logo, None, None
    if not model:
        year = None
        c = min(c, 0.3) if c is not None else None
    return {"brand": brand, "model": model, "year_guess": year,
            "condition_notes": (str(o.get("condition_notes") or "")[:240]), "confidence": c}


def do_vision(req):
    img = req.get("image", "")
    if not re.match(r"^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$", img):
        return 400, {"error": "image data URI (jpeg/png/webp, base64) bekleniyor"}
    if mode() == "mock":
        return 200, {**MOCK_VISION, "model_id": "MOCK", "mock": True}
    ensure_models()
    if not _models["vision"]:
        return 503, {"error": "hesapta görsel model bulunamadı"}
    msgs = [{"role": "user", "content": [{"type": "text", "text": VISION_PROMPT},
                                         {"type": "image_url", "image_url": {"url": img}}]}]
    out = parse_json_obj(chat(_models["vision"], msgs, max_tokens=300))
    return 200, {**out, "model_id": _models["vision"], "mock": False}


# ---------- RAG sohbet ----------
SYSTEM_RAG = ("Sen Uyandır'ın yanıt asistanısın. YALNIZCA aşağıdaki BAĞLAM kayıtlarındaki bilgiyle cevap ver. "
              "Bağlamda olmayan bilgi, sayı veya kaynak ekleme. Kullandığın her bilginin sonunda kaynak kimliğini köşeli "
              "parantezle yaz (ör. [S-044] ya da kaynak yoksa [kayıt kimliği]). Bağlam soruyu cevaplamıyorsa yalnızca "
              "\"Bunu bilmiyorum.\" yaz. Türkçe, en fazla 4 kısa cümle yaz.")


def build_context(ctx):
    lines = []
    for c in ctx[:6]:
        cid = re.sub(r"[^\w\-:.]", "", str(c.get("id", "")))[:40]
        src = ", ".join(re.sub(r"[^\w\-]", "", str(s))[:12] for s in (c.get("sources") or [])[:8])
        lines.append(f"[{cid}] (kaynaklar: {src or 'yok'})\n{str(c.get('text', ''))[:1500]}")
    return "\n\n".join(lines)


def do_chat(req):
    q = str(req.get("question", "")).strip()[:300]
    ctx = req.get("context") or []
    if not q or not isinstance(ctx, list) or not ctx:
        return 400, {"error": "question ve en az bir context kaydı gerekli"}
    if mode() == "mock":
        first = ctx[0]
        tag = (first.get("sources") or [first.get("id")])[0]
        return 200, {"answer": f"(MOCK yanıt) {str(first.get('text', ''))[:300]} [{tag}]", "model_id": "MOCK", "mock": True}
    ensure_models()
    msgs = [{"role": "system", "content": SYSTEM_RAG},
            {"role": "user", "content": f"BAĞLAM:\n{build_context(ctx)}\n\nSORU: {q}"}]
    return 200, {"answer": chat(_models["chat"], msgs, max_tokens=400).strip(), "model_id": _models["chat"], "mock": False}


# ---------- HTTP ----------
class H(BaseHTTPRequestHandler):
    server_version = "UyandirProxy/1"

    def log_message(self, fmt, *a):          # gövde/anahtar asla loglanmaz; yalnızca yol ve durum
        sys.stderr.write("proxy %s %s\n" % (self.command, self.path))

    def origin_ok(self):
        host = (self.headers.get("Host") or "").split(":")[0]
        if host not in ("127.0.0.1", "localhost"):          # DNS rebinding'e karşı
            return False
        o = self.headers.get("Origin")
        return o is None or bool(ORIGIN_RE.match(o))

    def send_json(self, code, obj):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        o = self.headers.get("Origin")
        if o and ORIGIN_RE.match(o):
            self.send_header("Access-Control-Allow-Origin", o)
            self.send_header("Vary", "Origin")
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_OPTIONS(self):
        if not self.origin_ok():
            return self.send_json(403, {"error": "origin"})
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", self.headers.get("Origin", "http://127.0.0.1"))
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Max-Age", "600")
        self.send_header("Vary", "Origin")
        self.end_headers()

    def do_GET(self):
        if not self.origin_ok():
            return self.send_json(403, {"error": "origin"})
        path = self.path.split("?")[0]
        if path == "/api/status":
            return self.send_json(200, {"mode": mode(), "chat_model": _models["chat"], "vision_model": _models["vision"]})
        if path == "/api/models":
            if mode() == "off":
                return self.send_json(503, {"error": "anahtar yok (kapalı mod)"})
            return self.guard(list_models)
        self.send_json(404, {"error": "yok"})

    def do_POST(self):
        if not self.origin_ok():
            return self.send_json(403, {"error": "origin"})
        path = self.path.split("?")[0]
        fn = {"/api/vision": do_vision, "/api/chat": do_chat}.get(path)
        if not fn:
            return self.send_json(404, {"error": "yok"})
        if mode() == "off":
            return self.send_json(503, {"error": "anahtar yok (kapalı mod)"})
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            return self.send_json(400, {"error": "geçersiz Content-Length"})
        if n <= 0:
            return self.send_json(400, {"error": "gövde boş"})
        if n > MAX_BODY:
            return self.send_json(413, {"error": "gövde çok büyük"})
        try:
            req = json.loads(self.rfile.read(n))
        except ValueError:
            return self.send_json(400, {"error": "JSON değil"})
        if not isinstance(req, dict):
            return self.send_json(400, {"error": "JSON nesnesi bekleniyor"})
        self.guard(lambda: fn(req), tuple_result=True)

    def guard(self, f, tuple_result=False):
        try:
            r = f()
            code, obj = r if tuple_result else (200, r)
            self.send_json(code, obj)
        except urllib.error.HTTPError as e:
            self.send_json(502, {"error": f"watsonx HTTP {e.code}"})
        except (urllib.error.URLError, TimeoutError, OSError):
            self.send_json(504, {"error": "watsonx'e ulaşılamadı (internet?)"})
        except Exception as e:                  # noqa: BLE001 - istemciye kısa hata
            self.send_json(502, {"error": type(e).__name__ + ": " + str(e)[:120]})


def main():
    port = int(CFG.get("PORT", 8787))
    srv = ThreadingHTTPServer(("127.0.0.1", port), H)
    m = mode()
    msg = {"live": "watsonx bağlı mod", "mock": "MOCK modu (sabit örnek yanıt, dışarı istek yok)",
           "off": "KAPALI mod: WATSONX_APIKEY / WATSONX_PROJECT_ID yok; uygulama çevrim dışı çalışır"}[m]
    print(f"Uyandir proxy http://127.0.0.1:{port} - {msg}", flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
