using CityBuilderApi.Data;
using CityBuilderApi.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CityBuilderApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AdminController : ControllerBase
{
    private readonly AppDbContext _db;
    public AdminController(AppDbContext db) { _db = db; }

    private bool IsAdmin => HttpContext.Session.GetString("role") == "admin";

    // GET all users with their city balance
    [HttpGet("users")]
    public async Task<IActionResult> GetAllUsers()
    {
        if (!IsAdmin) return Forbid();

        var users = await _db.Users
            .Include(u => u.Role)
            .Include(u => u.City)
            .ToListAsync();

        var result = users
            .Where(u => u.Username != "admin")
            .OrderByDescending(u => u.City != null ? u.City.Balance : 0)
            .Select(u => new {
                u.Id,
                u.Username,
                Role = u.Role.Name,
                CityId = u.City != null ? u.City.Id : (int?)null,
                CityName = u.City != null ? u.City.Name : null,
                Balance = u.City != null ? (decimal)u.City.Balance : 0m
            })
            .ToList();

        return Ok(result);
    }

    // DELETE user + all their data
    [HttpDelete("users/{id}")]
    public async Task<IActionResult> DeleteUser(int id)
    {
        if (!IsAdmin) return Forbid();

        var user = await _db.Users
            .Include(u => u.City)
            .FirstOrDefaultAsync(u => u.Id == id);

        if (user == null) return NotFound();
        if (user.Username == "admin") return BadRequest("Cannot delete admin.");

        // Delete city data first (cascade)
        if (user.City != null)
        {
            var cityId = user.City.Id;
            _db.PlacedBuildings.RemoveRange(_db.PlacedBuildings.Where(pb => pb.CityId == cityId));
            _db.Transactions.RemoveRange(_db.Transactions.Where(t => t.CityId == cityId));
            _db.Tiles.RemoveRange(_db.Tiles.Where(t => t.CityId == cityId));
            _db.Donations.RemoveRange(_db.Donations.Where(d => d.SenderId == id || d.ReceiverId == id));
            _db.Cities.Remove(user.City);
        }

        _db.Users.Remove(user);
        await _db.SaveChangesAsync();
        return Ok();
    }

    // PUT set a user's city balance
    [HttpPut("users/{id}/balance")]
    public async Task<IActionResult> SetBalance(int id, [FromBody] decimal newBalance)
    {
        if (!IsAdmin) return Forbid();
        var city = await _db.Cities.FirstOrDefaultAsync(c => c.UserId == id);
        if (city == null) return NotFound();
        city.Balance = newBalance;
        _db.Transactions.Add(new Transaction
        {
            CityId = city.Id,
            Amount = newBalance - city.Balance,
            Reason = "Admin balance adjustment"
        });
        await _db.SaveChangesAsync();
        return Ok(new { city.Balance });
    }

    [Httet("users")]
    public async Task<IActionResult> Revolution(int id, [FromBody] decimal balance)
    {
        if (!IsAdmin) return Forbid();
        
        var city = await _db.Cities.FirstOrDefaultAsync(c => c.UserId == id);
        if (city == null) return NotFound();
        city.Balance = balance;
        
        var cities =
            _db.Cities
                .Where(c => c.Balance > 10000)
                .ToList();

        foreach (var city1 in cities)
        {
            city1.Balance -= 10000;
        }
        
        return Ok(cities.Count * 10000);

    }
}