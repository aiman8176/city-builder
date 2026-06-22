namespace CityBuilderApi.Models;

public class Transaction
{
    public int Id { get; set; }
    public decimal Amount { get; set; }
    public string Reason { get; set; } = string.Empty; // e.g. "Bought House", "Income tick"
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // 1:n — city has many transactions
    public int CityId { get; set; }
    public City City { get; set; } = null!;
}