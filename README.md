# City Builder

A multiplayer 2D city-building game in the browser. Every player gets their own 50×50 island, buys and places buildings that generate passive income, digs rivers, and competes on a shared leaderboard.

Built as the final project for the WMC course at **HTL Spengergasse**, Vienna (class 3EHIF, school year 2025/26).

## Features

- **Accounts:** register and log in with session-based authentication. Passwords are hashed with BCrypt.
- **Your own city:** every new player automatically gets a city and a starting balance.
- **Build and sell:** place houses, apartment blocks, farms, factories and roads on a tile grid. Selling refunds 50% of the price.
- **Passive income:** every building earns money per second. The balance is saved to the server every 30 seconds.
- **Terraforming:** turn grass into rivers and back. Coastlines and beaches are drawn automatically around the water.
- **Smart roads:** road tiles connect to their neighbours automatically (straights, corners, T-junctions, crossings).
- **Stats:** population, income per second and building counts.
- **Leaderboard:** the top 20 players ranked by balance. You can view other players' cities read-only.
- **Donations:** send money to other players (minimum €50, at most 50% of your balance, and you must keep at least €500).
- **Admin panel:** list all users, set any player's balance, view cities and delete users along with all their data.

## Tech stack

| Part | Technology |
|---|---|
| Frontend | Angular 21 (standalone components), TypeScript, SCSS, HTML5 Canvas |
| Backend | ASP.NET Core 8 Web API (C#) |
| Database | SQLite via Entity Framework Core 8 |
| Auth | Server-side sessions (cookie), BCrypt password hashing |

## Project structure

```
CityBuilderApi/          ASP.NET Core backend
  CityBuilderApi/
    Controllers/         Auth, City, Building, Leaderboard, Donation, Admin
    Models/              EF Core entities (TPH inheritance for building types)
    Data/                AppDbContext + Seeder (roles, admin account, building catalogue)
city-builder-frontend/   Angular frontend
  src/app/
    pages/               login, register, game, leaderboard, city-view, admin
    services/            HTTP services for the API
    guards/              route guard for logged-in users
  public/assets/         tile and building sprites
```

### Data model

- **User** (1:1) **City**, and **Role** (1:n) **User**
- **City** (1:n) **PlacedBuilding**, **Transaction** and **Tile**
- **Building** is abstract, with `ResidentialBuilding`, `IndustrialBuilding` and `RoadBuilding` stored in one table (table-per-hierarchy)
- **Donation** links a sender and a receiver user

## Getting started

### Requirements

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js](https://nodejs.org/) (LTS) and npm

### 1. Start the backend

```bash
cd CityBuilderApi/CityBuilderApi
dotnet run
```

The API runs on `http://localhost:5029`. On the first start, the SQLite database `citybuilder.db` is created and seeded automatically. In development, Swagger UI is available at `http://localhost:5029/swagger`.

### 2. Start the frontend

```bash
cd city-builder-frontend
npm install
npm start
```

Open `http://localhost:4200`.

### Admin demo login

| Username | Password |
|---|---|
| `admin` | `admin123` |

This account is meant for local testing only.

## Controls

| Action | Input |
|---|---|
| Place / sell / terraform | Left click (depending on the selected tool) |
| Move the map | Right or middle mouse button + drag |
| Zoom | Mouse wheel |

## API overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account and a city |
| POST | `/api/auth/login` | Log in (starts a session) |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/me` | Current user |
| GET | `/api/city` | Your city with buildings and terrain |
| PUT | `/api/city/balance` | Save balance |
| POST | `/api/city/place` | Place a building |
| DELETE | `/api/city/place/{id}` | Sell a building |
| POST | `/api/city/terraform` | Change a tile's terrain |
| GET | `/api/city/stats` | City statistics |
| GET | `/api/building` | Building catalogue |
| GET | `/api/leaderboard` | Ranking |
| GET | `/api/leaderboard/city/{userId}` | Another player's city (read-only) |
| POST | `/api/donation` | Donate to another player |
| GET | `/api/donation/received` | Donations received in the last minute |
| GET | `/api/admin/users` | All users (admin only) |
| PUT | `/api/admin/users/{id}/balance` | Set a balance (admin only) |
| DELETE | `/api/admin/users/{id}` | Delete a user and their data (admin only) |
