"""
Serviço de configurações complementares de Produto: Pixel, Aparência e Domínio Customizado.
"""
import os
import re
import socket
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.logger import logger
from app.core.cache import invalidate_product_cache
from app.models.product import Product
from app.schemas.product import (
    ProductPixelConfigUpdate,
    ProductPixelConfigResponse,
    ProductAppearanceUpdate,
    ProductAppearanceResponse,
    ProductDomainResponse,
)


def sanitize_custom_domain(domain: Optional[str]) -> Optional[str]:
    """Limpa e valida o formato de domínio personalizado (remove http://, https://, caminhos, portas e espaços)."""
    if not domain:
        return None
    clean = domain.strip().lower()
    clean = re.sub(r"^https?://", "", clean)
    clean = clean.split("/")[0]
    clean = clean.split(":")[0]
    clean = clean.strip()
    if not clean:
        return None
    if not re.match(r"^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$", clean):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Formato de domínio inválido: '{domain}'. Informe um domínio ou subdomínio válido (ex: pay.meudominio.com.br)."
        )
    return clean


def get_product_pixel_config(db: Session, product_id: int) -> ProductPixelConfigResponse:
    """Retorna as configurações e status dos eventos de Pixel do produto."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Produto ID {product_id} não encontrado.")
    return ProductPixelConfigResponse(
        meta_pixel_id=getattr(product, 'meta_pixel_id', None),
        google_ads_id=getattr(product, 'google_ads_id', None),
        google_ads_conversion_label=getattr(product, 'google_ads_conversion_label', None),
        tiktok_pixel_id=getattr(product, 'tiktok_pixel_id', None),
        pixel_purchase_active=bool(getattr(product, 'pixel_purchase_active', True)),
        pixel_initiate_active=bool(getattr(product, 'pixel_initiate_active', True)),
        pixel_pageview_active=bool(getattr(product, 'pixel_pageview_active', True)),
    )


def update_product_pixel_config(db: Session, product_id: int, data: ProductPixelConfigUpdate) -> ProductPixelConfigResponse:
    """Atualiza as configurações do Pixel e a ativação na compra (Purchase)."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Produto ID {product_id} não encontrado.")
    product.meta_pixel_id = data.meta_pixel_id.strip() if data.meta_pixel_id else None
    product.google_ads_id = data.google_ads_id.strip() if data.google_ads_id else None
    product.google_ads_conversion_label = data.google_ads_conversion_label.strip() if data.google_ads_conversion_label else None
    product.tiktok_pixel_id = data.tiktok_pixel_id.strip() if data.tiktok_pixel_id else None
    product.pixel_purchase_active = data.pixel_purchase_active
    product.pixel_initiate_active = data.pixel_initiate_active
    product.pixel_pageview_active = data.pixel_pageview_active
    db.commit()
    db.refresh(product)
    logger.info(f"Configuração de Pixel atualizada para o produto ID {product_id}.")
    return ProductPixelConfigResponse(
        meta_pixel_id=product.meta_pixel_id,
        google_ads_id=product.google_ads_id,
        google_ads_conversion_label=product.google_ads_conversion_label,
        tiktok_pixel_id=product.tiktok_pixel_id,
        pixel_purchase_active=product.pixel_purchase_active,
        pixel_initiate_active=product.pixel_initiate_active,
        pixel_pageview_active=product.pixel_pageview_active,
    )


