\# PROJECT SPECIFICATION: B2B CRM \& QUOTATION SYSTEM (SEWING EQUIPMENT)



\## 1. Project Overview

\- \*\*Domain:\*\* Hệ thống quản lý quan hệ khách hàng (CRM) và quy trình bán hàng B2B cho doanh nghiệp kinh doanh thiết bị may mặc (máy may công nghiệp, máy vắt sổ, máy cắt, phụ tùng).

\- \*\*Primary Goal:\*\* Số hóa quy trình từ quản lý khách hàng (xưởng may), theo dõi cơ hội bán hàng (Sales Pipeline), lập báo giá nhiều phiên bản có luồng phê duyệt chiết khấu, xuất PDF, chuyển đổi đơn hàng và theo dõi KPI doanh số.

\- \*\*Language:\*\* Giao diện người dùng bằng \*\*Tiếng Việt\*\*; tên bảng, cột, code, biến, comment kỹ thuật bằng \*\*Tiếng Anh\*\*.



\---



\## 2. Tech Stack \& Environment

\- \*\*Backend:\*\* Laravel 12+ (PHP 8.3+)

\- \*\*Database:\*\* MySQL (Database name: `laravel`)

\- \*\*Frontend:\*\* Blade Templates + Tailwind CSS + Alpine.js (ưu tiên nhẹ, dễ bảo trì, Responsive).

\- \*\*Key Packages:\*\*

&#x20; - `spatie/laravel-permission`: Quản lý vai trò và phân quyền (RBAC).

&#x20; - `barryvdh/laravel-dompdf`: Xuất file Báo giá PDF chuẩn biểu mẫu.

&#x20; - `laravel/breeze` (hoặc Auth mặc định): Xác thực người dùng nội bộ.

\- \*\*Async \& Scheduling:\*\* Laravel Queue (database driver) cho gửi Email; Laravel Scheduler cho nhắc lịch chăm sóc và cảnh báo hết hạn báo giá.



\---



\## 3. Roles \& Authorization (RBAC + Row-Level Security)

Hệ thống có 3 vai trò chính, bắt buộc áp dụng \*\*Laravel Policy\*\* để kiểm soát quyền truy cập cấp dòng dữ liệu:



1\. \*\*Admin (`admin`):\*\*

&#x20;  - Toàn quyền quản trị hệ thống: quản lý tài khoản, phân quyền, danh mục sản phẩm, giá niêm yết, giá sàn và cấu hình hạn mức chiết khấu mặc định.

&#x20;  - Xem toàn bộ báo cáo, thống kê toàn công ty.

2\. \*\*Sales Manager (`manager`):\*\*

&#x20;  - Xem toàn bộ khách hàng, cơ hội bán hàng, báo giá và đơn hàng của toàn đội Sales.

&#x20;  - Phê duyệt hoặc từ chối các báo giá có chiết khấu vượt hạn mức.

&#x20;  - Phân bổ / điều chuyển khách hàng giữa các Sales.

&#x20;  - Giao chỉ tiêu KPI doanh số (tháng/quý) cho từng Sales.

3\. \*\*Sales (`sales`):\*\*

&#x20;  - \*\*Chỉ xem/sửa\*\* các khách hàng (`assigned\_to = auth()->id()`), lịch sử tương tác, cơ hội bán hàng, báo giá và đơn hàng do mình phụ trách.

&#x20;  - Không được phép xuất PDF hoặc gửi Email đối với báo giá đang ở trạng thái `pending\_approval` hoặc `rejected`.



\---



\## 4. Database Schema (Core Tables)



\### 4.1. `users`

\- `id`, `name`, `email`, `password`, `phone`, `max\_discount\_percent` (decimal, mặc định `5.00`), `is\_active` (boolean), `timestamps`.



\### 4.2. `customers` (Hồ sơ xưởng may / Doanh nghiệp)

\- `id`, `company\_name`, `tax\_code` (nullable), `address`, `factory\_scale` (string, vd: "50-100 máy"), `contact\_person`, `contact\_phone`, `contact\_email` (nullable).

\- `type` (enum: `new`, `potential`, `loyal`).

\- `assigned\_to` (FK -> `users.id`, nullable).

\- `timestamps`, `softDeletes`.



\### 4.3. `customer\_activities` (Lịch sử tương tác \& Nhắc lịch)

\- `id`, `customer\_id` (FK -> `customers.id`), `user\_id` (FK -> `users.id`).

\- `activity\_type` (enum: `call`, `zalo`, `meeting`, `email`, `site\_survey`).

