"""
Sistema de Rate Limiting e Proteção Contra Força Bruta (Brute-Force Shield).
Controla janelas de tempo deslizantes por IP e identificadores sensíveis (e-mail, endpoint)
para proteger rotas de login, recuperação de senha e solicitação de códigos OTP.
"""
import time
from typing import Dict, List, Tuple, Optional
from threading import Lock
from fastapi import HTTPException, status

class RateLimitExceeded(HTTPException):
    def __init__(self, detail: str, retry_after: int = 60):
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=detail,
            headers={"Retry-After": str(retry_after)}
        )
        self.retry_after = retry_after

class SlidingWindowRateLimiter:
    """Implementa limitador em memória baseado em janela de tempo deslizante (thread-safe)."""
    def __init__(self):
        self._history: Dict[str, List[float]] = {}
        self._lock = Lock()

    def is_allowed(self, key: str, max_attempts: int, window_seconds: int) -> Tuple[bool, int]:
        """
        Verifica se a chave excedeu o limite na janela de tempo especificada.
        Retorna (permitido, segundos_para_resetar).
        """
        now = time.time()
        cutoff = now - window_seconds

        with self._lock:
            timestamps = self._history.get(key, [])
            # Remove eventos mais velhos que a janela
            valid_timestamps = [ts for ts in timestamps if ts > cutoff]

            if len(valid_timestamps) >= max_attempts:
                oldest_in_window = valid_timestamps[0]
                retry_after = max(1, int(oldest_in_window + window_seconds - now))
                self._history[key] = valid_timestamps
                return False, retry_after

            valid_timestamps.append(now)
            self._history[key] = valid_timestamps
            return True, 0

    def record_attempt(self, key: str):
        """Registra uma tentativa."""
        now = time.time()
        with self._lock:
            if key not in self._history:
                self._history[key] = []
            self._history[key].append(now)

    def reset(self, key: str):
        """Limpa o histórico para a chave informada (ex: após login com sucesso)."""
        with self._lock:
            self._history.pop(key, None)

    def clear_all(self):
        """Limpa todo o histórico (útil em fixtures de testes)."""
        with self._lock:
            self._history.clear()

limiter = SlidingWindowRateLimiter()

def check_login_rate_limit(ip: str, email: str, max_attempts: int = 5, window_seconds: int = 300):
    """
    Protege o endpoint de login contra força bruta.
    Bloqueia por IP e por E-mail após 5 tentativas falhas em 5 minutos.
    """
    clean_ip = (ip or "127.0.0.1").split(",")[0].strip()
    clean_email = (email or "").strip().lower()

    # Verifica limite por IP
    allowed_ip, retry_ip = limiter.is_allowed(f"login:ip:{clean_ip}", max_attempts, window_seconds)
    if not allowed_ip:
        raise RateLimitExceeded(
            detail=f"Muitas tentativas de login a partir deste IP. Tente novamente em {retry_ip} segundos.",
            retry_after=retry_ip
        )

    # Verifica limite por E-mail
    if clean_email:
        allowed_email, retry_email = limiter.is_allowed(f"login:email:{clean_email}", max_attempts, window_seconds)
        if not allowed_email:
            raise RateLimitExceeded(
                detail=f"Muitas tentativas para esta conta de e-mail. Tente novamente em {retry_email} segundos.",
                retry_after=retry_email
            )

def reset_login_rate_limit(ip: str, email: str):
    """Reseta as tentativas de login após autenticação bem-sucedida."""
    clean_ip = (ip or "127.0.0.1").split(",")[0].strip()
    clean_email = (email or "").strip().lower()
    limiter.reset(f"login:ip:{clean_ip}")
    if clean_email:
        limiter.reset(f"login:email:{clean_email}")

def check_otp_rate_limit(ip: str, email: str, max_attempts: int = 5, window_seconds: int = 600):
    """
    Protege a emissão de códigos OTP na Central do Comprador.
    Máximo de 5 pedidos de código em 10 minutos por e-mail ou IP.
    """
    clean_ip = (ip or "127.0.0.1").split(",")[0].strip()
    clean_email = (email or "").strip().lower()

    allowed_email, retry_email = limiter.is_allowed(f"otp:email:{clean_email}", max_attempts, window_seconds)
    if not allowed_email:
        raise RateLimitExceeded(
            detail=f"Muitos pedidos de código de verificação para este e-mail. Aguarde {retry_email} segundos.",
            retry_after=retry_email
        )

    allowed_ip, retry_ip = limiter.is_allowed(f"otp:ip:{clean_ip}", max_attempts * 2, window_seconds)
    if not allowed_ip:
        raise RateLimitExceeded(
            detail=f"Muitos pedidos de código a partir deste endereço IP. Aguarde {retry_ip} segundos.",
            retry_after=retry_ip
        )
