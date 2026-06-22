using CityBuilderApi.Models;
using Microsoft.EntityFrameworkCore;

namespace CityBuilderApi.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<City> Cities => Set<City>();
    public DbSet<Building> Buildings => Set<Building>();
    public DbSet<PlacedBuilding> PlacedBuildings => Set<PlacedBuilding>();
    public DbSet<Transaction> Transactions => Set<Transaction>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // TPH — all building types in one table with a discriminator column
        modelBuilder.Entity<Building>()
            .HasDiscriminator<string>("BuildingType")
            .HasValue<ResidentialBuilding>("Residential")
            .HasValue<IndustrialBuilding>("Industrial")
            .HasValue<RoadBuilding>("Road");

        // 1:1 User <-> City
        modelBuilder.Entity<City>()
            .HasOne(c => c.User)
            .WithOne(u => u.City)
            .HasForeignKey<City>(c => c.UserId);

        // 1:n Role -> Users
        modelBuilder.Entity<User>()
            .HasOne(u => u.Role)
            .WithMany(r => r.Users)
            .HasForeignKey(u => u.RoleId);
        
        modelBuilder.Entity<Donation>()
            .HasOne(d => d.Sender)
            .WithMany()
            .HasForeignKey(d => d.SenderId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Donation>()
            .HasOne(d => d.Receiver)
            .WithMany()
            .HasForeignKey(d => d.ReceiverId)
            .OnDelete(DeleteBehavior.Restrict);
        
    }
    public DbSet<Donation> Donations => Set<Donation>();
    public DbSet<Tile> Tiles => Set<Tile>();
}