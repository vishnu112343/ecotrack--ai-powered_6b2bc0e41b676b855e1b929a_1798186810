# 4. Responsive Frontend and Sustainability Dashboard

## Objective
Design and implement a responsive user interface using React.js and Tailwind CSS. Develop interactive dashboard components that display daily carbon emissions, historical trends, AI-generated recommendations, user achievements, and personal sustainability progress.

## Key UI Features Included
- **Layout & Routing:** `App.jsx`, `AppLayout.jsx`, `ProtectedRoute.jsx`, `AuthContext.jsx`, `LandingPage.jsx`, `LoginPage.jsx`, `RegisterPage.jsx`, `ProfilePage.jsx`.
- **Interactive Dashboard (`DashboardPage.jsx`):** Recharts KPIs, daily line chart vs budget, weekly stacked bar chart, category pie chart, 6-month trend area chart, radial budget gauge, and recent activities.
- **History & Heatmap:** `HistoryPage.jsx` & 16-week `EmissionHeatmap.jsx`.
- **AI & Gamification Views:** `RecommendationsPage.jsx` & `AchievementsPage.jsx`.
- **API Integration & UX States:** Axios client (`services/api.js`), `useToast.jsx`, `LoadingSpinner.jsx`, `EmptyState.jsx`.
