# Browser API

为 AI 模型提供浏览器能力的 API 服务。支持截图、内容提取、HTML 获取等功能。

## 功能

- 📸 **截图** - 对网页截图，返回 base64 图片
- 📝 **内容提取** - 提取网页正文，转换为 Markdown
- 🔗 **链接提取** - 获取页面所有链接
- 📄 **HTML 获取** - 获取完整 HTML
- ⚡ **JS 执行** - 在页面执行 JavaScript

## API 端点

### GET /screenshot

截取网页截图

```bash
# 无认证
curl "https://your-domain/screenshot?url=https://example.com"

# 有认证 (通过 Header)
curl -H "X-API-Key: your-secret-key" "https://your-domain/screenshot?url=https://example.com"

# 有认证 (通过 URL 参数)
curl "https://your-domain/screenshot?url=https://example.com&key=your-secret-key"
```

参数:
- `url` (必需) - 目标 URL
- `width` (可选, 默认 1280) - 视口宽度
- `height` (可选, 默认 720) - 视口高度
- `fullPage` (可选, 默认 false) - 是否截取完整页面

返回:
```json
{
  "success": true,
  "url": "https://example.com",
  "title": "Example Domain",
  "image_base64": "iVBORw0KGgo...",
  "content_type": "image/png"
}
```

### GET /extract

提取网页正文内容为 Markdown

```bash
curl "https://your-domain/extract?url=https://example.com/article"
```

参数:
- `url` (必需) - 目标 URL

返回:
```json
{
  "success": true,
  "url": "https://example.com/article",
  "title": "Article Title",
  "markdown": "# Article Title\n\nArticle content...",
  "excerpt": "Brief summary...",
  "byline": "Author Name"
}
```

### GET /html

获取网页完整 HTML

```bash
curl "https://your-domain/html?url=https://example.com"
```

### GET /links

提取网页所有链接

```bash
curl "https://your-domain/links?url=https://example.com"
```

### POST /evaluate

在网页执行 JavaScript

```bash
curl -X POST "https://your-domain/evaluate" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com", "script": "document.title"}'
```

## 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `API_KEY` | 空 | API 密钥，设置后需要认证才能调用 |
| `PORT` | 8080 | 监听端口 |

## 本地运行

```bash
# 安装依赖
npm install
npx playwright install --with-deps chromium

# 启动服务（无认证）
npm start

# 启动服务（需要认证）
API_KEY=your-secret-key npm start
```

服务运行在 http://localhost:8080

## 部署到 Leapcell

1. Fork 或上传到 GitHub
2. 在 Leapcell 连接 GitHub 仓库
3. 自动部署

配置文件 `leapcell.yaml` 已包含所需设置。

## 与 AI 模型配合使用

### 方式 1: MCP Server

配合 MCP Server 使用，让 Claude/Grok 等模型能直接调用浏览器功能。

### 方式 2: Function Calling

定义 function schema，通过 function calling 调用。

### 方式 3: 提示词约定

让模型输出特定格式，客户端解析后调用 API。

## License

MIT
