import express from 'express';
import cors from 'cors';
import { ManagedIdentityCredential, ClientSecretCredential } from '@azure/identity';
import { AzureOpenAI } from 'openai';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PROXY_PORT || 3001;

// Support multiple allowed frontend origins (comma-separated), with sensible defaults
const allowedOrigins = (process.env.FRONTEND_URLS
  || process.env.FRONTEND_URL
  || 'http://localhost:5173,http://localhost:4173')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

// Enable CORS for your frontend(s)
app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true
}));

app.use(express.json());

// Azure AD token acquisition for Kusto/Fabric
const KUSTO_SCOPE = 'https://kusto.kusto.windows.net/.default';

function createCredential() {
  const tenantId = process.env.AZURE_TENANT_ID;
  const clientId = process.env.AZURE_CLIENT_ID;
  const clientSecret = process.env.AZURE_CLIENT_SECRET;

  if (tenantId && clientId && clientSecret) {
    console.log('🔑 Using ClientSecretCredential for local development');
    return new ClientSecretCredential(tenantId, clientId, clientSecret);
  }
  
  if (clientId) {
    console.log('🔑 Using ManagedIdentityCredential for Azure hosting');
    return new ManagedIdentityCredential(clientId);
  }
  
  throw new Error('Missing Azure AD configuration. Set AZURE_TENANT_ID, AZURE_CLIENT_ID, and AZURE_CLIENT_SECRET for local development.');
}

const credential = createCredential();

let cachedToken = { token: '', expiresOn: 0 };
async function getBearerToken() {
  const now = Date.now();
  if (cachedToken.token && now < cachedToken.expiresOn - 60_000) {
    return cachedToken.token;
  }
  const token = await credential.getToken(KUSTO_SCOPE);
  if (!token) {
    throw new Error('Failed to acquire Azure AD token for Kusto');
  }
  cachedToken = {
    token: token.token,
    expiresOn: token.expiresOnTimestamp,
  };
  return cachedToken.token;
}

// Azure OpenAI client setup
function createOpenAIClient() {
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const apiKey = process.env.AZURE_OPENAI_API_KEY;
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION;

  if (!endpoint || !apiKey) {
    console.warn('⚠️ Azure OpenAI not configured - chat will use fallback responses');
    return null;
  }
  
  console.log('🤖 Setting up Azure OpenAI client');
  return new AzureOpenAI({
    endpoint,
    apiKey,
    apiVersion,
  });
}

const openAIClient = createOpenAIClient();
const deploymentName = process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4o';

// Proxy endpoint for Fabric Event House queries
app.post('/api/fabric/query', async (req, res) => {
  try {
    const { query, endpoint, database } = req.body;
    
    console.log('📊 Proxying Fabric query:', query);
    if (!endpoint || !database || !query) {
      return res.status(400).json({ error: 'Missing required fields: endpoint, database, query' });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    const bearer = await getBearerToken();

    const response = await fetch(`${endpoint}/v1/rest/query`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${bearer}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        db: database,
        csl: query
      }),
      signal: controller.signal
    }).finally(() => clearTimeout(timeout));
    // Read body as text and attempt to parse JSON safely
    const raw = await response.text();
    let data = raw;
    try {
      if (raw) data = JSON.parse(raw);
    } catch {
      // keep raw text
    }

    if (!response.ok) {
      console.error('❌ Fabric API Error:', response.status, response.statusText, raw?.slice(0, 500));
      return res.status(response.status).json({
        status: response.status,
        statusText: response.statusText,
        error: data,
      });
    }

    console.log('✅ Fabric query successful', response.status);
    if (typeof data === 'string') {
      // Upstream returned non-JSON; wrap into JSON for client
      return res.json({ message: data });
    }
    res.json(data);
    
  } catch (error) {
    console.error('❌ Proxy Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Chat endpoint using Azure OpenAI GPT-4o
app.post('/api/chat', async (req, res) => {
  try {
    const { message, salesData } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // If Azure OpenAI is not configured, return a fallback response
    if (!openAIClient) {
      const fallbackResponse = generateFallbackResponse(message, salesData);
      return res.json({ 
        response: fallbackResponse,
        source: 'fallback' 
      });
    }

    console.log('🤖 Processing chat request with GPT-4o');

    // Prepare sales data context for GPT
    const salesContext = salesData ? `
Current Sales Data Context:
- Total sales: ${salesData.length}
- Recent sales: ${JSON.stringify(salesData.slice(0, 5), null, 2)}
` : 'No sales data available.';

    const systemPrompt = `You are an AI sales analytics assistant for Hornbach, a German home improvement retailer. 
Analyze the real-time sales data and provide clear, actionable insights.

${salesContext}

FORMATTING GUIDELINES:
- Keep responses concise and scannable (max 300 words)
- Use bullet points for lists
- Bold important numbers and insights
- Use German currency format (€)
- Structure with clear sections when needed
- Be specific with data but avoid overwhelming detail

RESPONSE STYLE:
- Professional but conversational
- Focus on actionable business insights
- Highlight trends, patterns, and opportunities
- Always base analysis on the actual data provided`;

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: message }
    ];

    const response = await openAIClient.chat.completions.create({
      model: deploymentName,
      messages,
      max_tokens: 350,
      temperature: 0.7,
    });

    const aiResponse = response.choices[0]?.message?.content || 'Sorry, I could not process your request.';
    
    console.log('✅ GPT-4o response generated');
    res.json({ 
      response: aiResponse,
      source: 'azure-openai' 
    });

  } catch (error) {
    console.error('❌ Chat API Error:', error);
    
    // Fallback to basic response on error
    const fallbackResponse = generateFallbackResponse(req.body.message, req.body.salesData);
    res.json({ 
      response: fallbackResponse,
      source: 'fallback-error',
      error: error.message 
    });
  }
});

// Fallback response generator for when Azure OpenAI is unavailable
function generateFallbackResponse(message, salesData) {
  const lowerMessage = message.toLowerCase();
  const totalSales = salesData?.length || 0;
  const totalRevenue = salesData?.reduce((sum, sale) => sum + sale.total, 0) || 0;
  
  if (lowerMessage.includes('revenue') || lowerMessage.includes('umsatz')) {
    return `Current revenue analysis: €${totalRevenue.toLocaleString('de-DE', { minimumFractionDigits: 2 })} from ${totalSales} sales. (Note: Azure AI is not configured - using basic analysis)`;
  }
  
  if (lowerMessage.includes('sales') || lowerMessage.includes('verkauf')) {
    return `Sales overview: ${totalSales} total transactions recorded. (Note: Azure AI is not configured - using basic analysis)`;
  }
  
  return `I can help analyze your sales data. Current stats: ${totalSales} sales, €${totalRevenue.toFixed(2)} revenue. (Note: Azure AI is not configured - using basic responses)`;
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Fabric proxy server running',
    features: {
      fabric: 'enabled',
      azureOpenAI: openAIClient ? 'enabled' : 'disabled'
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Fabric proxy server running on http://localhost:${PORT}`);
  console.log(`📡 Ready to proxy requests to Fabric Event House`);
  console.log(`🌐 CORS enabled for origins:`);
  allowedOrigins.forEach(o => console.log(`   - ${o}`));
});
