using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;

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
builder.Services.AddOpenApi();
var app = builder.Build();
app.UseAuthentication();
app.UseRateLimiter();

// role check and activity log for every admin request
app.Use(async (HttpContext context, RequestDelegate next) =>
{
    var path = context.Request.Path;
    bool Under(string part) => path.StartsWithSegments("/api/v1/admin/" + part);
    if (!path.StartsWithSegments("/api/v1/admin") || Under("login") || Under("logout"))
    {
        await next(context);
        return;
    }
    var db = context.RequestServices.GetRequiredService<AppDb>();
    var name = context.User.Identity?.Name;
    var role = name == "admin" ? "SuperAdmin"
        : (await db.AdminUsers.FirstOrDefaultAsync(u => u.Username == name))?.Role;
    if (role is null) { context.Response.StatusCode = 401; return; }
    var allowed = role == "SuperAdmin" || Under("me") || Under("dashboard")
        || (role == "SalesUser" && Under("enquiries"))
        || (role == "ContentAdmin" && (Under("products") || Under("categories") || Under("upload") || Under("settings")));
    if (!allowed) { context.Response.StatusCode = 403; return; }
    context.Items["role"] = role;
    await next(context);
    if (context.Request.Method != "GET" && context.Response.StatusCode < 400)
    {
        db.ChangeTracker.Clear();
        db.AuditLogs.Add(new AuditLog { At = DateTime.UtcNow, User = name!, Action = context.Request.Method + " " + path });
        await db.SaveChangesAsync();
    }
});
var uploads = Path.Combine(app.Environment.ContentRootPath, "uploads");
Directory.CreateDirectory(uploads);
app.UseStaticFiles(new StaticFileOptions { FileProvider = new PhysicalFileProvider(uploads), RequestPath = "/uploads" });

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    db.Database.Migrate();
    if (!db.Products.Any())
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

app.MapPost("/api/v1/admin/login", async (LoginRequest login, AppDb db) =>
{
    var username = string.IsNullOrWhiteSpace(login.Username) ? "admin" : login.Username.Trim().ToLowerInvariant();
    var key = app.Configuration["AdminKey"];
    var ok = username == "admin" && !string.IsNullOrEmpty(key) && login.Password == key;
    if (!ok && username != "admin")
    {
        var user = await db.AdminUsers.FirstOrDefaultAsync(u => u.Username == username);
        ok = user is not null && new PasswordHasher<AdminUser>()
            .VerifyHashedPassword(user, user.PasswordHash, login.Password ?? "") != PasswordVerificationResult.Failed;
    }
    if (!ok) return Results.Unauthorized();
    db.AuditLogs.Add(new AuditLog { At = DateTime.UtcNow, User = username, Action = "LOGIN" });
    await db.SaveChangesAsync();
    var identity = new ClaimsIdentity([new Claim(ClaimTypes.Name, username)],
        CookieAuthenticationDefaults.AuthenticationScheme);
    return Results.SignIn(new ClaimsPrincipal(identity),
        authenticationScheme: CookieAuthenticationDefaults.AuthenticationScheme);
}).RequireRateLimiting("login");

app.MapPost("/api/v1/admin/logout", () => Results.SignOut());

app.MapGet("/api/v1/admin/me", (HttpContext context) =>
    Results.Ok(new { name = context.User.Identity!.Name, role = context.Items["role"] }));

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
    if (!e.Consent) return Results.BadRequest("Consent is required.");
    if (new[] { e.Name, e.Email, e.Phone, e.Product, e.Company, e.License }.Any(v => v?.Length > 200)
        || e.Message?.Length > 2000)
        return Results.BadRequest("Text is too long.");
    e.Id = 0; e.CreatedAt = DateTime.UtcNow;
    e.Status = "New"; e.Notes = ""; e.FollowUp = "";   // visitors cannot set these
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

app.MapGet("/api/v1/admin/categories", async (HttpRequest req, AppDb db) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    var names = await db.Categories.Select(c => c.Name).ToListAsync();
    names.AddRange(await db.Products.Select(p => p.Category).ToListAsync());
    return Results.Ok(names.Distinct().Order());
});

