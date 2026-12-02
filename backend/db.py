"""
CRAVE CLUB - Database & User Taste Profile Layer
Powered by SQLite3
Stores:
- User Authentication & Profiles
- Complete Order History
- Dynamic User Taste Profiles (Cuisine frequency, locality, spending, taste archetypes)
"""

import os
import sqlite3
import hashlib
import json
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "crave_club.db")

def get_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def hash_password(password):
    return hashlib.sha256(password.encode("utf-8")).hexdigest()

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    # Users Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            phone TEXT,
            location TEXT DEFAULT 'Borivali West',
            favorite_cuisines TEXT DEFAULT '[]',
            dietary_pref TEXT DEFAULT 'all',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Orders Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY,
            user_id INTEGER,
            hotel_name TEXT NOT NULL,
            total_amount REAL NOT NULL,
            item_count INTEGER NOT NULL,
            items_json TEXT NOT NULL,
            delivery_partner TEXT NOT NULL,
            estimated_delivery_minutes INTEGER NOT NULL,
            status TEXT DEFAULT 'Delivered',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )
    """)

    # User Taste Profiles Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS user_taste_profiles (
            user_id INTEGER PRIMARY KEY,
            cuisine_frequencies TEXT DEFAULT '{}',
            total_orders INTEGER DEFAULT 0,
            total_spent REAL DEFAULT 0,
            favorite_locality TEXT DEFAULT 'Borivali',
            taste_archetype TEXT DEFAULT 'Culinary Explorer',
            last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )
    """)

    conn.commit()
    conn.close()
    print("[Database] SQLite tables initialized successfully.")

# ----------------- USER AUTHENTICATION -----------------

