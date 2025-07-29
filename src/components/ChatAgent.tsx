import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, Send, Bot, User } from '@phosphor-icons/react';
import { Sale } from '@/lib/types';
import { formatTime } from '@/lib/utils';

interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date | string; // Allow both Date and string to handle serialization
}

interface ChatAgentProps {
  sales: Sale[];
}

export function ChatAgent({ sales }: ChatAgentProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      type: 'assistant',
      content: 'Hello! I can help you analyze your live sales data. Ask me about trends, top products, revenue, or other insights.',
      timestamp: new Date().toISOString()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const analyzeSalesData = (question: string): string => {
    const lowerQuestion = question.toLowerCase();
    
    // Calculate metrics
    const totalRevenue = sales.reduce((sum, sale) => sum + sale.total, 0);
    const totalUnits = sales.reduce((sum, sale) => sum + sale.quantity, 0);
    
    const productSales = sales.reduce((acc, sale) => {
      acc[sale.product] = (acc[sale.product] || 0) + sale.total;
      return acc;
    }, {} as Record<string, number>);
    
    const storeSales = sales.reduce((acc, sale) => {
      acc[sale.store] = (acc[sale.store] || 0) + sale.total;
      return acc;
    }, {} as Record<string, number>);
    
    const categorySales = sales.reduce((acc, sale) => {
      acc[sale.category] = (acc[sale.category] || 0) + sale.total;
      return acc;
    }, {} as Record<string, number>);

    const topProducts = Object.entries(productSales)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
    
    const topStores = Object.entries(storeSales)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3);

    const topCategories = Object.entries(categorySales)
      .sort(([,a], [,b]) => b - a);

    // Answer based on question patterns
    if (lowerQuestion.includes('umsatz') || lowerQuestion.includes('revenue') || lowerQuestion.includes('verkauf') || lowerQuestion.includes('sales')) {
      return `Current total revenue is €${totalRevenue.toFixed(2)} from ${sales.length} sales (${totalUnits} items sold). Average order value is €${(totalRevenue / sales.length || 0).toFixed(2)}.`;
    }
    
    if (lowerQuestion.includes('top') || lowerQuestion.includes('best') || lowerQuestion.includes('erfolg')) {
      return `Top Products by Revenue:\n${topProducts.map(([product, revenue], i) => 
        `${i + 1}. ${product}: €${revenue.toFixed(2)}`
      ).join('\n')}\n\nTop Stores:\n${topStores.map(([store, revenue], i) => 
        `${i + 1}. ${store}: €${revenue.toFixed(2)}`
      ).join('\n')}`;
    }
    
    if (lowerQuestion.includes('kategorie') || lowerQuestion.includes('category')) {
      return `Revenue by Categories:\n${topCategories.map(([category, revenue]) => 
        `• ${category}: €${revenue.toFixed(2)} (${((revenue / totalRevenue) * 100).toFixed(1)}%)`
      ).join('\n')}`;
    }
    
    if (lowerQuestion.includes('trend') || lowerQuestion.includes('entwicklung')) {
      const recentSales = sales.slice(0, 10);
      const olderSales = sales.slice(10, 20);
      const recentAvg = recentSales.reduce((sum, sale) => sum + sale.total, 0) / recentSales.length;
      const olderAvg = olderSales.reduce((sum, sale) => sum + sale.total, 0) / olderSales.length;
      const trend = recentAvg > olderAvg ? 'increasing' : 'decreasing';
      const change = Math.abs(((recentAvg - olderAvg) / olderAvg) * 100);
      
      return `Sales trend is currently ${trend}. The average order value of the last 10 transactions (€${recentAvg.toFixed(2)}) is ${change.toFixed(1)}% ${trend === 'increasing' ? 'higher' : 'lower'} than the previous 10.`;
    }
    
    if (lowerQuestion.includes('filiale') || lowerQuestion.includes('store') || lowerQuestion.includes('standort')) {
      return `Current Store Performance:\n${topStores.map(([store, revenue]) => {
        const storeCount = sales.filter(s => s.store === store).length;
        return `• ${store}: €${revenue.toFixed(2)} (${storeCount} sales, Avg €${(revenue/storeCount).toFixed(2)})`;
      }).join('\n')}`;
    }
    
    // Default response
    return `Based on the current ${sales.length} sales:\n\n• Total Revenue: €${totalRevenue.toFixed(2)}\n• Items Sold: ${totalUnits}\n• Top Category: ${topCategories[0]?.[0] || 'N/A'}\n• Best Performing Store: ${topStores[0]?.[0] || 'N/A'}\n\nFeel free to ask me about specific trends, products, or analyses!`;
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    // Simulate AI processing delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    const response = analyzeSalesData(input);
    
    const assistantMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      type: 'assistant',
      content: response,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, assistantMessage]);
    setIsLoading(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestedQuestions = [
    "What is the current revenue?",
    "Which products sell best?",
    "Show me category trends",
    "How is each store performing?"
  ];

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-primary" />
          Chat with Your Data
        </CardTitle>
        <Badge variant="outline" className="text-xs">
          {sales.length} Sales Available
        </Badge>
      </CardHeader>
      
      <CardContent className="flex-1 flex flex-col p-0">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-80">
          {messages.map((message) => (
            <div 
              key={message.id} 
              className={`flex gap-3 ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.type === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                  <Bot className="h-4 w-4 text-primary-foreground" />
                </div>
              )}
              
              <div className={`max-w-[80%] rounded-lg p-3 ${
                message.type === 'user' 
                  ? 'bg-primary text-primary-foreground' 
                  : 'bg-muted'
              }`}>
                <div className="text-sm whitespace-pre-line">{message.content}</div>
                <div className="text-xs opacity-70 mt-1">
                  {formatTime(message.timestamp)}
                </div>
              </div>
              
              {message.type === 'user' && (
                <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
                  <User className="h-4 w-4 text-accent-foreground" />
                </div>
              )}
            </div>
          ))}
          
          {isLoading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                <Bot className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="bg-muted rounded-lg p-3">
                <div className="text-sm">Analyzing data...</div>
                <div className="flex gap-1 mt-2">
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-100"></div>
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse delay-200"></div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Suggested Questions */}
        {messages.length === 1 && (
          <div className="p-4 border-t">
            <div className="text-sm text-muted-foreground mb-2">Suggested questions:</div>
            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((question, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => setInput(question)}
                  className="text-xs"
                >
                  {question}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask about your sales data..."
              disabled={isLoading}
              className="flex-1"
            />
            <Button 
              onClick={handleSend} 
              disabled={!input.trim() || isLoading}
              size="sm"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}