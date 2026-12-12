"""
Sistema de Cache em Memória Local de Alta Velocidade (In-Memory TTLCache).
Reduz drasticamente a carga de consultas ao PostgreSQL para páginas de checkout e produtos públicos,
respondendo a requisições em frações de microssegundos (0.001ms) sem dependência externa.
"""
import time
from typing import Any, Optional, Dict, Tuple
from threading import Lock

class InMemoryTTLCache:
    def __init__(self, default_ttl: int = 20):
        self._cache: Dict[str, Tuple[float, Any]] = {}
        self._lock = Lock()
        self.default_ttl = default_ttl

    def get(self, key: str) -> Optional[Any]:
        """Recupera um valor do cache se ainda não tiver expirado."""
        now = time.time()
        with self._lock:
            entry = self._cache.get(key)
            if not entry:
                return None
            expires_at, value = entry
            if now > expires_at:
                self._cache.pop(key, None)
                return None
            return value

    def set(self, key: str, value: Any, ttl_seconds: Optional[int] = None):
        """Armazena um valor com tempo de vida (TTL em segundos)."""
        ttl = ttl_seconds if ttl_seconds is not None else self.default_ttl
        expires_at = time.time() + ttl
        with self._lock:
            self._cache[key] = (expires_at, value)

    def delete(self, key: str):
        """Remove explicitamente uma chave do cache."""
        with self._lock:
            self._cache.pop(key, None)

    def invalidate_prefix(self, prefix: str):
        """Invalida todas as chaves que iniciam com o prefixo informado."""
        with self._lock:
            keys_to_delete = [k for k in self._cache.keys() if k.startswith(prefix)]
            for k in keys_to_delete:
                self._cache.pop(k, None)

    def clear(self):
        """Limpa todo o cache em memória."""
        with self._lock:
            self._cache.clear()

# Instância singleton global do cache
product_cache = InMemoryTTLCache(default_ttl=20)

def invalidate_product_cache(slug: Optional[str] = None, domain: Optional[str] = None):
    """
    Invalida o cache de um produto quando houver atualização no painel
    ou no Checkout Builder (edição de preço, oferta, bump, cores, etc).
    """
    if slug:
        clean_slug = str(slug).strip().lower()
        product_cache.delete(f"public_slug:{clean_slug}")
    if domain:
        clean_domain = str(domain).strip().lower()
        product_cache.delete(f"public_domain:{clean_domain}")
    if not slug and not domain:
        product_cache.invalidate_prefix("public_")
