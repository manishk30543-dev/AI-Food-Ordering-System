"""
AI-Food-Ordering-System: Backend REST API Server with User Profiles & Taste-Based ML
Features:
- User Authentication (Login & Signup)
- Complete Order History Storage
- Dynamic User Taste Profile Collection (Cuisine frequencies, spending, taste archetype)
- Personalized Next Recommendations customized to each user's unique taste
- Restaurant Catalog & Search APIs
- Content-Based + KNN Recommender
- Conversational AI Voice Assistant NLP Engine
- Order Placement with Real-Time Taste Updates
"""

import os
import sys
import re
import random

# Ensure backend directory is in sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from recommendation_engine import RestaurantRecommender
from menu_generator import generate_menu_for_restaurant
import db

# Path to frontend directory
FRONTEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend"))

app = Flask(__name__, static_folder=FRONTEND_DIR, static_url_path="")
CORS(app)

print("[Server] Initializing Database & Recommender Engine...")
db.init_db()
db.seed_demo_user()
recommender = RestaurantRecommender()
print("[Server] Server initialized successfully!")

# ----------------- SERVE FRONTEND -----------------
@app.route("/")
def serve_index():
    if os.path.exists(os.path.join(FRONTEND_DIR, "index.html")):
        return send_from_directory(FRONTEND_DIR, "index.html")
    return jsonify({"message": "CRAVE CLUB Backend API Running."})

# ----------------- HEALTH ENDPOINT -----------------
@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "service": "CRAVE CLUB Backend with SQLite & ML",
        "total_restaurants": len(recommender.df)
    })

# ----------------- USER AUTHENTICATION & PROFILE APIS -----------------

@app.route("/api/auth/signup", methods=["POST"])
def auth_signup():
    data = request.get_json() or {}
    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "").strip()
    phone = data.get("phone", "").strip()
    location = data.get("location", "Borivali West").strip()
    favorite_cuisines = data.get("favorite_cuisines", [])
    dietary_pref = data.get("dietary_pref", "all")

    if not name or not email or not password:
        return jsonify({"success": False, "error": "Name, email and password are required."}), 400

    user = db.create_user(
        name=name,
        email=email,
        password=password,
        phone=phone,
        location=location,
        favorite_cuisines=favorite_cuisines,
        dietary_pref=dietary_pref
    )

    if not user:
        return jsonify({"success": False, "error": "An account with this email already exists."}), 409

    return jsonify({
        "success": True,
        "message": "Account created successfully! Taste profile initialized.",
        "user": user
    })

@app.route("/api/auth/login", methods=["POST"])
def auth_login():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "").strip()

    if not email or not password:
        return jsonify({"success": False, "error": "Email and password are required."}), 400

    user = db.authenticate_user(email, password)
    if not user:
        return jsonify({"success": False, "error": "Invalid email or password."}), 401

    return jsonify({
        "success": True,
        "message": f"Welcome back, {user['name']}!",
        "user": user
    })

@app.route("/api/user/<int:user_id>/profile", methods=["GET"])
def get_user_profile(user_id):
    user = db.get_user_by_id(user_id)
    if not user:
        return jsonify({"success": False, "error": "User not found."}), 404
    return jsonify({"success": True, "user": user})

@app.route("/api/user/<int:user_id>/orders", methods=["GET"])
def get_user_order_history(user_id):
    orders = db.get_user_orders(user_id)
    return jsonify({"success": True, "count": len(orders), "orders": orders})

# ----------------- DYNAMIC USER TASTE RECOMMENDATION ENGINE -----------------

@app.route("/api/user/<int:user_id>/personalized-recommendations", methods=["GET"])
def get_personalized_recommendations(user_id):
    """
    Collects individual user's taste data (most frequently ordered cuisines,
    frequent locality, dietary preferences) and feeds it into the KNN Recommender
    to produce bespoke restaurant suggestions tailored to THAT specific user.
    """
    user = db.get_user_by_id(user_id)
    if not user:
        return jsonify({"success": False, "error": "User not found."}), 404

    taste = user.get("taste_profile", {})
    freqs = taste.get("cuisine_frequencies", {})
    fav_loc = taste.get("favorite_locality") or user.get("location") or "Borivali"
    dietary = user.get("dietary_pref", "all")

    # Extract top 3 most preferred cuisines by this user
    if freqs:
        top_cuisines = [k for k, v in sorted(freqs.items(), key=lambda x: x[1], reverse=True)[:3]]
    else:
        top_cuisines = user.get("favorite_cuisines", ["Biryani", "Italian"])

    # Run KNN Recommender tailored to this user's taste vector
    recs = recommender.recommend(
        cuisines=top_cuisines,
        location=fav_loc,
        min_rating=3.8,
        max_delivery_time=50,
        has_offers=False,
        top_k=6
    )

    # Filter by dietary preference if pure veg
    if dietary == "veg":
        recs = [r for r in recs if "veg" in r["cuisines"].lower() or "jain" in r["cuisines"].lower()]

    # Append personalized taste context to each recommendation
    for r in recs:
        r["personalized_reason"] = f"Tailored for {user['name']}: Matches your {taste.get('taste_archetype', 'preference')} in {fav_loc}"

    return jsonify({
        "success": True,
        "user_name": user["name"],
        "taste_archetype": taste.get("taste_archetype", "Culinary Explorer"),
        "top_cuisines": top_cuisines,
        "favorite_locality": fav_loc,
        "recommendations": recs
    })

