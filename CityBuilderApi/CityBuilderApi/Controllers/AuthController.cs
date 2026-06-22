using CityBuilderApi.Data;
using CityBuilderApi.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CityBuilderApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    public AuthController(AppDbContext db) { _db = db; }

    public record RegisterDto(string Username, string Password);
    public record LoginDto(string Username, string Password);

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        if (await _db.Users.AnyAsync(u => u.Username == dto.Username))
            return BadRequest("Username already taken.");

        var userRole = await _db.Roles.FirstAsync(r => r.Name == "user");
        var user = new User
        {
            Username = dto.Username,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            RoleId = userRole.Id
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        // Auto-create a city for the new user
        var city = new City { Name = $"{dto.Username}'s City", Balance = 20000, UserId = user.Id };
        _db.Cities.Add(city);
        _db.Transactions.Add(new Transaction { City = city, Amount = 20000, Reason = "Starting balance" });
        await _db.SaveChangesAsync();

        return Ok("Registered successfully.");
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        var user = await _db.Users.Include(u => u.Role).FirstOrDefaultAsync(u => u.Username == dto.Username);
        if (user == null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            return Unauthorized("Invalid credentials.");

        HttpContext.Session.SetInt32("userId", user.Id);
        HttpContext.Session.SetString("username", user.Username);
        HttpContext.Session.SetString("role", user.Role.Name);
        return Ok(new { user.Id, user.Username, Role = user.Role.Name });
    }

    [HttpPost("logout")]
    public IActionResult Logout()
    {
        HttpContext.Session.Clear();
        return Ok("Logged out.");
    }

    [HttpGet("me")]
    public IActionResult Me()
    {
        var username = HttpContext.Session.GetString("username");
        var role = HttpContext.Session.GetString("role");
        if (username == null) return Unauthorized();
        return Ok(new { username, role });
    }
}