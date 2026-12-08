# Bố cục repository cho một Claude Code skill

> Phạm vi: cách chọn giữa skill độc lập trong project, skill cá nhân và một plugin repository chỉ chứa một skill. Đây là ghi chú nghiên cứu, không tạo hoặc cài skill trong repository này. **Quy tắc** dưới đây là điều tài liệu chính thức yêu cầu; **quy ước** là lựa chọn thực tế để chia sẻ và bảo trì.

## Kết luận ngắn

Nếu skill chỉ phục vụ repository này, bố cục nhỏ nhất là:

```text
repo/
└── .claude/
    └── skills/
        └── rust-layout-review/
            └── SKILL.md
```

Claude Code nạp skill project từ `.claude/skills/<skill-name>/SKILL.md`; nên commit thư mục này khi skill cần chia sẻ với nhóm ([Skills — choose where skills load](https://code.claude.com/docs/en/skills.md#choose-where-skills-load)).

Nếu skill chỉ dành cho một người trên máy, đặt cùng cấu trúc dưới `~/.claude/skills/`. Nếu muốn chia sẻ, cài ở nhiều project hoặc phát hành phiên bản, dùng một plugin repository riêng:

```text
rust-layout-review-plugin/
├── .claude-plugin/
│   └── plugin.json
├── skills/
│   └── rust-layout-review/
│       ├── SKILL.md
│       ├── references/
│       │   └── review-checklist.md
│       └── examples/
│           └── expected-layout.md
├── README.md       # quy ước phân phối, không phải file bắt buộc của plugin
└── LICENSE         # quy ước pháp lý khi chia sẻ
```

Plugin là lựa chọn đóng gói, không phải yêu cầu để có skill: skills hoạt động độc lập trong project hoặc thư mục home ([Plugins overview — decide whether you need a plugin](https://code.claude.com/docs/en/plugins/overview.md#decide-whether-you-need-a-plugin)). Marketplace là catalog tùy chọn, không phải thành phần bắt buộc của một plugin ([Plugins overview — get plugins from a marketplace](https://code.claude.com/docs/en/plugins/overview.md#get-plugins-from-a-marketplace)).

## 1. Ba nơi đặt skill

| Mục tiêu | Đường dẫn | Phạm vi và cách gọi |
| --- | --- | --- |
| Một repository | `.claude/skills/rust-layout-review/SKILL.md` | Các session trong repository; gọi `/rust-layout-review` mặc định |
| Một người, mọi project trên máy | `~/.claude/skills/rust-layout-review/SKILL.md` | Mọi project trên máy đó; gọi `/rust-layout-review` |
| Phân phối như plugin | `rust-layout-review-plugin/skills/rust-layout-review/SKILL.md` và `.claude-plugin/plugin.json` | Khi plugin được nạp; gọi `/rust-layout-review-plugin:rust-layout-review` |

Các phạm vi enterprise, nested subdirectory và `--add-dir` cũng tồn tại, nhưng không cần cho một skill project thông thường ([Skills — choose where skills load](https://code.claude.com/docs/en/skills.md#choose-where-skills-load), [Skills — monorepos and subdirectories](https://code.claude.com/docs/en/skills.md#load-skills-in-monorepos-and-subdirectories)).

Đây là **quy tắc đường dẫn của Claude Code**, không phải quy tắc của Git hay của Rust. Tên lệnh skill độc lập mặc định lấy từ tên thư mục; frontmatter `name` có thể ghi đè tên lệnh ([Skills — create your first skill](https://code.claude.com/docs/en/skills.md#create-your-first-skill)).

## 2. `SKILL.md` tối thiểu

`SKILL.md` là file bắt buộc của skill; YAML frontmatter **không bắt buộc** trong Claude Code. Nếu có frontmatter, nó phải bắt đầu ở dòng đầu tiên, nằm giữa hai dòng `---`, rồi đến Markdown instructions. Claude Code ghi `description` là field được khuyến nghị và các field trong frontmatter là tùy chọn; nếu không có frontmatter, nội dung Markdown vẫn là skill content nhưng không cấu hình được các field như `disable-model-invocation`, `context`, `allowed-tools` hoặc `paths` ([Skills — frontmatter reference](https://code.claude.com/docs/en/skills.md#frontmatter-reference)). Mẫu được khuyến nghị:

```markdown
---
name: rust-layout-review
description: Reviews a Rust web service repository layout and flags misplaced boundaries. Use when reviewing Cargo package, module, or crate organization.
---

## Review

1. Inspect the existing repository layout before proposing changes.
2. Distinguish Cargo rules from repository conventions.
3. Report only findings supported by the files and official Cargo documentation.
```

`description` vừa mô tả skill làm gì vừa giúp Claude quyết định khi nào tự dùng skill; nên nêu trigger cụ thể, không viết mô tả mơ hồ ([Skills — control who invokes a skill](https://code.claude.com/docs/en/skills.md#control-who-invokes-a-skill)). `name` và `description` là field Claude Code hỗ trợ; Agent Skills specification **yêu cầu** cả hai trong frontmatter portable, giới hạn `name` ở 1–64 ký tự chữ thường/số/dấu gạch nối và `description` ở 1–1024 ký tự ([Agent Skills specification](https://agentskills.io/specification)). Vì vậy cần phân biệt: Claude Code cho phép bỏ frontmatter, còn skill muốn tương thích Agent Skills clients nên có frontmatter với `name` và `description`. Khi nhắm riêng Claude Code, vẫn nên dùng tên thư mục chữ thường với dấu gạch nối để tránh khác biệt giữa client.

Một số field Claude Code hữu ích nhưng không cần thêm nếu chưa có nhu cầu:

```yaml
---
name: rust-layout-review
description: Reviews Rust repository layout. Use when assessing Cargo modules or crate boundaries.
argument-hint: "[path]"
# disable-model-invocation: true
# user-invocable: true
# allowed-tools: Read Grep Glob
---
```

- `disable-model-invocation: true` tắt việc Claude tự gọi skill; người dùng vẫn có thể gọi bằng `/rust-layout-review`.
- `user-invocable: false` ẩn skill khỏi việc gọi trực tiếp của người dùng nhưng vẫn cho phép Claude gọi.
- `allowed-tools` tạm thời cấp phép các tool đã liệt kê sau khi skill được gọi; đây là quyền thực thi, không chỉ là mô tả.

Chỉ chọn `disable-model-invocation` cho quy trình cần người dùng chủ động kích hoạt, đặc biệt khi có side effect. Quyền trong frontmatter không thay thế chính sách permission của Claude Code; plugin hoặc skill có thể chạy tool với quyền của người dùng, nên cần review lệnh và đường dẫn trước khi phân phối ([Plugins overview — permissions](https://code.claude.com/docs/en/plugins/overview.md#what-an-enabled-plugin-adds-to-your-sessions), [Plugins security](https://code.claude.com/docs/en/plugins/security.md)).

## 3. Khi skill cần file phụ trợ

Giữ `SKILL.md` là đường đi chính, rồi đặt tài liệu chỉ dùng ở một số nhánh cạnh nó:

```text
rust-layout-review/
├── SKILL.md
├── references/
│   ├── cargo-layout.md
│   └── review-checklist.md
├── examples/
│   └── rust-service-tree.md
└── scripts/
    └── inspect-layout.sh
```

Claude Code hỗ trợ reference documents, examples và executable scripts; các file này **không tự động nạp mỗi lần gọi**. `SKILL.md` phải trỏ rõ đến chúng, chẳng hạn `[Checklist](references/review-checklist.md)`, để Claude biết lúc nào cần đọc. Tài liệu chính thức khuyến nghị giữ `SKILL.md` dưới khoảng 500 dòng khi có thể ([Skills — add supporting files](https://code.claude.com/docs/en/skills.md#add-supporting-files)). Agent Skills specification mô tả cùng mô hình `scripts/`, `references/` và `assets/` là thư mục tùy chọn ([Agent Skills specification — directory structure](https://agentskills.io/specification#directory-structure)).

Đây là **quy ước progressive disclosure**, không phải bắt buộc phải có đúng các thư mục `references/` hay `examples/`. Không tạo file phụ trợ chỉ để làm đẹp cây thư mục; thêm chúng khi nội dung đủ lớn, có nhánh sử dụng riêng hoặc cần tái sử dụng.

## 4. Plugin repository chỉ chứa một skill

Plugin nhỏ nhất có một skill; manifest là **tùy chọn** khi plugin chỉ dùng layout mặc định. Nếu có `.claude-plugin/plugin.json`, `name` là field duy nhất bắt buộc trong manifest; không có manifest, Claude Code vẫn nạp component ở standard layout và lấy tên plugin từ marketplace entry hoặc tên thư mục khi dùng `--plugin-dir` ([Plugin manifest reference — manifest file](https://code.claude.com/docs/en/plugins/manifest-reference.md#manifest-file), [standard layout](https://code.claude.com/docs/en/plugins/manifest-reference.md#standard-layout)). Có manifest sẽ hữu ích khi cần metadata, component ngoài thư mục mặc định, `userConfig` hoặc khai báo inline.

Bố cục plugin **có manifest** minh họa dưới đây:

```text
rust-layout-review-plugin/
├── .claude-plugin/
│   └── plugin.json
└── skills/
    └── rust-layout-review/
        └── SKILL.md
```

Manifest tối thiểu:

```json
{
  "name": "rust-layout-review-plugin",
  "description": "Reviews Rust web service repository layout",
  "version": "0.1.0"
}
```

Nếu dùng manifest, `plugin.json` phải nằm trực tiếp trong `.claude-plugin/`; các component như `skills/` nằm ở plugin root, không nằm bên trong `.claude-plugin/`. `name` là field duy nhất bắt buộc của manifest; `description`, `version` và `author` là metadata được hỗ trợ ([Plugin manifest reference — fields](https://code.claude.com/docs/en/plugins/manifest-reference.md#fields)).

Skill trong plugin được prefix bằng tên plugin để tránh xung đột: `/rust-layout-review-plugin:rust-layout-review`. Nếu dùng root `SKILL.md` trong plugin được scaffold ở `~/.claude/skills/`, cách gọi có thể là `/rust-layout-review-plugin`; không trộn hai bố cục này khi thiết kế plugin repository thông thường ([Plugins — name the plugin’s skills](https://code.claude.com/docs/en/plugins/create.md#name-the-plugins-skills)).

Không đặt `skills/` bên trong `.claude-plugin/`: đó là lỗi layout khiến skill không được nạp ([Plugins — plugin loads but skills are missing](https://code.claude.com/docs/en/plugins/troubleshooting.md#plugin-loads-but-its-skills-are-missing)).

## 5. Gọi thủ công, tự động và nạp plugin

Gọi trực tiếp bằng command ở đầu message:

```text
/rust-layout-review
```

Claude có thể tự gọi skill khi yêu cầu của người dùng khớp `description`. Việc viết tên skill sau một đoạn văn bình thường chỉ cấp quyền cho Claude dùng skill, không tự gọi ngay ([Skills — where you write the skill’s name](https://code.claude.com/docs/en/skills.md#where-you-write-the-skills-name)).

Trong giai đoạn phát triển plugin, có thể nạp trực tiếp một plugin directory cho một session bằng:

```bash
claude --plugin-dir ./rust-layout-review-plugin
```

Sau đó gọi:

```text
/rust-layout-review-plugin:rust-layout-review
```

Đây là lệnh được tài liệu dùng để phát triển plugin không qua marketplace; ghi nhận cách nạp này không có nghĩa đã chạy kiểm thử trong repository này ([Plugins — develop without a marketplace](https://code.claude.com/docs/en/plugins/create.md#develop-without-a-marketplace)).

## 6. README, license và marketplace

- **README.md:** quy ước nên có khi repository plugin được chia sẻ, để nêu mục đích, phạm vi, cách nạp, command name và giới hạn; Claude Code không yêu cầu README để load plugin.
- **LICENSE:** quy ước cần chốt khi phân phối cho người khác. Agent Skills specification coi `license` trong frontmatter là tùy chọn và cho phép trỏ đến file license đi kèm ([Agent Skills specification — license](https://agentskills.io/specification#license-field)). Chọn một license thực tế và thêm file tương ứng; không tự suy ra quyền sử dụng từ việc source code công khai.
- **Marketplace:** chỉ cần khi muốn catalog, cài đặt theo tên và nhận cập nhật. Có thể gửi trực tiếp directory hoặc `.zip`, hoặc tự lập marketplace; marketplace là catalog chứa `marketplace.json`, không phải plugin bắt buộc ([Plugins — share your plugin](https://code.claude.com/docs/en/plugins/create.md#share-your-plugin), [Plugins overview — marketplace](https://code.claude.com/docs/en/plugins/overview.md#get-plugins-from-a-marketplace)).

Bản mẫu chính thức của Anthropic cho thấy manifest ở [`plugins/example-plugin/.claude-plugin/plugin.json`](https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/plugins/example-plugin/.claude-plugin/plugin.json) và một skill ở [`plugins/example-plugin/skills/example-skill/SKILL.md`](https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/plugins/example-plugin/skills/example-skill/SKILL.md). Đây là ví dụ layout tham khảo, không phải yêu cầu phải sao chép toàn bộ component của example plugin.

## 7. Kiểm tra thực tế trước khi chia sẻ

Kiểm tra tĩnh plugin bằng lệnh tài liệu chính thức:

```bash
claude plugin validate ./rust-layout-review-plugin
```

Lệnh này kiểm tra manifest và frontmatter của skill; `--strict` khiến warning làm validation thất bại ([Plugins — test and debug](https://code.claude.com/docs/en/plugins/create.md#test-and-debug)). Sau đó, trong một session riêng, nạp bằng `--plugin-dir`, kiểm tra command prefix và dùng `/reload-plugins` sau khi sửa file. Có thể xem trạng thái bằng `/plugin` hoặc `claude plugin list` theo cùng hướng dẫn.

Đối với skill project không có manifest, kiểm tra thủ công các điều kiện sau:

1. File đúng là `.claude/skills/<name>/SKILL.md`; nếu dùng frontmatter thì frontmatter bắt đầu ở dòng đầu tiên.
2. Nếu dùng frontmatter, YAML parse được và có `description` mô tả hành vi cùng trigger; nếu bỏ frontmatter, kiểm tra Markdown content vẫn tự đủ nghĩa.
3. Các link tới `references/`, `examples/` hoặc `scripts/` tồn tại và được chỉ dẫn trong `SKILL.md`.
4. Không đặt secret, token hoặc command có side effect ngoài phạm vi skill.
5. Gọi `/reload-skills` nếu skill mới không xuất hiện trong session đang mở ([Skills — edit a skill during a session](https://code.claude.com/docs/en/skills.md#edit-a-skill-during-a-session)).

Các bước trên là quy trình xác minh cấu trúc và loader theo tài liệu; không phải bằng chứng rằng nội dung skill hướng dẫn đúng trong mọi prompt. Cần đánh giá behavior riêng nếu skill được phân phối rộng.

## Nguồn và giới hạn

- [Claude Code Skills](https://code.claude.com/docs/en/skills.md)
- [Claude Code Plugins overview](https://code.claude.com/docs/en/plugins/overview.md)
- [Create a Claude Code plugin](https://code.claude.com/docs/en/plugins/create.md)
- [Agent Skills specification](https://agentskills.io/specification)
- [Anthropic official plugin sample manifest](https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/plugins/example-plugin/.claude-plugin/plugin.json)
- [Anthropic official plugin sample skill](https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/plugins/example-plugin/skills/example-skill/SKILL.md)

Context7 được gọi trước với tài liệu Claude Code (`/anthropics/claude-code`), sau đó các claim về đường dẫn, frontmatter, plugin và invocation được đối chiếu bằng tài liệu chính thức `code.claude.com`, Agent Skills specification và sample chính thức của Anthropic. Không chạy Claude Code CLI, không cài plugin và không thực hiện runtime test trong repository này.
