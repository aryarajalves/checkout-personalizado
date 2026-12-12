from pydantic import BaseModel, Field, ConfigDict, model_validator
from typing import Optional, Any
from datetime import datetime

class ABTestBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=150, description="Nome do teste A/B")
    variant_a_offer_id: Optional[int] = Field(None, description="ID da Oferta A (Controle)")
    variant_b_offer_id: Optional[int] = Field(None, description="ID da Oferta B (Variante)")
    offer_a_id: Optional[int] = Field(None, description="Alias para variant_a_offer_id")
    offer_b_id: Optional[int] = Field(None, description="Alias para variant_b_offer_id")
    is_active: bool = Field(True, description="Se o teste está ativo")
    split_ratio: int = Field(50, ge=1, le=99, description="Porcentagem de tráfego para a Variante A (1 a 99, padrão 50)")

    @model_validator(mode="before")
    @classmethod
    def populate_variant_ids(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if not data.get("variant_a_offer_id") and data.get("offer_a_id"):
                data["variant_a_offer_id"] = data["offer_a_id"]
            if not data.get("variant_b_offer_id") and data.get("offer_b_id"):
                data["variant_b_offer_id"] = data["offer_b_id"]
            if not data.get("offer_a_id") and data.get("variant_a_offer_id"):
                data["offer_a_id"] = data["variant_a_offer_id"]
            if not data.get("offer_b_id") and data.get("variant_b_offer_id"):
                data["offer_b_id"] = data["variant_b_offer_id"]
        return data

    @model_validator(mode="after")
    def validate_variant_ids(self) -> "ABTestBase":
        if self.variant_a_offer_id is None:
            raise ValueError("ID da Oferta A (variant_a_offer_id / offer_a_id) é obrigatório.")
        if self.variant_b_offer_id is None:
            raise ValueError("ID da Oferta B (variant_b_offer_id / offer_b_id) é obrigatório.")
        if self.offer_a_id is None:
            self.offer_a_id = self.variant_a_offer_id
        if self.offer_b_id is None:
            self.offer_b_id = self.variant_b_offer_id
        return self

class ABTestCreate(ABTestBase):
    pass

class ABTestUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=150)
    is_active: Optional[bool] = None
    split_ratio: Optional[int] = Field(None, ge=1, le=99)

class ABTestTrackEvent(BaseModel):
    test_id: int = Field(..., description="ID do teste A/B")
    variant: str = Field(..., pattern="^(A|B)$", description="Variante atribuída ('A' ou 'B')")
    event_type: str = Field(..., pattern="^(visit|initiate_checkout)$", description="Tipo do evento do funil")

class ABTestPublicInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    variant_a_offer_id: int
    variant_b_offer_id: int
    split_ratio: int

class ABTestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    name: str
    variant_a_offer_id: int
    variant_b_offer_id: int
    variant_a_offer_name: Optional[str] = None
    variant_b_offer_name: Optional[str] = None
    variant_a_price_brl: Optional[float] = None
    variant_b_price_brl: Optional[float] = None
    variant_a_slug: Optional[str] = None
    variant_b_slug: Optional[str] = None
    is_active: bool
    split_ratio: int

    # Aliases para compatibilidade total com o frontend
    offer_a_id: Optional[int] = None
    offer_b_id: Optional[int] = None
    offer_a_name: Optional[str] = None
    offer_b_name: Optional[str] = None
    offer_a_price_brl: Optional[float] = None
    offer_b_price_brl: Optional[float] = None
    visitors_a: int = 0
    visitors_b: int = 0
    revenue_a_brl: float = 0.0
    revenue_b_brl: float = 0.0

    # Métricas
    visits_a: int = 0
    visits_b: int = 0
    initiates_a: int = 0
    initiates_b: int = 0
    conversions_a: int = 0
    conversions_b: int = 0
    revenue_brl_a: float = 0.0
    revenue_brl_b: float = 0.0

    # Indicadores Calculados
    conversion_rate_a: float = 0.0
    conversion_rate_b: float = 0.0
    winning_variant: Optional[str] = None  # 'A', 'B', ou None

    created_at: datetime
    updated_at: datetime