# ----------------- METADATA ENDPOINTS -----------------
@app.route("/api/locations", methods=["GET"])
def get_locations():
    return jsonify({"locations": recommender.get_locations()})

@app.route("/api/cuisines", methods=["GET"])
def get_cuisines():
    return jsonify({"cuisines": recommender.get_cuisines()})

# ----------------- RESTAURANT CATALOG & SEARCH -----------------
@app.route("/api/restaurants", methods=["GET"])
def get_restaurants():
    query = request.args.get("query", "").strip().lower()
    location = request.args.get("location", "").strip()
    cuisine = request.args.get("cuisine", "").strip().lower()
    sort_by = request.args.get("sort_by", "rating")
    page = int(request.args.get("page", 1))
    per_page = int(request.args.get("per_page", 12))

    df = recommender.df.copy()

    if location and location.lower() not in ["all", "any", "mumbai"]:
        df = df[df["location"].str.contains(location, case=False, na=False)]

    if cuisine and cuisine != "all":
        col = f"food_{cuisine}"
        if col in df.columns:
            df = df[df[col] == 1]
        else:
            df = df[df["cuisines_list"].str.contains(cuisine, case=False, na=False)]

    if query:
        df = df[
            df["hotel_name"].str.contains(query, case=False, na=False) |
            df["cuisines_list"].str.contains(query, case=False, na=False) |
            df["location"].str.contains(query, case=False, na=False)
        ]

    # Sorting
    if sort_by == "delivery_time":
        df = df.sort_values(by="time_minutes", ascending=True)
    elif sort_by == "offers":
        df = df.sort_values(by="offer_percentage_clean", ascending=False)
    else:
        df = df.sort_values(by="rating", ascending=False)

    total_count = len(df)
    start_idx = (page - 1) * per_page
    end_idx = start_idx + per_page
    page_items = df.iloc[start_idx:end_idx]

    restaurants = []
    for _, row in page_items.iterrows():
        restaurants.append({
            "hotel_name": row["hotel_name"],
            "rating": float(row["rating"]),
            "time_minutes": int(row["time_minutes"]),
            "location": row["location"],
            "cuisines": row["cuisines_list"],
            "offer_type": row["offer_type"],
            "offer_percentage": float(row["offer_percentage_clean"]),
            "offer_details": row["offer_above_raw"]
        })

    return jsonify({
        "total": total_count,
        "page": page,
        "per_page": per_page,
        "total_pages": (total_count + per_page - 1) // per_page,
        "restaurants": restaurants
    })

@app.route("/api/restaurants/<hotel_name>/menu", methods=["GET"])
def get_restaurant_menu(hotel_name):
    matches = recommender.df[recommender.df["hotel_name"].str.lower() == hotel_name.lower()]
    if matches.empty:
        matches = recommender.df[recommender.df["hotel_name"].str.contains(hotel_name, case=False, na=False)]
    
    if matches.empty:
        cuisines_str = "North Indian, Fast Food"
        rest_info = {"hotel_name": hotel_name, "rating": 4.0, "time_minutes": 35, "location": "Mumbai"}
    else:
        row = matches.iloc[0]
        cuisines_str = row["cuisines_list"]
        rest_info = {
            "hotel_name": row["hotel_name"],
            "rating": float(row["rating"]),
            "time_minutes": int(row["time_minutes"]),
            "location": row["location"],
            "cuisines": row["cuisines_list"],
            "offer_details": row["offer_above_raw"],
            "offer_percentage": float(row["offer_percentage_clean"])
        }

    menu_items = generate_menu_for_restaurant(hotel_name, cuisines_str)
    return jsonify({
        "restaurant": rest_info,
        "menu": menu_items
    })

# ----------------- GENERAL RECOMMENDATION ENDPOINT -----------------
@app.route("/api/recommend", methods=["POST"])
def get_recommendations():
    data = request.get_json() or {}
    cuisines = data.get("cuisines", [])
    location = data.get("location", "")
    min_rating = float(data.get("min_rating", 0.0))
    max_delivery_time = int(data.get("max_delivery_time", 90))
    has_offers = bool(data.get("has_offers", False))
    top_k = int(data.get("top_k", 6))

    results = recommender.recommend(
        cuisines=cuisines,
        location=location,
        min_rating=min_rating,
        max_delivery_time=max_delivery_time,
        has_offers=has_offers,
        top_k=top_k
    )

    return jsonify({
        "count": len(results),
        "recommendations": results
    })