app.MapPost("/api/v1/admin/categories", async (CategoryRequest body, HttpRequest req, AppDb db) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    var name = body.Name?.Trim();
    if (string.IsNullOrEmpty(name) || name.Length > 50) return Results.BadRequest();
    if (!await db.Categories.AnyAsync(c => c.Name == name))
    {
        db.Categories.Add(new Category { Name = name });
        await db.SaveChangesAsync();
    }
    return Results.Ok();
});

app.MapPut("/api/v1/admin/categories/{name}", async (string name, CategoryRequest body, HttpRequest req, AppDb db) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    var next = body.Name?.Trim();
    if (string.IsNullOrEmpty(next) || next.Length > 50) return Results.BadRequest();
    foreach (var p in await db.Products.Where(p => p.Category == name).ToListAsync()) p.Category = next;
    db.Categories.RemoveRange(db.Categories.Where(c => c.Name == name || c.Name == next));
    db.Categories.Add(new Category { Name = next });
    await db.SaveChangesAsync();
    return Results.Ok();
});

app.MapDelete("/api/v1/admin/categories/{name}", async (string name, HttpRequest req, AppDb db) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    if (await db.Products.AnyAsync(p => p.Category == name)) return Results.Conflict("Category is in use.");
    db.Categories.RemoveRange(db.Categories.Where(c => c.Name == name));
    await db.SaveChangesAsync();
    return Results.Ok();
});

app.MapPost("/api/v1/admin/upload", async (IFormFile file, HttpRequest req) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    if (file.Length == 0 || file.Length > 2 * 1024 * 1024) return Results.BadRequest("Maximum size is 2 MB.");
    using var memory = new MemoryStream();
    await file.CopyToAsync(memory);
    var bytes = memory.ToArray();
    // check the real file content, not the file name
    var ext = bytes.AsSpan().StartsWith(new byte[] { 0x89, 0x50, 0x4E, 0x47 }) ? ".png"
        : bytes.AsSpan().StartsWith(new byte[] { 0xFF, 0xD8, 0xFF }) ? ".jpg"
        : bytes.Length > 12 && bytes.AsSpan(8, 4).SequenceEqual("WEBP"u8) ? ".webp" : null;
    if (ext is null) return Results.BadRequest("Only PNG, JPG or WEBP images.");
    var name = Guid.NewGuid().ToString("N") + ext;
    await File.WriteAllBytesAsync(Path.Combine(uploads, name), bytes);
    return Results.Ok(new { url = "/uploads/" + name });
}).DisableAntiforgery();

app.MapPut("/api/v1/admin/enquiries/{id}", async (int id, EnquiryUpdate body, HttpRequest req, AppDb db) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    string[] allowed = ["New", "Contacted", "Qualified", "Closed"];
    if (!allowed.Contains(body.Status) || body.Notes?.Length > 2000 || body.FollowUp?.Length > 10)
        return Results.BadRequest();
    var e = await db.Enquiries.FindAsync(id);
    if (e is null) return Results.NotFound();
    e.Status = body.Status; e.Notes = body.Notes ?? ""; e.FollowUp = body.FollowUp ?? "";
    await db.SaveChangesAsync();
    return Results.Ok();
});

app.MapGet("/api/v1/public/settings", async (AppDb db) =>
    await db.Settings.ToDictionaryAsync(s => s.Key, s => s.Value));

app.MapPut("/api/v1/admin/settings", async (Dictionary<string, string> body, HttpRequest req, AppDb db) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    if (body.Count > 40 || body.Any(x => x.Key.Length > 40 || x.Value is null || x.Value.Length > 8000))
        return Results.BadRequest("Too much text.");
    var saved = await db.Settings.ToDictionaryAsync(s => s.Key);
    foreach (var (key, value) in body)
    {
        if (saved.TryGetValue(key, out var row)) row.Value = value;
        else db.Settings.Add(new Setting { Key = key, Value = value });
    }
    await db.SaveChangesAsync();
    return Results.Ok();
});

