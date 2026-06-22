namespace CityBuilderApi.Models;

public class Tile
{
    public int Id { get; set; }
    public int CityId { get; set; }
    public City City { get; set; } = null!;
    public int X { get; set; }
    public int Y { get; set; }
    public string TerrainType { get; set; } = "Grass"; // Grass, River, Beach
}