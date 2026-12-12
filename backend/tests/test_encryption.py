import pytest
from app.core.encryption import encrypt_value, decrypt_value, is_encrypted

def test_encryption_and_decryption_flow():
    original = "sk_live_super_secret_token_123456789"
    encrypted = encrypt_value(original)
    
    # Deve estar cifrado com prefixo
    assert is_encrypted(encrypted) is True
    assert encrypted != original
    assert encrypted.startswith("enc::")
    
    # Cifragem idempotente (não duplica se já cifrado)
    double_encrypted = encrypt_value(encrypted)
    assert double_encrypted == encrypted
    
    # Decifragem recupera o valor original idêntico
    decrypted = decrypt_value(encrypted)
    assert decrypted == original

def test_encryption_handles_empty_or_none():
    assert encrypt_value(None) is None
    assert encrypt_value("") == ""
    assert decrypt_value(None) is None
    assert decrypt_value("") == ""

def test_decryption_handles_legacy_plaintext():
    # Se o banco contiver uma chave antiga em texto claro, deve ler sem erro
    legacy_key = "sk_test_legacy_plaintext_key"
    assert is_encrypted(legacy_key) is False
    assert decrypt_value(legacy_key) == legacy_key
