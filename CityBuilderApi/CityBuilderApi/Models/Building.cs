namespace CityBuilderApi.Models;

public abstract class Building
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Cost { get; set; }
    public decimal IncomePerSecond { get; set; }
    public string Description { get; set; } = string.Empty;

    // TPH discriminator stored as "BuildingType" column
    public ICollection<PlacedBuilding> PlacedBuildings { get; set; } = new List<PlacedBuilding>();
}