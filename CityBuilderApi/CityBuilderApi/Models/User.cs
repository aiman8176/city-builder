namespace CityBuilderApi.Models;

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;

    // 1:n — many users can have the same role
    public int RoleId { get; set; }
    public Role Role { get; set; } = null!;

    // 1:1 — each user has exactly one city
    public City? City { get; set; }
}