# Browser API MCP Server

让 Claude Desktop、Cline 等 MCP 客户端能够使用浏览器功能。

## 安装

```bash
cd mcp-server
npm install
```

## 配置

### Claude Desktop

编辑 `~/Library/Application Support/Claude/claude_desktop_config.json` (Mac) 或 `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "browser-api": {
      "command": "node",
      "args": ["/path/to/browser-api/mcp-server/index.js"],
      "env": {
        "BROWSER_API_URL": "https://your-leapcell-domain.leapcell.dev",
        "BROWSER_API_KEY": "your-secret-key"
      }
    }
  }
}
```

### Cline (VS Code)

在 Cline 设置中添加 MCP Server:

```json
{
  "mcpServers": {
    "browser-api": {
      "command": "node",
      "args": ["/path/to/browser-api/mcp-server/index.js"],
      "env": {
        "BROWSER_API_URL": "https://your-leapcell-domain.leapcell.dev",
        "BROWSER_API_KEY": "your-secret-key"
      }
    }
  }
}
```

## 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `BROWSER_API_URL` | Leapcell 部署地址 | Browser API 服务地址 |
| `BROWSER_API_KEY` | 空 | API 密钥，如果服务端设置了则必须配置 |

## 可用工具

### screenshot

对网页截图，返回 base64 图片。

```
参数:
- url (必需): 目标 URL
- width (可选): 视口宽度，默认 1280
- height (可选): 视口高度，默认 720  
- fullPage (可选): 是否截取完整页面
```

### extract_content

提取网页正文内容为 Markdown。适合阅读文章、文档、博客。

```
参数:
- url (必需): 目标 URL
```

### get_html

获取网页完整 HTML。

```
参数:
- url (必需): 目标 URL
```

### get_links

提取网页所有链接。

```
参数:
- url (必需): 目标 URL
```

### evaluate_js

在网页上执行 JavaScript 并返回结果。

```
参数:
- url (必需): 目标 URL
- script (必需): 要执行的 JavaScript 代码
```

## 使用示例

在 Claude Desktop 或 Cline 中:

```
帮我看一下 https://news.ycombinator.com 的内容

→ Claude 会自动调用 extract_content 工具

帮我截图 https://example.com

→ Claude 会自动调用 screenshot 工具
```

## License

MIT
