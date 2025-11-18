using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;
using System.Collections.Generic;

namespace IELTSGrading.Core.Models.Requests;

/// <summary>
/// Request for IELTS Writing Task 1 grading (essay + supporting images/diagrams)
/// </summary>
public class GradeEssayTask1Request : GradeEssayRequest
{
    /// <summary>
    /// Task 1 images/diagrams (at least one required)
    /// </summary>
    [Required(ErrorMessage = "At least one image is required for Writing Task 1.")]
    public List<IFormFile> Images { get; set; } = new();
}

