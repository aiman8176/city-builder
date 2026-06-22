namespace CityBuilderApi.Models;

public class PlacedBuilding
{
    public int Id { get; set; }
    public int X { get; set; }
    public int Y { get; set; }
    public DateTime PlacedAt { get; set; } = DateTime.UtcNow;

    // 1:n — city has many placed buildings
    public int CityId { get; set; }
    public City City { get; set; } = null!;

    // which blueprint building this is
    public int BuildingId { get; set; }
    public Building Building { get; set; } = null!;
}