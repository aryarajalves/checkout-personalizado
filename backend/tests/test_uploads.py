import io
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.api.v1.endpoints.users import get_current_user
from app.models.user import User

client = TestClient(app)

def mock_current_user():
    return User(id=1, email="admin@checkout.com", name="Admin", role="superadmin", is_active=True)

def test_upload_unauthenticated_returns_401():
    # Sem autenticação, o upload deve ser bloqueado
    app.dependency_overrides.pop(get_current_user, None)
    png_bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    files = {"file": ("banner.png", io.BytesIO(png_bytes), "image/png")}
    response = client.post("/api/v1/uploads", files=files)
    assert response.status_code == 401

def test_upload_image_success():
    app.dependency_overrides[get_current_user] = mock_current_user
    try:
        # Cria uma imagem PNG de teste (bytes simples de cabeçalho PNG)
        png_bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
        files = {"file": ("banner.png", io.BytesIO(png_bytes), "image/png")}
        response = client.post("/api/v1/uploads", files=files)
        assert response.status_code == 200
        data = response.json()
        assert "url" in data
        assert data["url"].startswith("/api/v1/uploads/")
        assert "filename" in data

        # Testa busca da imagem pelo endpoint GET
        filename = data["filename"]
        get_res = client.get(f"/api/v1/uploads/{filename}")
        assert get_res.status_code == 200
        assert get_res.content == png_bytes
    finally:
        app.dependency_overrides.pop(get_current_user, None)

def test_upload_image_invalid_extension():
    app.dependency_overrides[get_current_user] = mock_current_user
    try:
        txt_bytes = b"arquivo texto nao permitido"
        files = {"file": ("arquivo.exe", io.BytesIO(txt_bytes), "application/octet-stream")}
        response = client.post("/api/v1/uploads", files=files)
        assert response.status_code == 400
        assert "Extensão de arquivo inválida" in response.json()["detail"]
    finally:
        app.dependency_overrides.pop(get_current_user, None)

def test_upload_svg_malicious_script_rejected():
    app.dependency_overrides[get_current_user] = mock_current_user
    try:
        malicious_svg = b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert("XSS")</script><circle r="10"/></svg>'
        files = {"file": ("exploit.svg", io.BytesIO(malicious_svg), "image/svg+xml")}
        response = client.post("/api/v1/uploads", files=files)
        assert response.status_code == 400
        assert "Arquivo SVG rejeitado por segurança" in response.json()["detail"]
    finally:
        app.dependency_overrides.pop(get_current_user, None)

def test_upload_svg_clean_success():
    app.dependency_overrides[get_current_user] = mock_current_user
    try:
        clean_svg = b'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="40" fill="green"/></svg>'
        files = {"file": ("logo_clean.svg", io.BytesIO(clean_svg), "image/svg+xml")}
        response = client.post("/api/v1/uploads", files=files)
        assert response.status_code == 200
        data = response.json()
        assert data["filename"].endswith(".svg")
    finally:
        app.dependency_overrides.pop(get_current_user, None)

def test_upload_audio_success():
    app.dependency_overrides[get_current_user] = mock_current_user
    try:
        mp3_bytes = b"ID3\x03\x00\x00\x00\x00\x00#TSSE\x00\x00\x00\x0f\x00\x00\x03Lavf58.29.100\x00"
        files = {"file": ("audio_especialista.mp3", io.BytesIO(mp3_bytes), "audio/mpeg")}
        response = client.post("/api/v1/uploads", files=files)
        assert response.status_code == 200
        data = response.json()
        assert "url" in data
        assert data["url"].startswith("/api/v1/uploads/")
        assert data["filename"].endswith(".mp3")

        filename = data["filename"]
        get_res = client.get(f"/api/v1/uploads/{filename}")
        assert get_res.status_code == 200
        assert "audio/mpeg" in get_res.headers.get("content-type", "")
        assert get_res.content == mp3_bytes
    finally:
        app.dependency_overrides.pop(get_current_user, None)

def test_upload_video_success():
    app.dependency_overrides[get_current_user] = mock_current_user
    try:
        mp4_bytes = b"\x00\x00\x00 ftypisom\x02\x00\x00\x00isomiso2avc1mp41"
        files = {"file": ("minivsl.mp4", io.BytesIO(mp4_bytes), "video/mp4")}
        response = client.post("/api/v1/uploads", files=files)
        assert response.status_code == 200
        data = response.json()
        assert "url" in data
        assert data["url"].startswith("/api/v1/uploads/")
        assert data["filename"].endswith(".mp4")

        filename = data["filename"]
        get_res = client.get(f"/api/v1/uploads/{filename}")
        assert get_res.status_code == 200
        assert "video/mp4" in get_res.headers.get("content-type", "")
        assert get_res.content == mp4_bytes
    finally:
        app.dependency_overrides.pop(get_current_user, None)

def test_get_nonexistent_image():
    response = client.get("/api/v1/uploads/inexistente_12345.png")
    assert response.status_code == 404

