using CityBuilderApi.Data;
using CityBuilderApi.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CityBuilderApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LeaderboardController : ControllerBase
{
    private readonly AppDbContext _db;
    public LeaderboardController(AppDbContext db) { _db = db; }

    [HttpGet]
    public async Task<IActionResult> GetLeaderboard()
    {
        var cities = await _db.Cities
            .Include(c => c.User)
            .Include(c => c.PlacedBuildings).ThenInclude(pb => pb.Building)
            .ToListAsync(); // load first, sort in memory

        var result = cities
            .OrderByDescending(c => c.Balance) // sort in memory, not in SQL
            .Take(20)
            .Select(c => new {
                c.Id,
                c.Name,
                Owner = c.User.Username,
                c.Balance,
                TotalBuildings = c.PlacedBuildings.Count,
                Population = c.PlacedBuildings
                    .Where(pb => pb.Building is ResidentialBuilding)
                    .Sum(pb => ((ResidentialBuilding)pb.Building).Capacity),
                IncomePerSec = c.PlacedBuildings.Sum(pb => pb.Building.IncomePerSecond)
            });

        return Ok(result);
    }

    [HttpGet("city/{userId}")]
    public async Task<IActionResult> GetCityByUser(int userId)
    {
        var city = await _db.Cities
            .Include(c => c.User)
            .Include(c => c.PlacedBuildings).ThenInclude(pb => pb.Building)
            .Include(c => c.Tiles) // terrain, so rivers/bridges show in city view
            .FirstOrDefaultAsync(c => c.UserId == userId);

        if (city == null) return NotFound();
        return Ok(city);
    }
    
    
}