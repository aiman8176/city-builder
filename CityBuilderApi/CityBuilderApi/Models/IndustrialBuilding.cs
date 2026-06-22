namespace CityBuilderApi.Models;

public class IndustrialBuilding : Building
{
    public string ResourceType { get; set; } = string.Empty; // e.g. "Steel", "Food"
}