def create_user(name, email, password, phone="", location="Borivali West", favorite_cuisines=None, dietary_pref="all"):
    if favorite_cuisines is None:
        favorite_cuisines = []
    
    conn = get_db()
    cursor = conn.cursor()
    
    email_clean = email.strip().lower()
    pw_hash = hash_password(password)
    fav_json = json.dumps(favorite_cuisines)
    
    try:
        cursor.execute("""
            INSERT INTO users (name, email, password_hash, phone, location, favorite_cuisines, dietary_pref)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (name.strip(), email_clean, pw_hash, phone.strip(), location.strip(), fav_json, dietary_pref))
        
        user_id = cursor.lastrowid
        
        # Initialize Taste Profile
        initial_freqs = {c: 2 for c in favorite_cuisines}
        archetype = determine_archetype(initial_freqs)
        
        cursor.execute("""
            INSERT INTO user_taste_profiles (user_id, cuisine_frequencies, total_orders, total_spent, favorite_locality, taste_archetype)
            VALUES (?, ?, 0, 0, ?, ?)
        """, (user_id, json.dumps(initial_freqs), location.strip(), archetype))
        
        conn.commit()
        return get_user_by_id(user_id)
    except sqlite3.IntegrityError:
        return None
    finally:
        conn.close()

def authenticate_user(email, password):
    conn = get_db()
    cursor = conn.cursor()
    
    email_clean = email.strip().lower()
    pw_hash = hash_password(password)
    
    cursor.execute("SELECT * FROM users WHERE email = ? AND password_hash = ?", (email_clean, pw_hash))
    row = cursor.fetchone()
    conn.close()
    
    if row:
        return get_user_by_id(row["id"])
    return None

def get_user_by_id(user_id):
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("SELECT id, name, email, phone, location, favorite_cuisines, dietary_pref, created_at FROM users WHERE id = ?", (user_id,))
    u = cursor.fetchone()
    
    if not u:
        conn.close()
        return None
        
    cursor.execute("SELECT * FROM user_taste_profiles WHERE user_id = ?", (user_id,))
    t = cursor.fetchone()
    conn.close()
    
    taste_profile = {}
    if t:
        taste_profile = {
            "cuisine_frequencies": json.loads(t["cuisine_frequencies"]),
            "total_orders": t["total_orders"],
            "total_spent": t["total_spent"],
            "favorite_locality": t["favorite_locality"],
            "taste_archetype": t["taste_archetype"]
        }
    
    return {
        "id": u["id"],
        "name": u["name"],
        "email": u["email"],
        "phone": u["phone"],
        "location": u["location"],
        "favorite_cuisines": json.loads(u["favorite_cuisines"]),
        "dietary_pref": u["dietary_pref"],
        "created_at": u["created_at"],
        "taste_profile": taste_profile
    }

# ----------------- ORDERS & TASTE TRACKING -----------------

def add_order(user_id, order_id, hotel_name, total_amount, items, delivery_partner, estimated_delivery_minutes, cuisines=None):
    conn = get_db()
    cursor = conn.cursor()
    
    items_json = json.dumps(items)
    cursor.execute("""
        INSERT INTO orders (id, user_id, hotel_name, total_amount, item_count, items_json, delivery_partner, estimated_delivery_minutes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (order_id, user_id, hotel_name, total_amount, len(items), items_json, delivery_partner, estimated_delivery_minutes))
    
    # If user is authenticated, update their Taste Profile
    if user_id:
        cursor.execute("SELECT * FROM user_taste_profiles WHERE user_id = ?", (user_id,))
        t = cursor.fetchone()
        
        freqs = {}
        total_orders = 1
        total_spent = total_amount
        fav_loc = "Mumbai"
        
        if t:
            try:
                freqs = json.loads(t["cuisine_frequencies"])
            except:
                freqs = {}
            total_orders = t["total_orders"] + 1
            total_spent = t["total_spent"] + total_amount
            fav_loc = t["favorite_locality"]
            
        # Update cuisine frequency counts based on ordered items
        if cuisines:
            for c in cuisines:
                c_clean = c.strip().title()
                freqs[c_clean] = freqs.get(c_clean, 0) + 1
                
        for item in items:
            c = item.get("cuisine", "").strip().title()
            if c and c != "Special":
                freqs[c] = freqs.get(c, 0) + 1

        archetype = determine_archetype(freqs)
        
        cursor.execute("""
            INSERT INTO user_taste_profiles (user_id, cuisine_frequencies, total_orders, total_spent, favorite_locality, taste_archetype, last_updated)
            VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(user_id) DO UPDATE SET
                cuisine_frequencies = excluded.cuisine_frequencies,
                total_orders = excluded.total_orders,
                total_spent = excluded.total_spent,
                taste_archetype = excluded.taste_archetype,
                last_updated = CURRENT_TIMESTAMP
        """, (user_id, json.dumps(freqs), total_orders, total_spent, fav_loc, archetype))

    conn.commit()
    conn.close()

def get_user_orders(user_id):
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT id, hotel_name, total_amount, item_count, items_json, delivery_partner, estimated_delivery_minutes, status, created_at
        FROM orders
        WHERE user_id = ?
        ORDER BY created_at DESC
    """, (user_id,))
    
    rows = cursor.fetchall()
    conn.close()
    
    orders = []
    for r in rows:
        orders.append({
            "order_id": r["id"],
            "hotel_name": r["hotel_name"],
            "total_amount": r["total_amount"],
            "item_count": r["item_count"],
            "items": json.loads(r["items_json"]),
            "delivery_partner": r["delivery_partner"],
            "estimated_delivery_minutes": r["estimated_delivery_minutes"],
            "status": r["status"],
            "created_at": r["created_at"]
        })
    return orders

def determine_archetype(frequencies):
    if not frequencies:
        return "Culinary Explorer"
    
    top = sorted(frequencies.items(), key=lambda x: x[1], reverse=True)
    fav_cuisine = top[0][0].lower()
    
    if "biryani" in fav_cuisine:
        return "Royal Biryani Connoisseur"
    elif "italian" in fav_cuisine or "pizza" in fav_cuisine:
        return "Artisanal Italian Gourmet"
    elif "chinese" in fav_cuisine or "asian" in fav_cuisine:
        return "Pan-Asian Wok Enthusiast"
    elif "burger" in fav_cuisine or "fast food" in fav_cuisine:
        return "Craft Burger & Fries Fanatic"
    elif "north indian" in fav_cuisine or "mughlai" in fav_cuisine:
        return "Tandoori & Mughlai Aficionado"
    elif "dessert" in fav_cuisine or "bakery" in fav_cuisine:
        return "Sweet Tooth & Dessert Devotee"
    else:
        return f"{top[0][0]} Specialist"

# Seed a demo user with past order history for instant presentation/viva testing
def seed_demo_user():
    init_db()
    existing = authenticate_user("manish@craveclub.com", "password123")
    if not existing:
        user = create_user(
            name="Manish Kumar",
            email="manish@craveclub.com",
            password="password123",
            phone="+91 98765 43210",
            location="Borivali West",
            favorite_cuisines=["Biryani", "North Indian", "Chinese"],
            dietary_pref="all"
        )
        if user:
            # Seed 2 realistic past orders to demonstrate taste collection
            add_order(
                user_id=user["id"],
                order_id="OD981245",
                hotel_name="AL-Falah Irani Chai Momos And More",
                total_amount=540,
                items=[
                    {"name": "Hyderabadi Chicken Dum Biryani", "price": 320, "qty": 1, "cuisine": "Biryani", "veg": False},
                    {"name": "Chilli Paneer Dry", "price": 220, "qty": 1, "cuisine": "Chinese", "veg": True}
                ],
                delivery_partner="Vikram Singh",
                estimated_delivery_minutes=28,
                cuisines=["Biryani", "Chinese"]
            )
            add_order(
                user_id=user["id"],
                order_id="OD782103",
                hotel_name="Chow By Mexichino",
                total_amount=460,
                items=[
                    {"name": "Veg Hakka Noodles", "price": 180, "qty": 2, "cuisine": "Chinese", "veg": True},
                    {"name": "Fresh Mint Lime Cooler", "price": 100, "qty": 1, "cuisine": "Beverages", "veg": True}
                ],
                delivery_partner="Amit Verma",
                estimated_delivery_minutes=32,
                cuisines=["Chinese"]
            )
            print("[Database] Demo user seeded: manish@craveclub.com / password123")

if __name__ == "__main__":
    init_db()
    seed_demo_user()
