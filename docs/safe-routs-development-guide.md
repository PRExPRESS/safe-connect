# Safe Route Integration & Algorithm: Developer Guide

**Project:** SafeConnect (Women’s Safety Application)
**Module:** Map Integration & Intelligent Routing
**Target Audience:** PM, Developers, QA

---

## 1. Problem Statement
**Context:**
Standard navigation applications (Google Maps, Waze) utilize algorithms like Dijkstra’s or A* to optimize routes based on **Distance** and **Time**. They prioritize getting a user from Point A to Point B as quickly as possible.

**The Issue:**
For a women's safety application, the "fastest" route is often not the "safest" route. A short path might traverse unlit alleys, construction sites, or areas with high harassment reports. Standard APIs do not natively account for "Safety" as a navigational weight.

**The Goal:**
To override the default behavior of navigation APIs by implementing a **Post-Processing Safety Layer**. The system must fetch standard routes, analyze them against a dataset of "Risk Factors," and re-rank them to prioritize user security over travel time.

---

## 2. Exact Functional Requirements

### 2.1 Map Visualization
* **Requirement:** The app must render a full-screen map using Google Maps Provider.
* **Style:** It must utilize a custom "Dark Mode" JSON style to reduce glare and maintain the app's premium aesthetic.
* **Interaction:** Users must be able to pan, zoom, and tap on map markers.

### 2.2 Route Retrieval
* **Requirement:** When a user inputs a destination, the system must request **multiple route alternatives** (not just the single fastest one) from the Directions API.
* **Constraint:** The system must handle at least 2-3 alternative paths to compare.

### 2.3 The Safety Algorithm (Core Thesis Requirement)
* **Requirement:** The system must assign a **Safety Score (0-100)** to each retrieved route.
* **Inputs:**
    1.  **Route Coordinates:** The geometry of the path provided by Google.
    2.  **Risk Zones:** A dataset (stored in Firebase) containing coordinates of unsafe areas (e.g., "Low Lighting," "Harassment Reported").
* **Output:** A sorted list where the route with the highest Safety Score is selected as the default, regardless of duration.

### 2.4 Visual Feedback
* **Requirement:** Routes must be color-coded based on their score.
    * **Green:** High Safety Score (>80).
    * **Amber:** Moderate Safety Score (50-79).
    * **Red:** Low Safety Score (<50).
* **Requirement:** The UI must display "Why" a route is safe/unsafe (e.g., tags like "Well Lit" or "High Crime").

### 2.5 Feedback Loop (Data Collection)
* **Requirement:** Upon completing a journey, the user must be prompted to rate the route's safety.
* **Data Points:** 1-5 Star Rating + Risk Tags (e.g., "Street lights broken").
* **Action:** This data must update the backend Risk Zones to improve future calculations.

---

## 3. Implementation Guide (Step-by-Step)

This guide outlines the logical flow for developers to build the feature without needing to see the code first.

### Step 1: Map Initialization & Styling
1.  **Configuration:** Enable the Google Maps SDK in the cloud console and restrict the API key to the application's bundle ID.
2.  **Rendering:** Implement the Map View component.
3.  **Styling:** Apply a custom JSON map style object to hide unnecessary Points of Interest (POIs) like restaurants/shops to reduce clutter and focus on navigation.

### Step 2: Route Data Acquisition
1.  **Input Handling:** Capture the user's "Current Location" (Origin) and "Search Input" (Destination).
2.  **API Request:** Send a request to the Google Directions API.
    * *Crucial Step:* Ensure the API parameter for **"alternatives"** is set to **true**. This forces Google to return Route A, Route B, and Route C.
3.  **Data Parsing:** Extract the `encoded polyline` (the string representing the path geometry) for *each* returned route.

### Step 3: The "Safety Scoring" Algorithm (Logic Layer)
*This logic sits between the API response and the UI rendering.*

1.  **Fetch Risk Data:** Retrieve the list of "Risk Zones" from the database. Each zone should have a `coordinate`, a `radius`, and a `severity_level`.
2.  **Intersection Check:** For every route option returned by Google:
    * Iterate through the route's coordinate points.
    * Check if any point falls inside a known "Risk Zone" (Geospatial distance check).
3.  **Score Calculation:**
    * Start every route with a **Base Score of 100**.
    * **Penalty Logic:** If a route intersects a Risk Zone, deduct points based on severity (e.g., -20 for Poor Lighting, -50 for Harassment History).
4.  **Sorting:** Re-order the array of routes. The route with the highest remaining score becomes `index 0` (The Recommended Route).

### Step 4: Visualization & Rendering
1.  **Drawing Lines:** Render `Polyline` components for each route on the map.
2.  **Dynamic Coloring:** Apply logic to the `strokeColor` property:
    * If `Score >= 80` -> Apply Green Hex Code.
    * If `Score < 50` -> Apply Red Hex Code.
3.  **Selection:** By default, highlight the Green route. Allow users to tap Red routes to see why they were down-voted (e.g., "Warning: 15 min faster, but low lighting").

### Step 5: The Feedback Loop
1.  **Trigger:** Detect when the user reaches the destination coordinates (or when they click "End Navigation").
2.  **Input UI:** Launch a Modal asking for a Safety Rating (Stars) and Tags.
3.  **Write Logic:** Send this user feedback to the backend.
    * *Algorithm Update:* If multiple users mark an area as "Unsafe," create a new "Risk Zone" at those coordinates so the **Step 3** algorithm avoids it for future users.

---

## 4. Quality Assurance (QA) Checklist

* [ ] **API Response:** Does the app receive multiple routes, not just one?
* [ ] **Algorithm:** If a fast route passes through a known "Red Zone," does the app recommend the slower, safer route instead?
* [ ] **Visuals:** Are safe routes clearly Green and risky routes clearly Red?
* [ ] **Privacy:** Does the Feedback submission anonymize the user data before updating the global risk map?
* [ ] **Edge Case:** If no risk data exists for an area, does the app default to the standard Google Route (Score 100)?