# ----------------- VOICE AGENT ENDPOINT -----------------
@app.route("/api/voice-assistant", methods=["POST"])
def voice_assistant():
    data = request.get_json() or {}
    query = data.get("query", "").strip().lower()
    
    if not query:
        return jsonify({
            "success": False,
            "voice_response": "Aap kya khana pasand karenge? Mujhe cuisine ya location bataiye.",
            "recommendations": []
        })

    detected_cuisines = []
    popular_cuisines = ["chinese", "biryani", "pizza", "burger", "north indian", "south indian", 
                        "italian", "fast food", "desserts", "beverages", "mughlai", "bakery", 
                        "thali", "rolls", "sandwich", "chaat", "ice cream"]
    for c in popular_cuisines:
        if c in query:
            detected_cuisines.append(c.title())

    detected_location = ""
    locations = recommender.get_locations()
    for loc in locations:
        if loc.lower() in query:
            detected_location = loc
            break
    if not detected_location:
        for loc_keyword in ["borivali", "kandivali", "malad", "andheri", "bandra", "goregaon", "dahisar", "juhu", "powai", "thane"]:
            if loc_keyword in query:
                detected_location = loc_keyword.title()
                break

    min_rating = 0.0
    if any(k in query for k in ["top rated", "best rated", "achhi rating", "4 star", "4.5 star", "4 rating"]):
        min_rating = 4.0
    rating_match = re.search(r"(\d+(\.\d+)?)\s*(rating|star|\+)", query)
    if rating_match:
        try:
            r = float(rating_match.group(1))
            if 1.0 <= r <= 5.0:
                min_rating = r
        except:
            pass

    max_delivery_time = 90
    if any(k in query for k in ["jaldi", "quick", "fast", "urgent", "turant"]):
        max_delivery_time = 35
    time_match = re.search(r"(\d+)\s*(min|minute|mint)", query)
    if time_match:
        try:
            t = int(time_match.group(1))
            if 15 <= t <= 90:
                max_delivery_time = t
        except:
            pass

    has_offers = any(k in query for k in ["offer", "discount", "deal", "chhoot", "sasta", "cheap"])

    recommendations = recommender.recommend(
        cuisines=detected_cuisines,
        location=detected_location,
        min_rating=min_rating,
        max_delivery_time=max_delivery_time,
        has_offers=has_offers,
        top_k=4
    )

    if not recommendations:
        voice_text = "Maaf kijiye, mujhe aapke request ke according koi restaurant nahi mila. Aap thoda different location ya cuisine try kar sakte hain."
    else:
        top_rest = recommendations[0]
        cuisine_mention = f"{', '.join(detected_cuisines)}" if detected_cuisines else "best food"
        loc_mention = f" {detected_location} mein" if detected_location else ""
        
        voice_text = (
            f"Maine aapke liye{loc_mention} {cuisine_mention} ke top {len(recommendations)} restaurants dhoondh liye hain! "
            f"Sabse top recommended restaurant hai '{top_rest['hotel_name']}', jiski rating {top_rest['rating']} star hai aur "
            f"{top_rest['time_minutes']} minutes mein deliver karta hai."
        )

    return jsonify({
        "success": True,
        "query": query,
        "detected_entities": {
            "cuisines": detected_cuisines,
            "location": detected_location,
            "min_rating": min_rating,
            "max_delivery_time": max_delivery_time,
            "has_offers": has_offers
        },
        "voice_response": voice_text,
        "recommendations": recommendations
    })

# ----------------- ORDER PLACEMENT & DYNAMIC TASTE LOGGING -----------------
@app.route("/api/order", methods=["POST"])
def place_order():
    data = request.get_json() or {}
    user_id = data.get("user_id") # Can be null if guest, or int
    items = data.get("items", [])
    hotel_name = data.get("hotel_name", "Restaurant")
    total_amount = float(data.get("total_amount", 0))

    if not items:
        return jsonify({"success": False, "error": "Cart is empty"}), 400

    order_id = f"OD{random.randint(100000, 999999)}"
    delivery_partner = random.choice(["Rahul Sharma", "Amit Verma", "Vikram Singh", "Deepak Patel"])
    estimated_time = random.randint(25, 40)

    # Extract cuisines from ordered items
    cuisines_ordered = list(set([item.get("cuisine") for item in items if item.get("cuisine")]))

    # Persist order to database and update user's taste profile
    db.add_order(
        user_id=user_id,
        order_id=order_id,
        hotel_name=hotel_name,
        total_amount=total_amount,
        items=items,
        delivery_partner=delivery_partner,
        estimated_delivery_minutes=estimated_time,
        cuisines=cuisines_ordered
    )

    return jsonify({
        "success": True,
        "order_id": order_id,
        "hotel_name": hotel_name,
        "item_count": len(items),
        "total_amount": total_amount,
        "delivery_partner": delivery_partner,
        "estimated_delivery_minutes": estimated_time,
        "taste_updated": bool(user_id),
        "message": f"Order {order_id} placed successfully! {delivery_partner} will deliver your food in ~{estimated_time} minutes."
    })

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print("\n" + "="*50)
    print(f" CRAVE CLUB Backend Running on http://127.0.0.1:{port}")
    print("="*50 + "\n")
    app.run(host="0.0.0.0", port=port, debug=True)
