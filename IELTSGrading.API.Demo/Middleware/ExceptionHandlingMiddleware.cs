using IELTSGrading.API.Demo.Models.Responses;
using System.Net;
using System.Text.Json;

namespace IELTSGrading.API.Demo.Middleware;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;
    
    public ExceptionHandlingMiddleware(
        RequestDelegate next,
        ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }
    
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            // Log request details for debugging
            _logger.LogInformation("Processing request: {Method} {Path} - Content-Type: {ContentType} - Content-Length: {ContentLength}", 
                context.Request.Method, 
                context.Request.Path, 
                context.Request.ContentType,
                context.Request.ContentLength);
            
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception occurred. Request: {Method} {Path} - Content-Type: {ContentType} - Content-Length: {ContentLength} - Exception Type: {ExceptionType}", 
                context.Request.Method, 
                context.Request.Path, 
                context.Request.ContentType,
                context.Request.ContentLength,
                ex.GetType().Name);
            
            await HandleExceptionAsync(context, ex);
        }
    }
    
    private static async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        context.Response.ContentType = "application/json";
        context.Response.StatusCode = exception switch
        {
            ArgumentException => (int)HttpStatusCode.BadRequest,
            UnauthorizedAccessException => (int)HttpStatusCode.Unauthorized,
            _ => (int)HttpStatusCode.InternalServerError
        };
        
        var response = new ErrorResponse
        {
            Error = exception.GetType().Name,
            Message = exception.Message,
            Details = exception.StackTrace,
            TraceId = context.TraceIdentifier
        };
        
        var json = JsonSerializer.Serialize(response, new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        });
        
        await context.Response.WriteAsync(json);
    }
}

