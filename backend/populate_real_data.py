#!/usr/bin/env python
"""
Script to populate the database with real product data
"""
import os
import sys
import django

# Add the project directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'supermarket_ai.settings')
django.setup()

from products.models import Rayon, Product, Stock

# Real data for the supermarket
ZONE_DATA = {
    "R01": {"name": "aliments en conserve", "products": ["Abida", "Harissa", "Sicam harissa", "Sticap", "Tomates concentrees"]},
    "R02": {"name": "yaourt", "products": ["Activia yaourt", "Delice yaourt", "Natilait yaourt", "Vitalait yaourt", "blendy", "yab yaouart"]},
    "R03": {"name": "chocolat", "products": ["Aero", "Bounty", "Chocoyo", "Coeur dor", "Dairy milk", "Kinder", "Kit_kat", "Kitkat", "MILKA biscuit", "MM", "Mars", "Milky way", "Snikers", "Twix", "Wafers chocolate", "maltesers", "milka", "milkybar", "smarties"]},
    "R04": {"name": "Plats préparés", "products": ["Batbout", "Fricasse", "brik danouni", "homsia", "malsouka"]},
    "R05": {"name": "Riz", "products": ["Bens Original", "RIZ LONG GRAIN"]},
    "R06": {"name": "pâtes", "products": ["Bio lasagne", "Cannelloni", "Lepi-dor lasagne", "Pate dalice", "Randa Felle 1", "Randa Felle 2", "Randa coude 1", "Randa lasagne", "Randa pappion 1", "Randa plume courte", "Randa spaghettie 2", "Fusilli", "Sanebel", "Spaghetti", "Taliatelle", "Warda", "indomi", "lepi dor", "lepi dor dell 3", "lepi dor fell 1", "lepi dor spaghetti", "panzani", "pate lustucru", "randa", "warda fell 1", "warda fell 2", "warda lasagne", "warda pappion 1"]},
    "R07": {"name": "café/thé", "products": ["Bondin cafe", "Delice cafe", "golden cofe"]},
    "R08": {"name": "biscuit/gâteaux", "products": ["Cake Marbre", "Cake chocolat", "Gaucho", "Gaufy", "Gofd or", "Major", "Moulain dor cake", "OXO", "Prince", "TCM", "Tarti frais delice", "Tresor", "biscuit", "chocoline", "craks", "croustina", "mrbig", "nero", "reese"]},
    "R09": {"name": "zone avicole", "products": ["Chahiya", "Oeuf"]},
    "R10": {"name": "produits d'entretien", "products": ["Clear", "Dixan", "Nadhif", "Souplesse", "Syoss"]},
    "R11": {"name": "eau", "products": ["Cristaline", "Primaqua", "Safia", "dima"]},
    "R12": {"name": "farine", "products": ["Diari Farine", "Randa Farine", "Semoule"]},
    "R13": {"name": "Soins humains", "products": ["Douceur", "Head shoulders", "Malizia", "Ultra doux", "Velour", "Zahi"]},
    "R14": {"name": "huile", "products": ["Elbehi", "Jadida", "cristal", "huile EL Behi", "huile Nejma", "huile de Mais", "huile de Mais EL Behi", "huile de chef", "huile de cristal", "huile de jadida", "soja"]},
    "R15": {"name": "Pâtisserie", "products": ["Fannena", "Vanoise"]},
    "R16": {"name": "Épicerie sèche", "products": ["Flamant", "salt shake"]},
    "R17": {"name": "Confiserie", "products": ["Fruit Gums", "PAPILLON HALVA", "Said", "mentos", "naoura halva"]},
    "R18": {"name": "Produits laitiers", "products": ["Goldina", "Kaiser Ricotta", "Nestle", "Omnia lait", "President", "dunup", "fromy ricotta", "nassiha"]},
    "R19": {"name": "Céréales", "products": ["Grain dor", "Oppa"]},
    "R20": {"name": "confiture", "products": ["Omnia Confiture", "Sicam confiture abricot", "Sicam confiture fraise"]},
    "R21": {"name": "jus", "products": ["Delio"]},
    "R22": {"name": "thon", "products": ["Thon oceano", "thon", "thon el behi", "thon manar"]},
    "R23": {"name": "boisson", "products": ["boisson Apla", "boisson Boga", "boisson CocaCola", "boisson Fanta", "boisson Orange", "boisson apple", "boisson lime", "boisson punch", "boisson rawaa", "boisson schweeps", "boisson tropico", "boisson viva", "jus mangue delice", "jus oh", "jus peche delice", "jus poire delice", "jus tropico"]},
    "R24": {"name": "ménage", "products": ["IVI", "Lilas", "judy"]},
    "R25": {"name": "fraidoux president", "products": ["fraidoux president"]},
    "R26": {"name": "Surgelés", "products": ["french fries"]},
    "R27": {"name": "Chips", "products": ["quavers", "walkers"]}
}

def populate_database():
    """Populate the database with real product data"""
    print("Starting database population...")
    
    # Clear existing data
    print("Clearing existing data...")
    Product.objects.all().delete()
    Rayon.objects.all().delete()
    
    # Create rayons
    print("Creating rayons...")
    rayons = {}
    for code, data in ZONE_DATA.items():
        rayon = Rayon.objects.create(
            code=code,
            name=data["name"],
            description=f"Rayon {data['name']} - {len(data['products'])} produits"
        )
        rayons[code] = rayon
        print(f"  Created rayon {code}: {data['name']} ({len(data['products'])} produits)")
    
    # Create products
    print("Creating products...")
    total_products = 0
    for code, data in ZONE_DATA.items():
        rayon = rayons[code]
        for product_name in data["products"]:
            product = Product.objects.create(
                name=product_name,
                description=f"Produit {product_name}",
                barcode=f"BC{total_products:06d}",
                rayon=rayon,
                is_active=True
            )
            
            # Create stock entry
            Stock.objects.create(
                product=product,
                quantity=50,  # Default stock
                min_quantity=10,  # Default minimum
                max_quantity=100  # Default maximum
            )
            
            total_products += 1
    
    print(f"Database populated successfully!")
    print(f"Summary:")
    print(f"  - Rayons: {len(ZONE_DATA)}")
    print(f"  - Products: {total_products}")
    print(f"  - Stock entries: {total_products}")

if __name__ == "__main__":
    populate_database()
