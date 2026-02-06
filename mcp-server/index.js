#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

// Browser API base URL - change this to your Leapcell deployment URL
const BROWSER_API_URL = process.env.BROWSER_API_URL || 'https://browser-api-c21xdx8563-b6nq2wlj.leapcell.dev';

// API Key for authentication (optional)
const API_KEY = process.env.BROWSER_API_KEY || '';

// Helper to add auth header
function getHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (API_KEY) {
    headers['X-API-Key'] = API_KEY;
  }
  return headers;
}

// Create MCP server
const server = new Server(
  {
    name: 'browser-api-mcp',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'screenshot',
        description: 'Take a screenshot of a webpage. Returns base64 encoded PNG image.',
        inputSchema: {
          type: 'object',
          properties: {
            url: {
              type: 'string',
              description: 'The URL of the webpage to screenshot',
            },
            width: {
              type: 'number',
              description: 'Viewport width in pixels (default: 1280)',
            },
            height: {
              type: 'number',
              description: 'Viewport height in pixels (default: 720)',
            },
            fullPage: {
              type: 'boolean',
              description: 'Whether to capture the full page (default: false)',
            },
          },
          required: ['url'],
        },
      },
      {
        name: 'extract_content',
        description: 'Extract the main content of a webpage as clean Markdown. Best for reading articles, documentation, blog posts.',
        inputSchema: {
          type: 'object',
          properties: {
            url: {
              type: 'string',
              description: 'The URL of the webpage to extract content from',
            },
          },
          required: ['url'],
        },
      },
      {
        name: 'get_html',
        description: 'Get the full HTML content of a webpage.',
        inputSchema: {
          type: 'object',
          properties: {
            url: {
              type: 'string',
              description: 'The URL of the webpage to get HTML from',
            },
          },
          required: ['url'],
        },
      },
      {
        name: 'get_links',
        description: 'Extract all links from a webpage.',
        inputSchema: {
          type: 'object',
          properties: {
            url: {
              type: 'string',
              description: 'The URL of the webpage to extract links from',
            },
          },
          required: ['url'],
        },
      },
      {
        name: 'evaluate_js',
        description: 'Execute JavaScript code on a webpage and return the result.',
        inputSchema: {
          type: 'object',
          properties: {
            url: {
              type: 'string',
              description: 'The URL of the webpage to execute JavaScript on',
            },
            script: {
              type: 'string',
              description: 'The JavaScript code to execute',
            },
          },
          required: ['url', 'script'],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result;

    switch (name) {
      case 'screenshot': {
        const params = new URLSearchParams({ url: args.url });
        if (args.width) params.append('width', args.width.toString());
        if (args.height) params.append('height', args.height.toString());
        if (args.fullPage) params.append('fullPage', 'true');
        
        const response = await fetch(`${BROWSER_API_URL}/screenshot?${params}`, { headers: getHeaders() });
        result = await response.json();
        
        if (result.success) {
          return {
            content: [
              {
                type: 'text',
                text: `Screenshot of ${result.url}\nTitle: ${result.title}`,
              },
              {
                type: 'image',
                data: result.image_base64,
                mimeType: 'image/png',
              },
            ],
          };
        }
        break;
      }

      case 'extract_content': {
        const response = await fetch(`${BROWSER_API_URL}/extract?url=${encodeURIComponent(args.url)}`, { headers: getHeaders() });
        result = await response.json();
        
        if (result.success) {
          return {
            content: [
              {
                type: 'text',
                text: `# ${result.title}\n\n${result.markdown}\n\n---\nSource: ${result.url}${result.byline ? `\nAuthor: ${result.byline}` : ''}`,
              },
            ],
          };
        }
        break;
      }

      case 'get_html': {
        const response = await fetch(`${BROWSER_API_URL}/html?url=${encodeURIComponent(args.url)}`, { headers: getHeaders() });
        result = await response.json();
        
        if (result.success) {
          // Truncate HTML if too long
          const html = result.html.length > 50000 
            ? result.html.substring(0, 50000) + '\n... (truncated)' 
            : result.html;
          return {
            content: [
              {
                type: 'text',
                text: `HTML of ${result.url} (${result.length} chars):\n\n${html}`,
              },
            ],
          };
        }
        break;
      }

      case 'get_links': {
        const response = await fetch(`${BROWSER_API_URL}/links?url=${encodeURIComponent(args.url)}`, { headers: getHeaders() });
        result = await response.json();
        
        if (result.success) {
          const linksText = result.links
            .slice(0, 100) // Limit to 100 links
            .map(l => `- [${l.text || 'No text'}](${l.href})`)
            .join('\n');
          return {
            content: [
              {
                type: 'text',
                text: `Links from ${result.url} (${result.count} total):\n\n${linksText}`,
              },
            ],
          };
        }
        break;
      }

      case 'evaluate_js': {
        const response = await fetch(`${BROWSER_API_URL}/evaluate`, {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({ url: args.url, script: args.script }),
        });
        result = await response.json();
        
        if (result.success) {
          return {
            content: [
              {
                type: 'text',
                text: `JavaScript execution result on ${result.url}:\n\n${JSON.stringify(result.result, null, 2)}`,
              },
            ],
          };
        }
        break;
      }

      default:
        return {
          content: [{ type: 'text', text: `Unknown tool: ${name}` }],
          isError: true,
        };
    }

    // Handle error response
    return {
      content: [{ type: 'text', text: `Error: ${result?.error || 'Unknown error'}` }],
      isError: true,
    };

  } catch (error) {
    return {
      content: [{ type: 'text', text: `Error: ${error.message}` }],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Browser API MCP Server running');
  console.error(`Using API URL: ${BROWSER_API_URL}`);
}

main().catch(console.error);
