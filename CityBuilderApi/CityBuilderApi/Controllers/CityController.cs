using CityBuilderApi.Data;
using CityBuilderApi.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CityBuilderApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CityController : ControllerBase
{
    private readonly AppDbContext _db;
    public CityController(AppDbContext db) { _db = db; }

    // Helper: get the logged-in user's ID from session
    private int? CurrentUserId => HttpContext.Session.GetInt32("userId");

    // -------------------------
    // GET api/city
    // Returns the logged-in user's full city including buildings and tiles
    // -------------------------
    [HttpGet]
    public async Task<IActionResult> GetMyCity()
    {
        if (CurrentUserId == null) return Unauthorized();

        var city = await _db.Cities
            .Include(c => c.PlacedBuildings).ThenInclude(pb => pb.Building)
            .Include(c => c.Transactions)
            .Include(c => c.Tiles) // include terrain tiles
            .FirstOrDefaultAsync(c => c.UserId == CurrentUserId);

        if (city == null) return NotFound();
        return Ok(city);
    }

    // -------------------------
    // PUT api/city/balance
    // Updates the city's balance (called every 30s by the frontend to save passive income)
    // -------------------------
    [HttpPut("balance")]
    public async Task<IActionResult> UpdateBalance([FromBody] decimal newBalance)
    {
        if (CurrentUserId == null) return Unauthorized();

        var city = await _db.Cities.FirstOrDefaultAsync(c => c.UserId == CurrentUserId);
        if (city == null) return NotFound();

        city.Balance = newBalance;
        await _db.SaveChangesAsync();
        return Ok(city);
    }

    // -------------------------
    // POST api/city/place
    // Places a building on the grid at (X, Y)
    // Deducts cost, logs transaction, blocks invalid terrain
    // -------------------------
    [HttpPost("place")]
    public async Task<IActionResult> PlaceBuilding([FromBody] PlaceBuildingDto dto)
    {
        if (CurrentUserId == null) return Unauthorized();

        var city = await _db.Cities
            .Include(c => c.Tiles)
            .FirstOrDefaultAsync(c => c.UserId == CurrentUserId);
        if (city == null) return NotFound();

        // Check the building blueprint exists
        var building = await _db.Buildings.FindAsync(dto.BuildingId);
        if (building == null) return NotFound("Building not found.");

        // Block placement on river or beach tiles
        var tile = city.Tiles.FirstOrDefault(t => t.X == dto.X && t.Y == dto.Y);
        var blockedTerrain = new[] { "River", "Beach" };
        if (tile != null && blockedTerrain.Contains(tile.TerrainType))
            return BadRequest("Cannot build on this terrain type.");

        // Block if tile is already occupied by another building
        var alreadyOccupied = await _db.PlacedBuildings
            .AnyAsync(pb => pb.CityId == city.Id && pb.X == dto.X && pb.Y == dto.Y);
        if (alreadyOccupied) return BadRequest("Tile already occupied.");

        // Check player has enough money
        if (city.Balance < building.Cost)
            return BadRequest("Not enough balance.");

        // Deduct cost and place the building
        city.Balance -= building.Cost;
        var placed = new PlacedBuilding
        {
            CityId = city.Id,
            BuildingId = dto.BuildingId,
            X = dto.X,
            Y = dto.Y
        };
        _db.PlacedBuildings.Add(placed);

        // Log the transaction
        _db.Transactions.Add(new Transaction
        {
            CityId = city.Id,
            Amount = -building.Cost,
            Reason = $"Bought {building.Name} at ({dto.X},{dto.Y})"
        });

        await _db.SaveChangesAsync();
        return Ok(placed);
    }

    // -------------------------
    // DELETE api/city/place/{id}
    // Sells a placed building, refunds 50% of cost
    // -------------------------
    [HttpDelete("place/{id}")]
    public async Task<IActionResult> RemoveBuilding(int id)
    {
        if (CurrentUserId == null) return Unauthorized();

        // Get the player's city
        var city = await _db.Cities.FirstOrDefaultAsync(c => c.UserId == CurrentUserId);
        if (city == null) return NotFound();

        // Find the placed building and make sure it belongs to this city
        var placed = await _db.PlacedBuildings
            .Include(pb => pb.Building)
            .FirstOrDefaultAsync(pb => pb.Id == id);

        if (placed == null || placed.CityId != city.Id)
            return NotFound("Building not found in your city.");

        // Refund 50% of the original cost
        var refund = placed.Building.Cost * 0.5m;
        city.Balance += refund;

        // Log the refund transaction
        _db.Transactions.Add(new Transaction
        {
            CityId = city.Id,
            Amount = refund,
            Reason = $"Sold {placed.Building.Name} at ({placed.X},{placed.Y})"
        });

        _db.PlacedBuildings.Remove(placed);
        await _db.SaveChangesAsync();
        return Ok();
    }

    
    // Costs money, blocks if a building is already there
    
    [HttpPost("terraform")]
    public async Task<IActionResult> Terraform([FromBody] TerraformDto dto)
    {
        if (CurrentUserId == null) return Unauthorized();

        // Validate terrain type
        var allowed = new[] { "Grass", "River", "Beach", "Bridge" };
        if (!allowed.Contains(dto.TerrainType))
            return BadRequest("Invalid terrain type. Allowed: Grass, River, Beach, Bridge.");

        var city = await _db.Cities
            .Include(c => c.Tiles)
            .FirstOrDefaultAsync(c => c.UserId == CurrentUserId);
        if (city == null) return NotFound();

        // Block terraforming if a building already occupies this tile
        var hasBuilding = await _db.PlacedBuildings
            .AnyAsync(pb => pb.CityId == city.Id && pb.X == dto.X && pb.Y == dto.Y);
        if (hasBuilding)
            return BadRequest("Cannot terraform a tile that has a building on it.");

        // Terrain costs (Grass = reverting back to default)
        var cost = TerrainCosts[dto.TerrainType];
        if (city.Balance < cost)
            return BadRequest("Not enough balance.");

        city.Balance -= cost;

        // Update existing tile or create a new one
        var tile = city.Tiles.FirstOrDefault(t => t.X == dto.X && t.Y == dto.Y);
        if (tile == null)
        {
            tile = new Tile { CityId = city.Id, X = dto.X, Y = dto.Y, TerrainType = dto.TerrainType };
            _db.Tiles.Add(tile);
        }
        else
        {
            // Tile already exists — just update the terrain type
            tile.TerrainType = dto.TerrainType;
        }

        // Log the terraform transaction
        _db.Transactions.Add(new Transaction
        {
            CityId = city.Id,
            Amount = -cost,
            Reason = $"Terraform: {dto.TerrainType} at ({dto.X},{dto.Y})"
        });

        
        await _db.SaveChangesAsync();
        return Ok(tile);
    }

    // -------------------------
    // GET api/city/stats
    // Returns computed stats for the logged-in user's city
    // -------------------------
    [HttpGet("stats")]
    public async Task<IActionResult> GetStats()
    {
        if (CurrentUserId == null) return Unauthorized();

        var city = await _db.Cities
            .Include(c => c.PlacedBuildings).ThenInclude(pb => pb.Building)
            .FirstOrDefaultAsync(c => c.UserId == CurrentUserId);
        if (city == null) return NotFound();

        // Load into memory first, then cast
        var placed = city.PlacedBuildings.ToList();

        var population = placed
            .Where(pb => pb.Building is ResidentialBuilding)
            .Sum(pb => ((ResidentialBuilding)pb.Building).Capacity);

        var incomePerSec = placed.Sum(pb => pb.Building.IncomePerSecond);
        var totalBuildings = placed.Count;
        var totalRoads = placed.Count(pb => pb.Building is RoadBuilding);
        var totalIndustrial = placed.Count(pb => pb.Building is IndustrialBuilding);
        var totalResidential = placed.Count(pb => pb.Building is ResidentialBuilding);

        return Ok(new
        {
            city.Balance,
            Population = population,
            IncomePerSec = incomePerSec,
            TotalBuildings = totalBuildings,
            TotalRoads = totalRoads,
            TotalIndustrial = totalIndustrial,
            TotalResidential = totalResidential
        });
    }

    // -------------------------
    // DTOs (data transfer objects used in request bodies)
    // -------------------------

    // Used by PlaceBuilding
    public record PlaceBuildingDto(int BuildingId, int X, int Y);

    // Used by Terraform
    public record TerraformDto(int X, int Y, string TerrainType);

    // Terrain costs in euros
    private static readonly Dictionary<string, decimal> TerrainCosts = new()
    {
        { "River", 30 },   // River tile
        { "Beach", 20 },   // Beach tile (border only)
        { "Bridge", 80 },  // Bridge over river
        { "Grass", 10 }    // Revert to grass
    };
}