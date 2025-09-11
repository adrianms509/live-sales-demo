import { AzureOpenAI } from 'openai';
import { config } from '../config/index.js';

class OpenAIService {
  constructor() {
    this.client = this.createClient();
  }

  createClient() {
    const { endpoint, apiKey, apiVersion } = config.openai;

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

  async generateResponse(message, salesData) {
    if (!message) {
      throw new Error('Message is required');
    }

    // Use fallback if client not configured
    if (!this.client) {
      return {
        response: this.generateFallbackResponse(message, salesData),
        source: 'fallback'
      };
    }

    console.log('🤖 Processing chat request with GPT-4o');

    try {
      const salesContext = this.buildSalesContext(salesData);
      const systemPrompt = this.buildSystemPrompt(salesContext);

      const messages = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message }
      ];

      const response = await this.client.chat.completions.create({
        model: config.openai.deploymentName,
        messages,
        max_tokens: 350,
        temperature: 0.7,
      });

      const aiResponse = response.choices[0]?.message?.content || 'Sorry, I could not process your request.';
      
      console.log('✅ GPT-4o response generated');
      return { 
        response: aiResponse,
        source: 'azure-openai' 
      };

    } catch (error) {
      console.error('❌ OpenAI API Error:', error);
      
      // Fallback on error
      return {
        response: this.generateFallbackResponse(message, salesData),
        source: 'fallback-error',
        error: error.message
      };
    }
  }

  buildSalesContext(salesData) {
    if (!salesData || !Array.isArray(salesData) || salesData.length === 0) {
      return 'No sales data available.';
    }

    return `
Current Sales Data Context:
- Total sales: ${salesData.length}
- Recent sales: ${JSON.stringify(salesData.slice(0, 5), null, 2)}`;
  }

  buildSystemPrompt(salesContext) {
    return `You are an AI sales analytics assistant for Hornbach, a German home improvement retailer. 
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
  }

  generateFallbackResponse(message, salesData) {
    const lowerMessage = message.toLowerCase();
    const totalSales = salesData?.length || 0;
    const totalRevenue = salesData?.reduce((sum, sale) => sum + (sale.total || 0), 0) || 0;
    
    if (lowerMessage.includes('revenue') || lowerMessage.includes('umsatz')) {
      return `Current revenue analysis: €${totalRevenue.toLocaleString('de-DE', { minimumFractionDigits: 2 })} from ${totalSales} sales. (Note: Azure AI is not configured - using basic analysis)`;
    }
    
    if (lowerMessage.includes('sales') || lowerMessage.includes('verkauf')) {
      return `Sales overview: ${totalSales} total transactions recorded. (Note: Azure AI is not configured - using basic analysis)`;
    }
    
    return `I can help analyze your sales data. Current stats: ${totalSales} sales, €${totalRevenue.toFixed(2)} revenue. (Note: Azure AI is not configured - using basic responses)`;
  }

  isConfigured() {
    return this.client !== null;
  }
}

export const openaiService = new OpenAIService();