def get_product_appearance(db: Session, product_id: int) -> ProductAppearanceResponse:
    """Retorna as configurações visuais e elementos de conversão do checkout do produto."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Produto ID {product_id} não encontrado.")
    return ProductAppearanceResponse(
        primary_color=getattr(product, 'primary_color', '#0284c7') or '#0284c7',
        logo_url=getattr(product, 'logo_url', None),
        image_url=getattr(product, 'image_url', None),
        timer_enabled=bool(getattr(product, 'timer_enabled', False)),
        timer_minutes=int(getattr(product, 'timer_minutes', 15) or 15),
        timer_text=getattr(product, 'timer_text', 'Esta oferta especial expira em:') or 'Esta oferta especial expira em:',
        testimonials=getattr(product, 'testimonials', None),
        header_media_type=getattr(product, 'header_media_type', 'none') or 'none',
        header_video_url=getattr(product, 'header_video_url', None),
        header_audio_url=getattr(product, 'header_audio_url', None),
        header_audio_author_name=getattr(product, 'header_audio_author_name', 'Mensagem do Especialista') or 'Mensagem do Especialista',
        header_audio_author_avatar=getattr(product, 'header_audio_author_avatar', None),
    )


def update_product_appearance(db: Session, product_id: int, data: ProductAppearanceUpdate) -> ProductAppearanceResponse:
    """Atualiza as configurações de cor da marca, logotipo, imagem, timer e depoimentos do checkout."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Produto ID {product_id} não encontrado.")
    if data.primary_color is not None:
        product.primary_color = data.primary_color.strip() if data.primary_color else "#0284c7"
    if data.logo_url is not None:
        product.logo_url = data.logo_url.strip() if data.logo_url else None
    if data.image_url is not None:
        product.image_url = data.image_url.strip() if data.image_url else None
    if data.timer_enabled is not None:
        product.timer_enabled = data.timer_enabled
    if data.timer_minutes is not None:
        product.timer_minutes = data.timer_minutes
    if data.timer_text is not None:
        product.timer_text = data.timer_text.strip() if data.timer_text else "Esta oferta especial expira em:"
    if data.testimonials is not None:
        product.testimonials = data.testimonials.strip() if data.testimonials else None
    if data.header_media_type is not None:
        product.header_media_type = data.header_media_type
    if data.header_video_url is not None:
        product.header_video_url = data.header_video_url.strip() if data.header_video_url else None
    if data.header_audio_url is not None:
        product.header_audio_url = data.header_audio_url.strip() if data.header_audio_url else None
    if data.header_audio_author_name is not None:
        product.header_audio_author_name = data.header_audio_author_name.strip() if data.header_audio_author_name else "Mensagem do Especialista"
    if data.header_audio_author_avatar is not None:
        product.header_audio_author_avatar = data.header_audio_author_avatar.strip() if data.header_audio_author_avatar else None

    db.commit()
    db.refresh(product)
    invalidate_product_cache(slug=product.slug, domain=product.custom_domain)
    logger.info(f"Aparência e conversão do checkout atualizadas para o produto ID {product_id}.")
    return ProductAppearanceResponse(
        primary_color=product.primary_color or "#0284c7",
        logo_url=product.logo_url,
        image_url=product.image_url,
        timer_enabled=bool(product.timer_enabled),
        timer_minutes=product.timer_minutes or 15,
        timer_text=product.timer_text or "Esta oferta especial expira em:",
        testimonials=product.testimonials,
        header_media_type=product.header_media_type or 'none',
        header_video_url=product.header_video_url,
        header_audio_url=product.header_audio_url,
        header_audio_author_name=product.header_audio_author_name or 'Mensagem do Especialista',
        header_audio_author_avatar=product.header_audio_author_avatar,
    )


def verify_product_domain(db: Session, product_id: int) -> ProductDomainResponse:
    """Verifica as instruções de CNAME e o status de resolução DNS do domínio configurado."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Produto ID {product_id} não encontrado."
        )
    cname_target = os.getenv("CNAME_TARGET_HOST", "checkout.seudominiobase.com")
    domain = product.custom_domain
    if not domain:
        return ProductDomainResponse(
            product_id=product.id,
            product_name=product.name,
            custom_domain=None,
            cname_target=cname_target,
            is_pointing=False,
            status="unconfigured",
            message="Nenhum domínio próprio configurado para este produto."
        )

    is_pointing = False
    status_text = "pending"
    msg = f"Aguardando propagação DNS. Aponte o CNAME '{domain}' para '{cname_target}'."
    try:
        ip = socket.gethostbyname(domain)
        if ip:
            is_pointing = True
            status_text = "active"
            msg = f"Domínio '{domain}' resolvendo com sucesso (IP: {ip}). Apontamento ativo!"
    except Exception:
        status_text = "pending"
        msg = "Apontamento CNAME pendente ou propagando. Verifique as entradas DNS na sua hospedagem."

    return ProductDomainResponse(
        product_id=product.id,
        product_name=product.name,
        custom_domain=domain,
        cname_target=cname_target,
        is_pointing=is_pointing,
        status=status_text,
        message=msg
    )


def update_product_domain(db: Session, product_id: int, custom_domain: Optional[str]) -> ProductDomainResponse:
    """Configura ou remove o domínio personalizado do produto com validação de unicidade."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Produto ID {product_id} não encontrado."
        )
    clean_domain = sanitize_custom_domain(custom_domain)
    if clean_domain:
        existing = db.query(Product).filter(Product.custom_domain == clean_domain, Product.id != product_id).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"O domínio '{clean_domain}' já está em uso pelo produto '{existing.name}'."
            )
    product.custom_domain = clean_domain
    db.commit()
    db.refresh(product)
    invalidate_product_cache(slug=product.slug, domain=clean_domain)
    logger.info(f"Domínio personalizado do produto ID {product_id} atualizado para '{clean_domain}'.")
    return verify_product_domain(db, product_id)