app.MapGet("/api/v1/admin/dashboard", async (AppDb db) =>
{
    var products = await db.Products.Select(p => p.Status).ToListAsync();
    var enquiries = await db.Enquiries.Select(e => new { e.Status, e.FollowUp, e.Product }).ToListAsync();
    var today = DateTime.UtcNow.AddHours(5.5).ToString("yyyy-MM-dd");
    return Results.Ok(new
    {
        products = products.Count,
        drafts = products.Count(status => status == "Draft"),
        enquiries = enquiries.Count,
        newEnquiries = enquiries.Count(e => e.Status == "New" || e.Status == ""),
        followUpsDue = enquiries.Count(e => e.FollowUp != "" && e.Status != "Closed" && string.CompareOrdinal(e.FollowUp, today) <= 0),
        top = enquiries.Where(e => e.Product != "").GroupBy(e => e.Product)
            .Select(g => new { name = g.Key, count = g.Count() }).OrderByDescending(x => x.count).Take(5)
    });
});

app.MapGet("/api/v1/admin/users", async (AppDb db) =>
    await db.AdminUsers.OrderBy(u => u.Username).Select(u => new { u.Id, u.Username, u.Role }).ToListAsync());

app.MapPost("/api/v1/admin/users", async (NewUser body, AppDb db) =>
{
    var username = body.Username?.Trim().ToLowerInvariant();
    string[] roles = ["SuperAdmin", "ContentAdmin", "SalesUser"];
    if (string.IsNullOrEmpty(username) || username.Length > 50 || !roles.Contains(body.Role)
        || body.Password is null || body.Password.Length < 10)
        return Results.BadRequest("Check username, role and password (10 characters or more).");
    if (username == "admin" || await db.AdminUsers.AnyAsync(u => u.Username == username))
        return Results.Conflict("Username already exists.");
    var user = new AdminUser { Username = username, Role = body.Role };
    user.PasswordHash = new PasswordHasher<AdminUser>().HashPassword(user, body.Password);
    db.AdminUsers.Add(user);
    await db.SaveChangesAsync();
    return Results.Ok();
});

app.MapDelete("/api/v1/admin/users/{id}", async (int id, AppDb db) =>
{
    var user = await db.AdminUsers.FindAsync(id);
    if (user is null) return Results.NotFound();
    db.AdminUsers.Remove(user);
    await db.SaveChangesAsync();
    return Results.Ok();
});

app.MapGet("/api/v1/admin/audit", async (AppDb db) =>
    await db.AuditLogs.OrderByDescending(a => a.Id).Take(100).ToListAsync());
if (app.Environment.IsDevelopment()) app.MapOpenApi();
app.MapGet("/health", async (AppDb db) =>
    await db.Database.CanConnectAsync() ? Results.Ok("OK") : Results.StatusCode(503));
app.Run();

record LoginRequest(string? Username, string? Password);
record NewUser(string? Username, string? Password, string Role);
class AdminUser {
    public int Id { get; set; }
    public string Username { get; set; } = "";
    public string Role { get; set; } = "";
    public string PasswordHash { get; set; } = "";
}
class AuditLog {
    public int Id { get; set; }
    public DateTime At { get; set; }
    public string User { get; set; } = "";
    public string Action { get; set; } = "";
}
class Setting {
    public int Id { get; set; }
    public string Key { get; set; } = "";
    public string Value { get; set; } = "";
}
record EnquiryUpdate(string Status, string? Notes, string? FollowUp);
record CategoryRequest(string Name);
class Category {
    public int Id { get; set; }
    public string Name { get; set; } = "";
}
class Enquiry {
    public string Product { get; set; } = "";
    public string Company { get; set; } = "";
    public string License { get; set; } = "";
    public string Message { get; set; } = "";
    public bool Consent { get; set; }
    public string Status { get; set; } = "";
    public string Notes { get; set; } = "";
    public string FollowUp { get; set; } = "";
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
    public string PlanText { get; set; } = "";
    public string ScreenText { get; set; } = "";
    public string FaqText { get; set; } = "";
}
class AppDb(DbContextOptions<AppDb> o) : DbContext(o) {
    public DbSet<Enquiry> Enquiries => Set<Enquiry>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Setting> Settings => Set<Setting>();
    public DbSet<AdminUser> AdminUsers => Set<AdminUser>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
}
