import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from datetime import datetime, timezone, timedelta

from app.main import app
from app.core.security import create_access_token
from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.system_telemetry import DatabasePoolSettings
from app.services.database_pool_telemetry_service import DatabasePoolTelemetry, pool_telemetry


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


@pytest.fixture(scope="module")
def superadmin_token():
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.role == "superadmin").first()
        if not user:
            user = User(
                id=999,
                name="Superadmin Test",
                email="superadmin_test_pool@example.com",
                role="superadmin",
                is_active=True
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        user_id = user.id
    finally:
        db.close()
    return create_access_token(data={"sub": str(user_id)})


def test_get_database_pool_telemetry_endpoint(client, superadmin_token):
    res = client.get(
        "/api/v1/system/database-pool",
        headers={"Authorization": f"Bearer {superadmin_token}"}
    )
    assert res.status_code == 200
    data = res.json()
    assert "current" in data
    assert "peak_today" in data
    assert "history_24h" in data
    assert "settings" in data
    assert "alert_threshold_percent" in data["settings"]
    assert data["settings"]["alert_threshold_percent"] >= 10


def test_update_database_pool_settings(client, superadmin_token):
    payload = {
        "alert_threshold_percent": 75,
        "webhook_url": "https://webhook.site/test-1234",
        "is_alert_enabled": True,
        "cooldown_minutes": 20,
        "send_recovery_alert": True
    }
    res = client.put(
        "/api/v1/system/database-pool/settings",
        json=payload,
        headers={"Authorization": f"Bearer {superadmin_token}"}
    )
    assert res.status_code == 200
    data = res.json()
    assert data["settings"]["alert_threshold_percent"] == 75
    assert data["settings"]["webhook_url"] == "https://webhook.site/test-1234"
    assert data["settings"]["cooldown_minutes"] == 20
    assert data["settings"]["send_recovery_alert"] is True


def test_test_webhook_validation_and_dispatch(client, superadmin_token):
    # Test invalid url
    res_bad = client.post(
        "/api/v1/system/database-pool/test-webhook",
        json={"webhook_url": "invalid-url"},
        headers={"Authorization": f"Bearer {superadmin_token}"}
    )
    assert res_bad.status_code == 400

    # Test mocked successful webhook dispatch
    with patch.object(pool_telemetry, "test_webhook", return_value={"success": True, "status_code": 200, "message": "OK"}):
        res_ok = client.post(
            "/api/v1/system/database-pool/test-webhook",
            json={"webhook_url": "https://discord.com/api/webhooks/test"},
            headers={"Authorization": f"Bearer {superadmin_token}"}
        )
        assert res_ok.status_code == 200
        assert res_ok.json()["success"] is True


def test_database_pool_telemetry_peak_tracking():
    tracker = DatabasePoolTelemetry()
    assert tracker.peak_today_connections == 0

    # Simula gravacao de pico (capacidade total = pool_size 20 + max_overflow 30 = 50)
    tracker.record_usage(checked_out=14, pool_size=20)
    assert tracker.peak_today_connections == 14
    assert tracker.peak_today_percent == 28.0
    assert tracker.peak_today_at is not None

    # Grava valor menor: pico deve se manter em 14
    tracker.record_usage(checked_out=5, pool_size=20)
    assert tracker.peak_today_connections == 14
    assert tracker.peak_today_percent == 28.0

    # Grava valor maior: pico sobe para 18
    tracker.record_usage(checked_out=18, pool_size=20)
    assert tracker.peak_today_connections == 18
    assert tracker.peak_today_percent == 36.0


def test_database_pool_telemetry_alert_dispatch_mock():
    tracker = DatabasePoolTelemetry()

    with patch.object(tracker, "_send_webhook", return_value=True) as mock_send:
        # Prepara mock de banco para settings
        now = datetime.now(timezone.utc)
        tracker._check_and_dispatch_alerts(checked_out=15, pool_size=20, usage_percent=75.0, now=now)


def test_database_pool_telemetry_cache_and_prefilter():
    from app.models.system_telemetry import DatabasePoolSettings
    tracker = DatabasePoolTelemetry()
    settings = DatabasePoolSettings(
        id=1,
        alert_threshold_percent=60,
        webhook_url="https://webhook.site/test",
        is_alert_enabled=True,
        cooldown_minutes=15,
        send_recovery_alert=True,
        last_alert_status="normal"
    )
    tracker.update_cached_settings(settings)
    assert tracker._cached_settings["alert_threshold_percent"] == 60

    # Com uso normal (10%), record_usage NÃO deve disparar verificação de alerta
    tracker.record_usage(checked_out=5, pool_size=20)
    assert tracker._is_checking_alert is False


def test_hardware_telemetry_metrics_and_endpoint(client, superadmin_token):
    from app.services.system_hardware_service import hardware_telemetry

    ram = hardware_telemetry.get_ram_metrics()
    assert "total_gb" in ram
    assert "used_gb" in ram
    assert "usage_percent" in ram
    assert ram["total_gb"] > 0

    cpu = hardware_telemetry.get_cpu_metrics()
    assert "cores" in cpu
    assert "usage_percent" in cpu
    assert cpu["cores"] >= 1

    res = client.get(
        "/api/v1/system/database-pool",
        headers={"Authorization": f"Bearer {superadmin_token}"}
    )
    assert res.status_code == 200
    data = res.json()
    assert "hardware" in data
    assert "ram" in data["hardware"]
    assert "cpu" in data["hardware"]
    assert "peak_today" in data["hardware"]


def test_update_hardware_alert_settings(client, superadmin_token):
    payload = {
        "ram_alert_threshold_percent": 82,
        "cpu_alert_threshold_percent": 88,
        "is_resource_alert_enabled": True
    }
    res = client.put(
        "/api/v1/system/database-pool/settings",
        json=payload,
        headers={"Authorization": f"Bearer {superadmin_token}"}
    )
    assert res.status_code == 200
    data = res.json()
    assert data["settings"]["ram_alert_threshold_percent"] == 82
    assert data["settings"]["cpu_alert_threshold_percent"] == 88
    assert data["settings"]["is_resource_alert_enabled"] is True