\- `notes` (text).

\- `next\_follow\_up\_at` (datetime, nullable), `is\_completed` (boolean, default `false`).

\- `timestamps`.



\### 4.4. `products` (Danh mục máy may \& phụ tùng)

\- `id`, `sku` (unique), `name`, `brand` (vd: Juki, Jack, Siruba, Brother), `category` (enum: `machine`, `spare\_part`).

\- `specifications` (text/json - công suất, loại kim, tốc độ...).

\- `list\_price` (decimal 15,2 - giá niêm yết), `floor\_price` (decimal 15,2 - giá sàn tối thiểu).

\- `warranty\_months` (int, default `12`), `is\_active` (boolean).

\- `timestamps`, `softDeletes`.



\### 4.5. `opportunities` (Cơ hội bán hàng / Sales Pipeline)

\- `id`, `code` (unique, vd: `OPP-2026-0001`), `title`, `customer\_id` (FK), `assigned\_to` (FK -> `users.id`).

\- `stage` (enum: `lead`, `survey`, `quoted`, `negotiation`, `won`, `lost`).

\- `expected\_value` (decimal 15,2), `expected\_close\_date` (date, nullable).

\- `lost\_reason` (string, nullable - \*\*bắt buộc nhập\*\* khi `stage = lost`).

\- `timestamps`, `softDeletes`.



\### 4.6. `quotations` (Báo giá nhiều phiên bản)

\- `id`, `opportunity\_id` (FK -> `opportunities.id`), `created\_by` (FK -> `users.id`).

\- `quote\_code` (vd: `BG-2026-0001`), `version` (int, default `1` — tăng dần khi tạo bản mới cho cùng 1 cơ hội).

\- `subtotal` (decimal 15,2), `discount\_percent` (decimal 5,2), `discount\_amount` (decimal 15,2), `vat\_percent` (decimal 5,2, default `8.00` hoặc `10.00`), `total\_amount` (decimal 15,2).

\- `status` (enum: `draft`, `pending\_approval`, `approved`, `rejected`, `sent`, `accepted`, `expired`).

\- `approved\_by` (FK -> `users.id`, nullable), `approved\_at` (datetime, nullable), `rejection\_reason` (text, nullable).

\- `valid\_until` (date - ngày hết hạn báo giá), `terms\_and\_conditions` (text - điều kiện giao hàng, bảo hành).

\- `timestamps`.



\### 4.7. `quotation\_items`

\- `id`, `quotation\_id` (FK -> `quotations.id`, cascade delete), `product\_id` (FK -> `products.id`).

\- `quantity` (int), `unit\_price` (decimal 15,2), `line\_total` (decimal 15,2), `note` (string, nullable).



\### 4.8. `orders` (Đơn hàng chốt từ Báo giá)

\- `id`, `order\_code` (unique, vd: `ORD-2026-0001`), `quotation\_id` (FK -> `quotations.id`, unique), `customer\_id` (FK), `sales\_id` (FK -> `users.id`).

\- `total\_amount` (decimal 15,2), `status` (enum: `confirmed`, `delivering`, `completed`, `cancelled`).

\- `confirmed\_at` (datetime), `timestamps`.



\### 4.9. `sales\_targets` (KPI Doanh số)

\- `id`, `user\_id` (FK -> `users.id`), `year` (int), `month` (int), `target\_amount` (decimal 15,2).

\- Unique index: `(user\_id, year, month)`.



\---



\## 5. Core Business Rules \& Workflows



\### 5.1. Luồng lập Báo giá \& Phê duyệt chiết khấu (Approval Workflow)

1\. Khi Sales tạo hoặc cập nhật Báo giá, hệ thống tự tính `subtotal`, `discount\_amount`, `vat`, `total\_amount` ở phía Backend (không tin tưởng số liệu tính từ Frontend).

2\. \*\*Kiểm tra điều kiện cần duyệt:\*\*

&#x20;  - Nếu `discount\_percent > auth()->user()->max\_discount\_percent` \*\*HOẶC\*\* bất kỳ `quotation\_item.unit\_price < product.floor\_price`:

&#x20;    - Trạng thái báo giá bắt buộc chuyển thành `pending\_approval`.

&#x20;    - Khóa nút \*\*Xuất PDF\*\* và \*\*Gửi Email\*\*.

&#x20;    - Gửi thông báo (Mail/Database Notification) cho `manager`.

&#x20;  - Ngược lại: Báo giá có thể chuyển trực tiếp sang `approved`.

