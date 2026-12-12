"""
Serviço de Criptografia em Repouso (Encryption at Rest) para credenciais sensíveis.
Protege chaves de API de Gateways, Webhook Secrets e Tokens de emissão fiscal no banco de dados.
Utiliza criptografia simétrica autenticada Fernet (AES-128-CBC + HMAC-SHA256).
"""
import base64
import hashlib
from typing import Optional
from cryptography.fernet import Fernet, InvalidToken

from app.core.config import settings
from app.core.logger import logger

PREFIX = "enc::"

def _get_fernet_key() -> bytes:
    """
    Deriva uma chave segura de 32 bytes em formato URL-safe base64.
    Utiliza DATABASE_ENCRYPTION_KEY do .env ou derivação determinística a partir de SECRET_KEY e PEPPER.
    """
    master_key = getattr(settings, "DATABASE_ENCRYPTION_KEY", None) or ""
    if not master_key or len(master_key.strip()) < 16:
        # Derivação a partir dos segredos da aplicação
        combined = f"{settings.SECRET_KEY}:{settings.SECURITY_PASSWORD_PEPPER}:checkout_encryption_key_v1"
        digest = hashlib.sha256(combined.encode("utf-8")).digest()
    else:
        digest = hashlib.sha256(master_key.strip().encode("utf-8")).digest()
    return base64.urlsafe_b64encode(digest)

_fernet_instance: Optional[Fernet] = None

def _get_fernet() -> Fernet:
    global _fernet_instance
    if _fernet_instance is None:
        key = _get_fernet_key()
        _fernet_instance = Fernet(key)
    return _fernet_instance


def is_encrypted(text: Optional[str]) -> bool:
    """Verifica se um texto está cifrado com o prefixo da aplicação."""
    if not text or not isinstance(text, str):
        return False
    return text.startswith(PREFIX)


def encrypt_value(text: Optional[str]) -> Optional[str]:
    """
    Cifra uma string sensível para armazenamento seguro no banco de dados.
    Se o valor já estiver cifrado, vazio ou nulo, retorna sem duplicar a cifra.
    """
    if not text:
        return text
    text_clean = str(text).strip()
    if not text_clean or is_encrypted(text_clean):
        return text_clean

    try:
        fernet = _get_fernet()
        token = fernet.encrypt(text_clean.encode("utf-8")).decode("utf-8")
        return f"{PREFIX}{token}"
    except Exception as exc:
        logger.error(f"Erro ao criptografar dado sensível: {exc}")
        # Em caso de erro extremo na biblioteca, não bloqueia o fluxo mas registra erro
        return text_clean


def decrypt_value(text: Optional[str]) -> Optional[str]:
    """
    Decifra uma string sensível para uso interno ou visualização autorizada.
    Suporta dados legados em texto claro (retornando-os diretamente).
    """
    if not text:
        return text
    text_clean = str(text).strip()
    if not is_encrypted(text_clean):
        # Dado em texto claro (legado ou pré-existente)
        return text_clean

    token = text_clean[len(PREFIX):]
    try:
        fernet = _get_fernet()
        decrypted_bytes = fernet.decrypt(token.encode("utf-8"))
        return decrypted_bytes.decode("utf-8")
    except InvalidToken:
        logger.error("Falha ao decifrar valor: token inválido ou chave de criptografia incorreta.")
        return text_clean
    except Exception as exc:
        logger.error(f"Erro inesperado ao decifrar valor: {exc}")
        return text_clean
