## Task Response API V2 Update

### Tóm tắt thay đổi
- `TaskResponseDetailV2Dto` (thuộc `GradingResponseV2.CriteriaDetails.TaskResponse`) có thêm trường `Paragraphs: List<ParagraphTaskResponseDto>`.
- AI trả về phân tích theo đoạn → backend giữ nguyên danh sách này trong response V2. Frontend có thể hiển thị trực tiếp thông tin từng đoạn.
- Trường `Issues` vẫn tồn tại, nhưng được sinh ra từ dữ liệu đoạn/câu mới (không còn dựa vào `TaskAddressing`, `IdeaDevelopment` cũ).
- Schema cũ không bị phá vỡ: `OverallFeedback`, `Strengths`, `Weaknesses`, `Issues`, `Stats` vẫn giữ nguyên.

### Chi tiết cho Frontend
| Field | Trạng thái | Ghi chú |
|-------|------------|---------|
| `TaskResponseDetailV2Dto.paragraphs` | **Mới** | Danh sách phân tích theo đoạn (index, type, topic sentence, main claim, task fulfillment, supporting ideas, evidence, gaps, suggestions, quality). |
| `TaskResponseDetailV2Dto.issues` | Không đổi | Được map từ paragraph/sentence để highlight trong editor. |
| `TaskResponseDetailV2Dto.stats` | Không đổi | Được cập nhật lại dựa trên paragraph mới. |

### Việc cần làm phía FE
1. Cập nhật kiểu dữ liệu để đọc `taskResponse.paragraphs`.
2. Tab “phân tích chi tiết” bên phải: render từng đoạn dựa trên `paragraphs`.  
   - Map paragraph index/type với các issue highlight ở khung trái (text).  
   - Khi người dùng chọn 1 issue, mở đúng paragraph card và highlight SupportingIdeas/Evidence tương ứng.
3. Giữ nguyên xử lý highlight dựa trên `issues` cho nội dung bên trái (editor).
4. Nếu chưa thể hiển thị ngay, ít nhất ignore trường mới (giá trị mặc định là `[]` nên không gây lỗi).

### Nguồn dữ liệu
- Prompt & controller phân tích từng đoạn (không còn theo chunk câu).
- `TaskResponseHelper` & `GradingResponseMappingService` merge data và map sang V2.
- Không có thay đổi đối với các tiêu chí khác (Coherence, Lexical, Grammar). 

