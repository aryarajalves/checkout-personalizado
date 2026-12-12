from PIL import Image, ImageDraw
import os

def create_aurapay_icon(size: int, output_path: str):
    img = Image.new("RGBA", (size, size), (15, 23, 42, 255))
    draw = ImageDraw.Draw(img)
    
    # Outer rounded container with brand color
    pad = int(size * 0.08)
    draw.rounded_rectangle(
        [pad, pad, size - pad, size - pad],
        radius=int(size * 0.22),
        fill=(2, 132, 199, 255),
        outline=(56, 189, 248, 255),
        width=max(2, int(size * 0.02))
    )
    
    # Inner contrast background
    inner_pad = int(size * 0.16)
    draw.rounded_rectangle(
        [inner_pad, inner_pad, size - inner_pad, size - inner_pad],
        radius=int(size * 0.18),
        fill=(10, 25, 47, 240)
    )
    
    # Lightning bolt glyph
    cx, cy = size / 2, size / 2
    s = size * 0.45
    pts = [
        (cx + s * 0.05, cy - s * 0.48),
        (cx - s * 0.35, cy + s * 0.05),
        (cx - s * 0.02, cy + s * 0.05),
        (cx - s * 0.12, cy + s * 0.48),
        (cx + s * 0.35, cy - s * 0.05),
        (cx + s * 0.02, cy - s * 0.05)
    ]
    draw.polygon(pts, fill=(56, 189, 248, 255))
    
    # Inner highlight
    s2 = s * 0.65
    pts2 = [
        (cx + s2 * 0.05, cy - s2 * 0.45),
        (cx - s2 * 0.32, cy + s2 * 0.05),
        (cx - s2 * 0.02, cy + s2 * 0.05),
        (cx - s2 * 0.12, cy + s2 * 0.45),
        (cx + s2 * 0.32, cy - s2 * 0.05),
        (cx + s2 * 0.02, cy - s2 * 0.05)
    ]
    draw.polygon(pts2, fill=(255, 255, 255, 255))
    
    img.save(output_path, "PNG")
    print(f"Generated: {output_path} ({size}x{size})")

if __name__ == "__main__":
    os.makedirs("frontend/public", exist_ok=True)
    create_aurapay_icon(192, "frontend/public/icon-192.png")
    create_aurapay_icon(512, "frontend/public/icon-512.png")
