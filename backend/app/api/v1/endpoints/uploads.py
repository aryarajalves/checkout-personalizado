import os
import uuid
import shutil
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from fastapi.responses import FileResponse
from app.core.logger import logger
from app.models.user import User
from app.api.v1.endpoints.users import get_current_user

router = APIRouter()

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "static", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_EXTENSIONS = {
    # Imagens
    ".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg",
    # Áudios
    ".mp3", ".wav", ".ogg", ".m4a", ".aac", ".opus",
    # Vídeos
    ".mp4", ".webm", ".mov",
}
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB

@router.post("")
async def upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    """Faz upload de imagem, áudio ou vídeo com autenticação, validação de extensão, sanitização de SVG e limite de tamanho."""
    try:
        filename = file.filename or "file.bin"
        ext = os.path.splitext(filename)[1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Extensão de arquivo inválida ({ext}). Formatos suportados: Imagens (PNG, JPG, WEBP, GIF, SVG), Áudio (MP3, WAV, OGG, M4A, AAC) e Vídeo (MP4, WEBM, MOV)."
            )

        # Sanitização de segurança para arquivos SVG (Stored XSS)
        if ext == ".svg":
            file.file.seek(0)
            header_sample = file.file.read(131072).decode("utf-8", errors="ignore").lower()
            file.file.seek(0)
            dangerous_tokens = ["<script", "javascript:", "onload=", "onerror=", "<iframe", "<object", "<embed"]
            if any(token in header_sample for token in dangerous_tokens):
                raise HTTPException(
                    status_code=400,
                    detail="Arquivo SVG rejeitado por segurança: contém scripts ou elementos executáveis não permitidos."
                )

        unique_filename = f"{uuid.uuid4().hex[:12]}_{filename.replace(' ', '_')}"
        dest_path = os.path.join(UPLOAD_DIR, unique_filename)

        # Grava arquivo no disco
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        file_size = os.path.getsize(dest_path)
        if file_size > MAX_FILE_SIZE:
            os.remove(dest_path)
            raise HTTPException(
                status_code=400,
                detail="O arquivo excede o tamanho máximo permitido de 50MB."
            )

        logger.info(f"Upload de mídia concluído: {unique_filename} ({file_size} bytes)")
        return {
            "url": f"/api/v1/uploads/{unique_filename}",
            "filename": unique_filename,
            "size": file_size
        }
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Erro inesperado no upload de mídia: {exc}")
        raise HTTPException(status_code=500, detail="Falha ao processar o upload do arquivo.")

@router.get("/{filename}")
async def get_uploaded_image(filename: str):
    """Serve um arquivo (imagem, áudio ou vídeo) enviado pelo upload com proteção contra path traversal."""
    safe_filename = os.path.basename(filename)
    file_path = os.path.join(UPLOAD_DIR, safe_filename)
    resolved_path = os.path.abspath(file_path)
    if not resolved_path.startswith(os.path.abspath(UPLOAD_DIR)) or not os.path.exists(resolved_path):
        raise HTTPException(status_code=404, detail="Arquivo não encontrado.")
    
    # Determina content-type
    ext = os.path.splitext(safe_filename)[1].lower()
    media_types = {
        # Imagens
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".gif": "image/gif",
        ".svg": "image/svg+xml",
        # Áudios
        ".mp3": "audio/mpeg",
        ".wav": "audio/wav",
        ".ogg": "audio/ogg",
        ".m4a": "audio/mp4",
        ".aac": "audio/aac",
        ".opus": "audio/opus",
        # Vídeos
        ".mp4": "video/mp4",
        ".webm": "video/webm",
        ".mov": "video/quicktime",
    }
    media_type = media_types.get(ext, "application/octet-stream")
    return FileResponse(file_path, media_type=media_type)
