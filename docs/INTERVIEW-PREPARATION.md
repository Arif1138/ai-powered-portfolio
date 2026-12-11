# Technical Interview Preparation Guide

This guide connects concrete engineering decisions in **BEYOND THE CODE** and Arif Erdem Taşgın's verified public repositories to likely internship interview questions.

---

## Part 1 — Arif's Verified Public Repositories

### 1. `GhostHunter` (`yakup-efe-akca/ghost-hunter-game`, 3-Person JavaFX Team Project)
* **Q: How did you separate your work from your teammates', and what architectural bug did you solve?**
  * *Verified Evidence:* In `BaseToken.java` (`HealthToken`, `RangeToken`, `EyeToken`), polymorphism via `applyBenefit(Hunter)` eliminated `switch`-based token dispatch. For collisions inside nested JavaFX `Group` containers (where local shape coordinates default near `0,0`), replacing raw `Shape.intersect` with `localToScene` and `getBoundsInParent()` resolved coordinate-space mismatches. Aiming uses `Math.atan2` against mouse events, and entity shrinking scales by frame delta time (`second`) with safe reverse-index iteration (`size() - 1` down to `0`) to avoid `ConcurrentModificationException`.

### 2. `SnakeGameOnC` (`Arif1138/SnakeGameOnC`, Pure C)
* **Q: Why pair a Circular Queue with an Occupancy Grid instead of a single linked list?**
  * *Verified Evidence:* A FIFO Circular Queue handles head enqueue and tail dequeue in $O(1)$ without dynamic allocations per frame, while a mirrored 2D boolean matrix (`occupied[BOARD_SIZE][BOARD_SIZE]`) reduces self-collision detection from $O(N)$ body scans to $O(1)$ per frame—including carefully ordering tail departure before head occupancy check on the same tick.

### 3. `WeatherConditionsInWW2` (`Arif1138/WeatherConditionsInWW2`, Python / scikit-learn)
* **Q: How did you detect and prevent data leakage, and why did Random Forest jump from $R^2 \approx 0.44$ to $\approx 0.95$?**
  * *Verified Evidence:* Features directly derived from the target (`MeanTemp`, `MIN`, `MAX`) were dropped before modeling so the regressor wouldn't memorize linear identities, and `StandardScaler` used `fit_transform` strictly on the training split and `transform` on test data. `RandomForestRegressor` captured non-linear station/weather interactions that `LinearRegression` missed.

### 4. `Differential_Equations_Homework_1` (`Arif1138/Differential_Equations_Homework_1`, Python)
* **Q: Why compare Euler vs. 4th-Order Runge-Kutta (`RK4.py`) on Lotka-Volterra?**
  * *Verified Evidence:* First-order Euler accumulates local truncation error $O(h^2)$ per step, causing conservative predator-prey orbits to spiral outward; RK4 achieves $O(h^4)$ global accuracy, preserving closed periodic trajectories in phase space.

---

## Part 2 — Portfolio Platform & RAG Engineering

*(Note: Built collaboratively with AI agent assistance; understand every mechanism below before discussing in interviews.)*

### 5. Hybrid RAG (`pgvector` HNSW + PostgreSQL `tsvector` + RRF)
* **Q: Why combine vector search with full-text search instead of pure embeddings?**
  * *Answer:* Semantic embeddings excel at paraphrased intent ("object-oriented game architecture"), whereas exact identifiers (`BaseToken.java`, `RK4.py`, `0.95`) can get diluted in dense vectors. Combining HNSW cosine similarity and `tsvector` keyword ranking via Reciprocal Rank Fusion (`1 / (60 + rank)`) captures both.

### 6. ScrollTrigger Horizontal Gallery (`ease: "none"`) & `useGSAP`
* **Q: Why must `containerAnimation` horizontal tweens use `ease: "none"`?**
  * *Answer:* Vertical scroll progress is linear. Non-linear easing on the parent horizontal tween breaks the 1:1 mapping between scroll position and child horizontal triggers (`containerAnimation`), causing child animations to fire too early or too late. Using `useGSAP` with `gsap.matchMedia()` ensures pinned triggers revert cleanly on unmount and under `prefers-reduced-motion: reduce`.

### 7. SSR Hydration & Next.js Middleware Debugging
* **Q: What caused the React `#418` hydration error and the `307` redirect loop caught during QA?**
  * *Answer:* (1) `middleware.ts` redirected `/en` to `/` while rewriting `/` to `/en`, creating an infinite `307` loop in Next.js 15.5; removing the redirect and keeping canonical metadata fixed it. (2) `usePathname()` returned `/en/assistant` on SSR and `/assistant` on the client after middleware rewrite, causing `FloatingAssistantWidget` to render on SSR and return `null` on hydration; matching both paths synchronized SSR and client trees.
