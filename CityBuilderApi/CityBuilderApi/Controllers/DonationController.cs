using CityBuilderApi.Data;
using CityBuilderApi.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CityBuilderApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DonationController : ControllerBase
{
    private readonly AppDbContext _db;
    public DonationController(AppDbContext db) { _db = db; }

    private int? CurrentUserId => HttpContext.Session.GetInt32("userId");

    public record DonationDto(int ReceiverId, decimal Amount);

    [HttpPost]
    public async Task<IActionResult> Donate([FromBody] DonationDto dto)
    {
        if (CurrentUserId == null) return Unauthorized();
        if (dto.Amount < 50) return BadRequest("Minimum donation is €50.");

        var senderCity = await _db.Cities.FirstOrDefaultAsync(c => c.UserId == CurrentUserId);
        var receiverCity = await _db.Cities.FirstOrDefaultAsync(c => c.UserId == dto.ReceiverId);

        if (senderCity == null || receiverCity == null) return NotFound();
        if (dto.Amount > senderCity.Balance * 0.5m) return BadRequest("You can donate at most 50% of your balance.");
        if (senderCity.Balance - dto.Amount < 500) return BadRequest("You must keep at least €500 after donating.");

        senderCity.Balance -= dto.Amount;
        receiverCity.Balance += dto.Amount;

        var donation = new Donation
        {
            SenderId = CurrentUserId.Value,
            ReceiverId = dto.ReceiverId,
            Amount = dto.Amount
        };
        _db.Donations.Add(donation);

        _db.Transactions.Add(new Transaction { CityId = senderCity.Id, Amount = -dto.Amount, Reason = $"Donated to {dto.ReceiverId}" });
        _db.Transactions.Add(new Transaction { CityId = receiverCity.Id, Amount = dto.Amount, Reason = $"Received donation from {CurrentUserId}" });

        await _db.SaveChangesAsync();
        return Ok();
        
        
        
        
    }
    
    [HttpGet("received")]
    public async Task<IActionResult> GetRecentReceived()
    {
        var userId = HttpContext.Session.GetInt32("userId");
        if (userId == null) return Unauthorized();

        var since = DateTime.UtcNow.AddMinutes(-1);
        var donations = await _db.Donations
            .Include(d => d.Sender)
            .Where(d => d.ReceiverId == userId && d.CreatedAt >= since)
            .ToListAsync();

        return Ok(donations.Select(d => new {
            From = d.Sender.Username,
            d.Amount
        }));
    }
}