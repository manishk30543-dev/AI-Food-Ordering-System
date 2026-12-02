"""
AI-Food-Ordering-System: Recommendation Engine (Backend Module)
Implements Content-Based Filtering + K-Nearest Neighbors (KNN) with Cosine Similarity.
"""

import os
import pandas as pd
import numpy as np
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import MinMaxScaler

class RestaurantRecommender:
    def __init__(self, data_path=None):
        if data_path is None:
            # Check relative to current file's directory
            base_dir = os.path.dirname(os.path.abspath(__file__))
            candidate1 = os.path.join(base_dir, "data", "swiggy_category_encoded.csv")
            candidate2 = os.path.join(base_dir, "..", "swiggy_category_encoded.csv")
            self.data_path = candidate1 if os.path.exists(candidate1) else candidate2
        else:
            self.data_path = data_path

        self.df = None
        self.food_columns = []
        self.feature_matrix = None
        self.scaler = MinMaxScaler()
        self.knn_model = None
        self._load_and_prepare()

    def _load_and_prepare(self):
        if not os.path.exists(self.data_path):
            raise FileNotFoundError(f"Dataset file '{self.data_path}' not found.")
        
        self.df = pd.read_csv(self.data_path)
        
        # Clean up column values
        self.df["hotel_name"] = self.df["hotel_name"].fillna("Unknown Restaurant").astype(str)
        self.df["location"] = self.df["location"].fillna("Mumbai").astype(str)
        self.df["rating"] = pd.to_numeric(self.df["rating"], errors="coerce").fillna(3.8)
        self.df["time_minutes"] = pd.to_numeric(self.df["time_minutes"], errors="coerce").fillna(40.0)
        self.df["offer_percentage_clean"] = pd.to_numeric(self.df["offer_percentage_clean"], errors="coerce").fillna(0.0)
        self.df["offer_above_raw"] = self.df["offer_above_raw"].fillna("No Offer").astype(str)
        self.df["offer_type"] = self.df["offer_type"].fillna("None").astype(str)
        
        # Identify food category columns (one-hot encoded from food_type)
        self.food_columns = [col for col in self.df.columns if col.startswith("food_")]
        
        # Build composite cuisine text
        def extract_cuisines(row):
            active = [col.replace("food_", "").title() for col in self.food_columns if row[col] == 1]
            return ", ".join(active) if active else "Multi-Cuisine"
        
        self.df["cuisines_list"] = self.df.apply(extract_cuisines, axis=1)
        
        # Normalized numerical features
        scaled_nums = self.scaler.fit_transform(self.df[["rating", "time_minutes", "offer_percentage_clean"]])
        
        # Invert delivery time so lower delivery time = higher score
        scaled_rating = scaled_nums[:, 0]
        scaled_time_inverted = 1.0 - scaled_nums[:, 1]
        scaled_offer = scaled_nums[:, 2]
        
        # Weighted cuisine matrix
        weights_cuisine = 2.0
        weighted_food = self.df[self.food_columns].values * weights_cuisine
        
        self.feature_matrix = np.hstack([
            weighted_food,
            scaled_rating.reshape(-1, 1) * 1.5,
            scaled_time_inverted.reshape(-1, 1) * 1.0,
            scaled_offer.reshape(-1, 1) * 0.8
        ])
        
        # Train KNN model with Cosine Distance
        self.knn_model = NearestNeighbors(n_neighbors=min(30, len(self.df)), metric="cosine", algorithm="brute")
        self.knn_model.fit(self.feature_matrix)
        print(f"[Recommender] Loaded {len(self.df)} restaurants with {len(self.food_columns)} cuisine categories.")

    def get_locations(self):
        locations = sorted(self.df["location"].dropna().unique().tolist())
        return [loc for loc in locations if loc and loc != "nan"]

    def get_cuisines(self):
        counts = {col.replace("food_", "").title(): int(self.df[col].sum()) for col in self.food_columns}
        sorted_cuisines = sorted(counts.items(), key=lambda x: x[1], reverse=True)
        return [{"name": c[0], "count": c[1]} for c in sorted_cuisines if c[1] > 0]

    def recommend(self, cuisines=None, location=None, min_rating=0.0, max_delivery_time=90, has_offers=False, top_k=6):
        filtered_df = self.df.copy()
        
        # Hard constraints
        if min_rating > 0:
            filtered_df = filtered_df[filtered_df["rating"] >= min_rating]
            
        if max_delivery_time < 90:
            filtered_df = filtered_df[filtered_df["time_minutes"] <= max_delivery_time]
            
        if has_offers:
            filtered_df = filtered_df[filtered_df["offer_percentage_clean"] > 0]
            
        if location and location.strip().lower() not in ["all", "any", "mumbai", ""]:
            loc_matches = filtered_df[filtered_df["location"].str.contains(location.strip(), case=False, na=False)]
            if len(loc_matches) >= 2:
                filtered_df = loc_matches

        # Fallback if filters are overly restrictive
        if len(filtered_df) < 2:
            filtered_df = self.df.copy()
            if min_rating > 0:
                filtered_df = filtered_df[filtered_df["rating"] >= (min_rating - 0.5)]

        # Build user vector
        user_vector = np.zeros(len(self.food_columns))
        active_cuisines = []
        if cuisines:
            if isinstance(cuisines, str):
                cuisines = [c.strip() for c in cuisines.split(",") if c.strip()]
            for c in cuisines:
                norm_c = f"food_{c.strip().lower()}"
                if norm_c in self.food_columns:
                    idx = self.food_columns.index(norm_c)
                    user_vector[idx] = 1.0
                    active_cuisines.append(c.strip().title())

        if user_vector.sum() == 0:
            user_vector = np.ones(len(self.food_columns)) * 0.1

        user_scaled_rating = (min_rating / 5.0) * 1.5 if min_rating > 0 else 1.0
        user_scaled_time = (1.0 - min(max_delivery_time, 90) / 90.0) * 1.0
        user_scaled_offer = 0.8 if has_offers else 0.2

        user_feature = np.hstack([
            user_vector * 2.0,
            np.array([user_scaled_rating, user_scaled_time, user_scaled_offer])
        ]).reshape(1, -1)

        candidate_indices = filtered_df.index.values
        candidate_features = self.feature_matrix[candidate_indices]

        user_norm = np.linalg.norm(user_feature)
        cand_norms = np.linalg.norm(candidate_features, axis=1)
        cand_norms[cand_norms == 0] = 1e-9
        
        sim_scores = np.dot(candidate_features, user_feature.T).flatten() / (user_norm * cand_norms)

        min_sim, max_sim = sim_scores.min(), sim_scores.max()
        if max_sim > min_sim:
            normalized_pct = 60 + ((sim_scores - min_sim) / (max_sim - min_sim)) * 39
        else:
            normalized_pct = np.full_like(sim_scores, 85.0)

        filtered_df = filtered_df.copy()
        filtered_df["match_score"] = normalized_pct.round(1)

        top_recommendations = filtered_df.sort_values(by=["match_score", "rating"], ascending=[False, False]).head(top_k)

        results = []
        for _, row in top_recommendations.iterrows():
            explanation = self._generate_explanation(row, active_cuisines, location)
            results.append({
                "hotel_name": row["hotel_name"],
                "rating": float(row["rating"]),
                "time_minutes": int(row["time_minutes"]),
                "location": row["location"],
                "cuisines": row["cuisines_list"],
                "offer_type": row["offer_type"],
                "offer_percentage": float(row["offer_percentage_clean"]),
                "offer_details": row["offer_above_raw"],
                "match_score": float(row["match_score"]),
                "explanation": explanation
            })

        return results

    def _generate_explanation(self, row, target_cuisines, target_location):
        reasons = []
        if target_cuisines:
            matched_cuisines = [c for c in target_cuisines if c.lower() in row["cuisines_list"].lower()]
            if matched_cuisines:
                reasons.append(f"Specializes in {', '.join(matched_cuisines)}")

        if target_location and target_location.lower() in row["location"].lower():
            reasons.append(f"Located right in {row['location']}")

        if row["rating"] >= 4.2:
            reasons.append(f"Highly rated ({row['rating']} \u2605)")
        elif row["rating"] >= 4.0:
            reasons.append(f"Popular choice ({row['rating']} \u2605)")

        if row["time_minutes"] <= 30:
            reasons.append(f"Fast delivery ({int(row['time_minutes'])} mins)")

        if row["offer_percentage_clean"] > 0:
            reasons.append(f"{int(row['offer_percentage_clean'])}% OFF available")

        if not reasons:
            reasons.append("Top matching cuisine and delivery profile")

        return " \u2022 ".join(reasons)
