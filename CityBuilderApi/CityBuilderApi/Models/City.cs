namespace CityBuilderApi.Models;

public class City
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Balance { get; set; } = 0;

    // 1:1 with User
    public int UserId { get; set; }
    public User User { get; set; } = null!;

    // 1:n with PlacedBuilding
    public ICollection<PlacedBuilding> PlacedBuildings { get; set; } = new List<PlacedBuilding>();

    // 1:n with Transaction
    public ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
    
    // 1:n with Tile (terrain)
    public ICollection<Tile> Tiles { get; set; } = new List<Tile>();
}