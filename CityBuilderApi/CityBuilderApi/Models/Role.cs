namespace CityBuilderApi.Models;

public class Role
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty; // "user" or "admin"

    public ICollection<User> Users { get; set; } = new List<User>();
}