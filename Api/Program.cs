using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<AppDb>(o =>
    o.UseNpgsql(builder.Configuration.GetConnectionString("Db")));
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o =>
    {
        o.Cookie.HttpOnly = true;
        o.Cookie.SameSite = SameSiteMode.Strict;
        o.ExpireTimeSpan = TimeSpan.FromHours(8);
    });
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddFixedWindowLimiter("login", l => { l.PermitLimit = 5; l.Window = TimeSpan.FromMinutes(1); });
    o.AddFixedWindowLimiter("enquiry", l => { l.PermitLimit = 10; l.Window = TimeSpan.FromMinutes(1); });
});
var app = builder.Build();
app.UseAuthentication();
app.UseRateLimiter();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    if (!db.Products.Any())
    {
        db.Products.AddRange(
            new Product { Name = "JyothiERP Pro", Category = "ERP", Monthly = 2499, Yearly = 24990, OneTime = 65000 },
            new Product { Name = "SwaraPOS Retail & Cafe", Category = "POS", Monthly = 999, Yearly = 9990, OneTime = 24999 },
            new Product { Name = "JyothiCRM 360", Category = "CRM", Monthly = 1299, Yearly = 12990, OneTime = 39999 },
            new Product { Name = "SwaraHRM & Payroll", Category = "HRM", Monthly = 1499, Yearly = 14990, OneTime = 45000 },
            new Product { Name = "StockPulse Inventory", Category = "Inventory", Monthly = 1199, Yearly = 11990, OneTime = 32000 },
            new Product { Name = "QuickBill GST Accounting", Category = "Accounting", Monthly = 599, Yearly = 5990, OneTime = 14999 });
        db.SaveChanges();
    }
}

bool IsAdmin(HttpRequest req) => req.HttpContext.User.Identity?.IsAuthenticated == true;

bool IsValid(Product p) =>
    !string.IsNullOrWhiteSpace(p.Name) && !string.IsNullOrWhiteSpace(p.Category);

app.MapPost("/api/v1/admin/login", (LoginRequest login) =>
{
    var key = app.Configuration["AdminKey"];
    if (string.IsNullOrEmpty(key) || login.Password != key) return Results.Unauthorized();
    var identity = new ClaimsIdentity([new Claim(ClaimTypes.Name, "admin")],
        CookieAuthenticationDefaults.AuthenticationScheme);
    return Results.SignIn(new ClaimsPrincipal(identity),
        authenticationScheme: CookieAuthenticationDefaults.AuthenticationScheme);
}).RequireRateLimiting("login");

app.MapPost("/api/v1/admin/logout", () => Results.SignOut());

app.MapGet("/api/v1/admin/me", (HttpRequest req) =>
    IsAdmin(req) ? Results.Ok() : Results.Unauthorized());

app.MapGet("/api/v1/public/products", async (AppDb db) =>
    await db.Products.Where(p => p.Status != "Draft").OrderBy(p => p.Id).ToListAsync());

app.MapGet("/api/v1/admin/products", async (HttpRequest req, AppDb db) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    return Results.Ok(await db.Products.OrderBy(p => p.Id).ToListAsync());
});

app.MapPost("/api/v1/public/enquiries", async (Enquiry e, AppDb db) =>
{
    if (string.IsNullOrWhiteSpace(e.Name) || string.IsNullOrWhiteSpace(e.Phone)
        || string.IsNullOrWhiteSpace(e.Email))
        return Results.BadRequest("Name, email and phone are required.");
    e.Id = 0; e.CreatedAt = DateTime.UtcNow;
    db.Enquiries.Add(e);
    await db.SaveChangesAsync();
    return Results.Ok(new { e.Id });
}).RequireRateLimiting("enquiry");

app.MapGet("/api/v1/admin/enquiries", async (HttpRequest req, AppDb db) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    return Results.Ok(await db.Enquiries.OrderByDescending(e => e.Id).ToListAsync());
});

app.MapPost("/api/v1/admin/products", async (Product p, HttpRequest req, AppDb db) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    if (!IsValid(p)) return Results.BadRequest("Name and category are required.");
    p.Id = 0;
    db.Products.Add(p);
    await db.SaveChangesAsync();
    return Results.Ok(p);
});

app.MapPut("/api/v1/admin/products/{id}", async (int id, Product p, HttpRequest req, AppDb db) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    if (!IsValid(p)) return Results.BadRequest("Name and category are required.");
    if (!await db.Products.AnyAsync(x => x.Id == id)) return Results.NotFound();
    p.Id = id;
    db.Products.Update(p);
    await db.SaveChangesAsync();
    return Results.Ok(p);
});

app.MapDelete("/api/v1/admin/products/{id}", async (int id, HttpRequest req, AppDb db) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    var p = await db.Products.FindAsync(id);
    if (p is null) return Results.NotFound();
    db.Products.Remove(p);
    await db.SaveChangesAsync();
    return Results.Ok();
});

app.Run();

record LoginRequest(string Password);
class Enquiry {
    public string Product { get; set; } = "";
    public string Company { get; set; } = "";
    public string License { get; set; } = "";
    public string Message { get; set; } = "";
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public DateTime CreatedAt { get; set; }
}
class Product {
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Category { get; set; } = "";
    public decimal Monthly { get; set; }
    public decimal Yearly { get; set; }
    public decimal OneTime { get; set; }
    public string ImageUrl { get; set; } = "";
    public string Tagline { get; set; } = "";
    public string Description { get; set; } = "";
    public string TagText { get; set; } = "";
    public string FeatureText { get; set; } = "";
    public string Status { get; set; } = "";
}
class AppDb(DbContextOptions<AppDb> o) : DbContext(o) {
    public DbSet<Enquiry> Enquiries => Set<Enquiry>();
    public DbSet<Product> Products => Set<Product>();
}