3\. Khi `manager` duyệt (`approved`): Mở khóa xuất PDF/gửi Email và thông báo lại cho Sales. Nếu từ chối (`rejected`): Bắt buộc nhập `rejection\_reason`.

4\. \*\*Tạo phiên bản mới (Versioning):\*\* Khi khách thương lượng lại giá trên báo giá đã gửi (`sent`), Sales bấm "Tạo phiên bản mới" -> Clone toàn bộ dữ liệu sang bản ghi mới với `version = old\_version + 1`, giữ nguyên bản cũ ở chế độ chỉ đọc (Read-only).



\### 5.2. Luồng Chốt đơn (Quotation -> Order)

\- Chỉ được phép chuyển đổi từ báo giá có trạng thái `approved` hoặc `sent`.

\- Thực hiện trong `DB::transaction()`:

&#x20; 1. Tạo bản ghi `orders` mới.

&#x20; 2. Cập nhật `quotation.status = accepted`.

&#x20; 3. Cập nhật `opportunity.stage = won`.



\### 5.3. Automation (Cronjob / Scheduler)

\- Chạy hàng ngày lúc 08:00:

&#x20; - Quét `customer\_activities` có `next\_follow\_up\_at` trong ngày hôm nay và `is\_completed = false` -> Gửi nhắc nhở cho Sales.

&#x20; - Quét `quotations` có `valid\_until < today()` và `status = sent` -> Tự động đổi trạng thái thành `expired`.



\---



\## 6. Architecture \& Coding Guidelines for AI Agent

1\. \*\*Clean Architecture:\*\*

&#x20;  - Không viết logic nghiệp vụ phức tạp trong Controller. Tách sang \*\*Service classes\*\* (vd: `App\\Services\\QuotationService`, `App\\Services\\OrderService`).

&#x20;  - Sử dụng \*\*Form Request\*\* (`App\\Http\\Requests\\\*`) cho toàn bộ Validation.

&#x20;  - Sử dụng \*\*Laravel Policy\*\* (`App\\Policies\\\*`) cho toàn bộ phân quyền.

2\. \*\*Database \& Performance:\*\*

&#x20;  - Luôn dùng \*\*Eager Loading\*\* (`with()`) khi truy vấn danh sách để tránh lỗi N+1 Query.

&#x20;  - Dùng `DB::transaction()` cho mọi thao tác ghi nhiều bảng (tạo báo giá + items, chốt đơn hàng).

&#x20;  - Luôn tạo \*\*Migration\*\* và \*\*Seeder\*\* (dữ liệu mẫu thực tế: máy Juki, Jack, Siruba, tài khoản Admin/Manager/Sales) để dễ test.

3\. \*\*UI/UX:\*\*

&#x20;  - Sử dụng Layout Admin thống nhất (Sidebar trái, Topbar, Flash message thông báo thành công/lỗi).

&#x20;  - Hiển thị Badge màu rõ ràng cho từng trạng thái (`draft`, `pending\_approval`, `approved`, `rejected`, `won`, `lost`).



\---



\## 7. Implementation Roadmap (Execution Order)

AI Agent cần triển khai tuần tự theo từng Phase, hoàn thành và kiểm thử xong Phase trước mới sang Phase sau:



\- \*\*Phase 1: Foundation \& Auth\*\* — Cài đặt Laravel, Spatie Permission, tạo toàn bộ Migrations, Models (kèm Relationships), Seeders (Roles + Users + Sample Products/Customers) và Layout Admin cơ bản.

\- \*\*Phase 2: Master Data \& CRM Core\*\* — CRUD Sản phẩm (Admin), CRUD Khách hàng + Phân quyền theo Sales (Policy) + Lịch sử tương tác (`customer\_activities`).

\- \*\*Phase 3: Sales Pipeline \& Quotation Engine\*\* — CRUD Cơ hội bán hàng, Lập báo giá nhiều phiên bản, Service tính tiền tự động và Luồng phê duyệt chiết khấu cho Manager.

\- \*\*Phase 4: PDF, Mail \& Order Conversion\*\* — Xuất Báo giá PDF (`DomPDF`), gửi Mail qua Queue, chuyển đổi Báo giá thành Đơn hàng (`OrderService`).

\- \*\*Phase 5: KPI, Scheduler \& Dashboard\*\* — Quản lý chỉ tiêu KPI, cài đặt Cronjob nhắc lịch/hết hạn báo giá, xây dựng Dashboard biểu đồ doanh thu \& tỷ lệ chuyển đổi.

