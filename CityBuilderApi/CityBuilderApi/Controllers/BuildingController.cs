using CityBuilderApi.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CityBuilderApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BuildingController : ControllerBase
{
    private readonly AppDbContext _db;
    public BuildingController(AppDbContext db) { _db = db; }

    // Public — anyone can see available buildings
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var buildings = await _db.Buildings.ToListAsync();
        return Ok(buildings);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var b = await _db.Buildings.FindAsync(id);
        return b == null ? NotFound() : Ok(b);
    }
    
    
    [HttpGet("buildings/prices")]
    public async Task<IActionResult> GetAllBuildingPrices()
    {
        var prices = await _db.Buildings
            .Select(b => new { b.Name, b.Cost, b.IncomePerSecond })
            .ToListAsync();
        return Ok(prices);
    }
}