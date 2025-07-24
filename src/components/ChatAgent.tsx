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
  timestamp: Date;
}

interface ChatAgentProps {
  sales: Sale[];
}

export function ChatAgent({ sales }: ChatAgentProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      type: 'assistant',
      content: 'Hallo! Ich kann Ihnen bei der Analyse Ihrer Live-Verkaufsdaten helfen. Fragen Sie mich nach Trends, Top-Produkten, Umsätzen oder anderen Insights.',
      timestamp: new Date()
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
    if (lowerQuestion.includes('umsatz') || lowerQuestion.includes('revenue') || lowerQuestion.includes('verkauf')) {
      return `Der aktuelle Gesamtumsatz beträgt €${totalRevenue.toFixed(2)} aus ${sales.length} Verkäufen (${totalUnits} verkaufte Artikel). Der durchschnittliche Verkaufswert liegt bei €${(totalRevenue / sales.length || 0).toFixed(2)}.`;
    }
    
    if (lowerQuestion.includes('top') || lowerQuestion.includes('best') || lowerQuestion.includes('erfolg')) {
      return `Top-Produkte nach Umsatz:\n${topProducts.map(([product, revenue], i) => 
        `${i + 1}. ${product}: €${revenue.toFixed(2)}`
      ).join('\n')}\n\nTop-Filialen:\n${topStores.map(([store, revenue], i) => 
        `${i + 1}. ${store}: €${revenue.toFixed(2)}`
      ).join('\n')}`;
    }
    
    if (lowerQuestion.includes('kategorie') || lowerQuestion.includes('category')) {
      return `Umsatz nach Kategorien:\n${topCategories.map(([category, revenue]) => 
        `• ${category}: €${revenue.toFixed(2)} (${((revenue / totalRevenue) * 100).toFixed(1)}%)`
      ).join('\n')}`;
    }
    
    if (lowerQuestion.includes('trend') || lowerQuestion.includes('entwicklung')) {
      const recentSales = sales.slice(0, 10);
      const olderSales = sales.slice(10, 20);
      const recentAvg = recentSales.reduce((sum, sale) => sum + sale.total, 0) / recentSales.length;
      const olderAvg = olderSales.reduce((sum, sale) => sum + sale.total, 0) / olderSales.length;
      const trend = recentAvg > olderAvg ? 'steigend' : 'fallend';
      const change = Math.abs(((recentAvg - olderAvg) / olderAvg) * 100);
      
      return `Der Verkaufstrend ist aktuell ${trend}. Der durchschnittliche Verkaufswert der letzten 10 Transaktionen (€${recentAvg.toFixed(2)}) ist ${change.toFixed(1)}% ${trend === 'steigend' ? 'höher' : 'niedriger'} als die vorherigen 10.`;
    }
    
    if (lowerQuestion.includes('filiale') || lowerQuestion.includes('store') || lowerQuestion.includes('standort')) {
      return `Aktuelle Filial-Performance:\n${topStores.map(([store, revenue]) => {
        const storeCount = sales.filter(s => s.store === store).length;
        return `• ${store}: €${revenue.toFixed(2)} (${storeCount} Verkäufe, Ø €${(revenue/storeCount).toFixed(2)})`;
      }).join('\n')}`;
    }
    
    // Default response
    return `Basierend auf den aktuellen ${sales.length} Verkäufen:\n\n• Gesamtumsatz: €${totalRevenue.toFixed(2)}\n• Verkaufte Artikel: ${totalUnits}\n• Top-Kategorie: ${topCategories[0]?.[0] || 'N/A'}\n• Erfolgreichste Filiale: ${topStores[0]?.[0] || 'N/A'}\n\nFragen Sie mich gerne nach spezifischen Trends, Produkten oder Analysen!`;
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: new Date()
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
      timestamp: new Date()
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
    "Wie ist der aktuelle Umsatz?",
    "Welche Produkte verkaufen sich am besten?",
    "Zeige mir den Kategorie-Trend",
    "Wie performt jede Filiale?"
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
                <div className="text-sm">Analysiere Daten...</div>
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
              placeholder="Fragen Sie nach Ihren Verkaufsdaten..."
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