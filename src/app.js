const express = require('express');
const { chromium } = require('playwright');
const { Readability } = require('@mozilla/readability');
const { JSDOM } = require('jsdom');
const TurndownService = require('turndown');

const app = express();
app.use(express.json());

// API Key from environment variable (optional)
const API_KEY = process.env.API_KEY || '';

// Auth middleware
function authMiddleware(req, res, next) {
  // If no API_KEY configured, allow all requests
  if (!API_KEY) {
    return next();
  }
  
  // Check API key from header or query param
  const key = req.headers['x-api-key'] || req.query.key;
  
  if (key === API_KEY) {
    return next();
  }
  
  return res.status(401).json({ error: 'Unauthorized: Invalid or missing API key' });
}

// Apply auth to all routes except health check
app.use((req, res, next) => {
  if (req.path === '/health' || req.path === '/') {
    return next();
  }
  return authMiddleware(req, res, next);
});

// Turndown for HTML to Markdown conversion
const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced'
});

// Browser launch options for serverless
const BROWSER_OPTIONS = {
  headless: true,
  args: [
    '--single-process',
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--no-zygote'
  ]
};

// Helper: create page with common settings
async function createPage(browser, options = {}) {
  const page = await browser.newPage({
    viewport: { width: options.width || 1280, height: options.height || 720 },
    userAgent: options.userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36'
  });
  
  // Set timeout
  page.setDefaultTimeout(options.timeout || 30000);
  
  return page;
}

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'browser-api', version: '1.0.0' });
});

// GET / - API documentation
app.get('/', (req, res) => {
  res.json({
    name: 'Browser API',
    version: '1.0.0',
    description: 'Browser capabilities for AI models',
    endpoints: {
      'GET /screenshot': {
        description: 'Take a screenshot of a webpage',
        params: {
          url: 'string (required) - URL to screenshot',
          width: 'number (optional, default: 1280) - viewport width',
          height: 'number (optional, default: 720) - viewport height',
          fullPage: 'boolean (optional, default: false) - capture full page'
        },
        returns: 'JSON with base64 encoded PNG image'
      },
      'GET /extract': {
        description: 'Extract main content as Markdown',
        params: {
          url: 'string (required) - URL to extract content from'
        },
        returns: 'JSON with title, markdown content, and metadata'
      },
      'GET /html': {
        description: 'Get raw HTML of a webpage',
        params: {
          url: 'string (required) - URL to get HTML from'
        },
        returns: 'JSON with title and HTML content'
      },
      'GET /links': {
        description: 'Extract all links from a webpage',
        params: {
          url: 'string (required) - URL to extract links from'
        },
        returns: 'JSON with array of links (href and text)'
      },
      'POST /evaluate': {
        description: 'Execute JavaScript on a webpage and return result',
        body: {
          url: 'string (required) - URL to load',
          script: 'string (required) - JavaScript to execute'
        },
        returns: 'JSON with script execution result'
      }
    }
  });
});

// GET /screenshot - Take screenshot
app.get('/screenshot', async (req, res) => {
  const { url, width, height, fullPage } = req.query;
  
  if (!url) {
    return res.status(400).json({ error: 'url parameter is required' });
  }

  let browser;
  try {
    browser = await chromium.launch(BROWSER_OPTIONS);
    const page = await createPage(browser, {
      width: parseInt(width) || 1280,
      height: parseInt(height) || 720
    });
    
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    
    const screenshot = await page.screenshot({
      type: 'png',
      fullPage: fullPage === 'true'
    });
    
    const title = await page.title();
    await browser.close();
    
    res.json({
      success: true,
      url,
      title,
      image_base64: screenshot.toString('base64'),
      content_type: 'image/png'
    });
  } catch (error) {
    if (browser) await browser.close();
    res.status(500).json({ error: error.message });
  }
});

// GET /extract - Extract content as Markdown
app.get('/extract', async (req, res) => {
  const { url } = req.query;
  
  if (!url) {
    return res.status(400).json({ error: 'url parameter is required' });
  }

  let browser;
  try {
    browser = await chromium.launch(BROWSER_OPTIONS);
    const page = await createPage(browser);
    
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    
    const title = await page.title();
    const html = await page.content();
    
    // Use Readability to extract main content
    const dom = new JSDOM(html, { url });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();
    
    await browser.close();
    
    if (!article) {
      return res.json({
        success: true,
        url,
        title,
        markdown: '',
        excerpt: '',
        byline: '',
        warning: 'Could not extract article content, page may not have readable content'
      });
    }
    
    // Convert HTML to Markdown
    const markdown = turndown.turndown(article.content);
    
    res.json({
      success: true,
      url,
      title: article.title || title,
      markdown,
      excerpt: article.excerpt || '',
      byline: article.byline || '',
      length: article.length,
      siteName: article.siteName || ''
    });
  } catch (error) {
    if (browser) await browser.close();
    res.status(500).json({ error: error.message });
  }
});

// GET /html - Get raw HTML
app.get('/html', async (req, res) => {
  const { url } = req.query;
  
  if (!url) {
    return res.status(400).json({ error: 'url parameter is required' });
  }

  let browser;
  try {
    browser = await chromium.launch(BROWSER_OPTIONS);
    const page = await createPage(browser);
    
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    
    const title = await page.title();
    const html = await page.content();
    
    await browser.close();
    
    res.json({
      success: true,
      url,
      title,
      html,
      length: html.length
    });
  } catch (error) {
    if (browser) await browser.close();
    res.status(500).json({ error: error.message });
  }
});

// GET /links - Extract all links
app.get('/links', async (req, res) => {
  const { url } = req.query;
  
  if (!url) {
    return res.status(400).json({ error: 'url parameter is required' });
  }

  let browser;
  try {
    browser = await chromium.launch(BROWSER_OPTIONS);
    const page = await createPage(browser);
    
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    
    const title = await page.title();
    
    const links = await page.evaluate(() => {
      const anchors = document.querySelectorAll('a[href]');
      return Array.from(anchors).map(a => ({
        href: a.href,
        text: a.textContent.trim().substring(0, 200)
      })).filter(l => l.href && l.href.startsWith('http'));
    });
    
    await browser.close();
    
    res.json({
      success: true,
      url,
      title,
      links,
      count: links.length
    });
  } catch (error) {
    if (browser) await browser.close();
    res.status(500).json({ error: error.message });
  }
});

// POST /evaluate - Execute JavaScript
app.post('/evaluate', async (req, res) => {
  const { url, script } = req.body;
  
  if (!url || !script) {
    return res.status(400).json({ error: 'url and script are required' });
  }

  let browser;
  try {
    browser = await chromium.launch(BROWSER_OPTIONS);
    const page = await createPage(browser);
    
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    
    const result = await page.evaluate(script);
    
    await browser.close();
    
    res.json({
      success: true,
      url,
      result
    });
  } catch (error) {
    if (browser) await browser.close();
    res.status(500).json({ error: error.message });
  }
});

// Start server
const port = process.env.PORT || 8080;
app.listen(port, () => {
  console.log(`Browser API running on port ${port}`);
  console.log(`Endpoints:`);
  console.log(`  GET  /            - API docs`);
  console.log(`  GET  /health      - Health check`);
  console.log(`  GET  /screenshot  - Take screenshot`);
  console.log(`  GET  /extract     - Extract content as Markdown`);
  console.log(`  GET  /html        - Get raw HTML`);
  console.log(`  GET  /links       - Extract all links`);
  console.log(`  POST /evaluate    - Execute JavaScript`);
});
