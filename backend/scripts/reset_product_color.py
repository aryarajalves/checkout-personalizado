import app.main
from app.core.database import SessionLocal
from app.models.product import Product

db = SessionLocal()
products = db.query(Product).all()
for p in products:
    if p.primary_color == "#0f172a" or not p.primary_color:
        old = p.primary_color
        p.primary_color = "#0284c7"
        print(f"Product {p.id} ({p.name}) color updated from {old} to #0284c7")
db.commit()
db.close()
print("Done!")
