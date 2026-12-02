"""
Menu Generator for AI-Food-Ordering-System (Backend Module)
Generates realistic menu items for restaurants based on their cuisines.
"""

import random

CUISINE_DISH_TEMPLATES = {
    "Chinese": [
        {"name": "Veg Hakka Noodles", "price": 180, "veg": True, "desc": "Wok-tossed noodles with crunchy seasonal vegetables."},
        {"name": "Chicken Fried Rice", "price": 240, "veg": False, "desc": "Fragrant basmati rice tossed with shredded chicken and eggs."},
        {"name": "Chilli Paneer Dry", "price": 220, "veg": True, "desc": "Crispy cottage cheese cubes tossed in spicy soy-chilli glaze."},
        {"name": "Schezwan Chicken Wings", "price": 280, "veg": False, "desc": "Crispy wings coated in authentic fiery schezwan sauce."},
        {"name": "Veg Manchurian Gravy", "price": 200, "veg": True, "desc": "Mixed veggie dumplings in savory garlic-soy broth."}
    ],
    "Biryani": [
        {"name": "Hyderabadi Chicken Dum Biryani", "price": 320, "veg": False, "desc": "Slow-cooked aromatic basmati rice layered with spiced marinated chicken."},
        {"name": "Dum Veg Paneer Biryani", "price": 260, "veg": True, "desc": "Fragrant saffron rice infused with fresh paneer cubes and whole spices."},
        {"name": "Mutton Seekh Biryani", "price": 390, "veg": False, "desc": "Rich layered biryani served with tender spiced mutton seekh and mirchi ka salan."},
        {"name": "Egg Dum Biryani", "price": 220, "veg": False, "desc": "Flavorful spiced rice with golden boiled eggs and roasted onions."}
    ],
    "North Indian": [
        {"name": "Butter Chicken", "price": 340, "veg": False, "desc": "Char-grilled tandoori chicken cooked in rich velvety tomato-butter gravy."},
        {"name": "Paneer Butter Masala", "price": 280, "veg": True, "desc": "Soft paneer cubes simmered in a mildly sweet and spicy butter gravy."},
        {"name": "Dal Makhani", "price": 240, "veg": True, "desc": "Overnight slow-cooked black lentils finished with fresh cream and butter."},
        {"name": "Butter Garlic Naan (2 pcs)", "price": 90, "veg": True, "desc": "Clay-oven baked leavened bread brushed with garlic and butter."}
    ],
    "Italian": [
        {"name": "Margherita Pizza (10 inch)", "price": 320, "veg": True, "desc": "Classic hand-stretched dough with San Marzano tomato sauce and fresh mozzarella."},
        {"name": "Spicy Peri Peri Chicken Pizza", "price": 420, "veg": False, "desc": "Topped with peri-peri chicken, bell peppers, and melted cheese."},
        {"name": "Penne Alfredo Pasta", "price": 280, "veg": True, "desc": "Penne tossed in creamy garlic parmesan sauce with roasted mushrooms."},
        {"name": "Garlic Bread with Cheese", "price": 160, "veg": True, "desc": "Toasted baguette topped with garlic butter and melted mozzarella."}
    ],
    "Fast Food": [
        {"name": "Crispy Veg Maharaja Burger", "price": 150, "veg": True, "desc": "Crispy spiced vegetable patty topped with lettuce, mayo, and cheddar."},
        {"name": "Grilled Chicken Club Burger", "price": 210, "veg": False, "desc": "Juicy grilled chicken patty with smoked cheese and chipotle mayo."},
        {"name": "Peri Peri French Fries", "price": 120, "veg": True, "desc": "Golden potato fries dusted with zesty peri peri seasoning."},
        {"name": "Crispy Chicken Popcorn", "price": 180, "veg": False, "desc": "Bite-sized tender fried chicken pieces served with dip."}
    ],
    "Desserts": [
        {"name": "Chocolate Lava Cake", "price": 140, "veg": True, "desc": "Warm chocolate sponge cake with a molten chocolate center."},
        {"name": "Gulab Jamun (2 pcs)", "price": 80, "veg": True, "desc": "Traditional fried milk solids soaked in cardamom rose syrup."},
        {"name": "Classic New York Cheesecake", "price": 220, "veg": True, "desc": "Rich, creamy baked cheesecake slice on a buttery graham crust."},
        {"name": "Oreo Thick Milkshake", "price": 160, "veg": True, "desc": "Creamy vanilla ice cream blended with crushed Oreo cookies."}
    ],
    "Beverages": [
        {"name": "Fresh Mint Lime Cooler", "price": 90, "veg": True, "desc": "Refreshing soda with crushed mint, lime, and rock salt."},
        {"name": "Cold Coffee with Ice Cream", "price": 150, "veg": True, "desc": "Chilled espresso blended with thick milk and topped with vanilla scoop."},
        {"name": "Mango Lassi", "price": 110, "veg": True, "desc": "Sweet, thick yogurt smoothie made with Alphonso mango pulp."}
    ]
}

DEFAULT_DISHES = [
    {"name": "Chef's Special Thali", "price": 250, "veg": True, "desc": "Complete meal with 2 curries, dal, rice, roti, salad and dessert."},
    {"name": "Crispy Veg Spring Rolls", "price": 160, "veg": True, "desc": "Golden fried rolls stuffed with seasoned shredded vegetables."},
    {"name": "Chicken Tikka Kebab (6 pcs)", "price": 290, "veg": False, "desc": "Boneless chicken morsels marinated in yogurt and spices, roasted in clay oven."},
    {"name": "Steamed Veg Momos (6 pcs)", "price": 130, "veg": True, "desc": "Delicate steamed dumplings served with fiery tomato garlic chutney."}
]

def generate_menu_for_restaurant(hotel_name, cuisines_str):
    cuisines = [c.strip() for c in str(cuisines_str).split(",") if c.strip()]
    items = []
    rng = random.Random(hash(hotel_name))
    
    for cuisine in cuisines:
        for known_key, dishes in CUISINE_DISH_TEMPLATES.items():
            if known_key.lower() in cuisine.lower():
                sample_count = min(3, len(dishes))
                chosen = rng.sample(dishes, sample_count)
                for d in chosen:
                    if d not in items:
                        price_var = rng.choice([-20, -10, 0, 10, 20])
                        final_price = max(60, d["price"] + price_var)
                        items.append({
                            "id": f"{abs(hash(hotel_name + d['name'])) % 100000}",
                            "name": d["name"],
                            "price": final_price,
                            "veg": d["veg"],
                            "desc": d["desc"],
                            "cuisine": known_key
                        })

    if len(items) < 4:
        for d in DEFAULT_DISHES:
            items.append({
                "id": f"{abs(hash(hotel_name + d['name'])) % 100000}",
                "name": d["name"],
                "price": d["price"],
                "veg": d["veg"],
                "desc": d["desc"],
                "cuisine": "Special"
            })

    bevs = rng.sample(CUISINE_DISH_TEMPLATES["Beverages"], 2)
    for b in bevs:
        items.append({
            "id": f"{abs(hash(hotel_name + b['name'])) % 100000}",
            "name": b["name"],
            "price": b["price"],
            "veg": b["veg"],
            "desc": b["desc"],
            "cuisine": "Beverages"
        })

    return items[:8]
