using CityBuilderApi.Models;
using Microsoft.EntityFrameworkCore;

namespace CityBuilderApi.Data;

public static class Seeder
{
    public static void Seed(AppDbContext db)
    {
        if (db.Roles.Any()) return; // already seeded

        // Roles
        var userRole = new Role { Name = "user" };
        var adminRole = new Role { Name = "admin" };
        db.Roles.AddRange(userRole, adminRole);
        db.SaveChanges();

        // Users
        var admin = new User
        {
            Username = "admin",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin123"),
            RoleId = adminRole.Id
        };
        db.Users.AddRange(admin);
        db.SaveChanges();

        // Blueprint buildings (the "shop" catalogue)
        var house = new ResidentialBuilding { Name = "House", Cost = 100, IncomePerSecond = 1.5m, Description = "A small house.", Capacity = 4 };
        var apartment = new ResidentialBuilding { Name = "Apartment Block", Cost = 500, IncomePerSecond = 8m, Description = "Fits many residents.", Capacity = 20 };
        var factory = new IndustrialBuilding { Name = "Factory", Cost = 300, IncomePerSecond = 5m, Description = "Produces steel.", ResourceType = "Steel" };
        var farm = new IndustrialBuilding { Name = "Farm", Cost = 150, IncomePerSecond = 2.5m, Description = "Produces food.", ResourceType = "Food" };
        var road = new RoadBuilding { Name = "Road", Cost = 20, IncomePerSecond = 0.1m, Description = "Connects buildings.", IsHighway = false };
        var highway = new RoadBuilding { Name = "Highway", Cost = 200, IncomePerSecond = 0.5m, Description = "Fast road.", IsHighway = true };
        db.Buildings.AddRange(house, apartment, factory, farm, road, highway);
        db.SaveChanges();

        
        db.SaveChanges();
    }
}