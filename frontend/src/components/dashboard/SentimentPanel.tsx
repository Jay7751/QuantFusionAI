import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { useStockSentiment } from '@/hooks/useStockAnalysis';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import {
    ExternalLink,
    MessageSquare,
    Minus,
    Newspaper,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';
import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

interface SentimentPanelProps {
  symbol: string;
}

const SentimentPanel: React.FC<SentimentPanelProps> = ({ symbol }) => {
  const { data: sentiment, loading, error } = useStockSentiment(symbol);

  if (loading) {
    return <Card className="p-6 h-[400px] flex items-center justify-center">Loading sentiment...</Card>;
  }

  if (error || !sentiment) {
    return <Card className="p-6 h-[400px] flex items-center justify-center text-red-500">Sentiment data unavailable</Card>;
  }

  const pieData = [
    { name: 'Positive', value: sentiment.distribution.positive, color: 'hsl(var(--bullish))' },
    { name: 'Neutral', value: sentiment.distribution.neutral, color: 'hsl(var(--neutral))' },
    { name: 'Negative', value: sentiment.distribution.negative, color: 'hsl(var(--bearish))' },
  ];

  const labelConfig: Record<string, { color: string; icon: React.ElementType }> = {
    'Strong Buy': { color: 'text-bullish', icon: TrendingUp },
    'Buy': { color: 'text-bullish', icon: TrendingUp },
    'Hold': { color: 'text-warning', icon: Minus },
    'Sell': { color: 'text-bearish', icon: TrendingDown },
    'Strong Sell': { color: 'text-bearish', icon: TrendingDown },
    // Fallback for unexpected labels
    'Neutral': { color: 'text-warning', icon: Minus },
    'Bullish': { color: 'text-bullish', icon: TrendingUp },
    'Bearish': { color: 'text-bearish', icon: TrendingDown },
  };

  const config = labelConfig[sentiment.label] || labelConfig['Neutral'];
  const LabelIcon = config.icon;

  const getSentimentColor = (score: number) => {
    if (score > 0.3) return 'text-bullish';
    if (score < -0.3) return 'text-bearish';
    return 'text-muted-foreground';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
    >
      <Card className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Market Sentiment</h3>
          </div>
          <Badge className={cn(
            'font-medium',
            sentiment.stability === 'stable' ? 'badge-bullish' :
            sentiment.stability === 'volatile' ? 'badge-bearish' : 'badge-neutral'
          )}>
            {sentiment.stability.toUpperCase()}
          </Badge>
        </div>

        {/* Sentiment Score & Label */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className={cn(
              'w-14 h-14 rounded-full flex items-center justify-center',
              sentiment.overallScore > 0.3 ? 'bg-bullish/10' :
              sentiment.overallScore < -0.3 ? 'bg-bearish/10' : 'bg-secondary'
            )}>
              <LabelIcon className={cn('w-7 h-7', config.color)} />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Overall Sentiment</p>
              <p className={cn('text-2xl font-bold', config.color)}>
                {sentiment.label}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Score</p>
            <p className={cn(
              'text-2xl font-bold font-mono',
              getSentimentColor(sentiment.overallScore)
            )}>
              {sentiment.overallScore > 0 ? '+' : ''}{sentiment.overallScore.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Pie Chart */}
        <div className="flex items-center gap-6 mb-6">
          <div className="w-32 h-32">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={35}
                  outerRadius={50}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    color: 'hsl(var(--foreground))',
                  }}
                  formatter={(value: number) => [`${value}%`, '']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex-1 space-y-2">
            {pieData.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm text-muted-foreground">{item.name}</span>
                </div>
                <span className="text-sm font-semibold font-mono text-foreground">
                  {item.value}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent News */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Newspaper className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Recent News</span>
          </div>
          <div className="space-y-2">
            {sentiment.recentNews.slice(0, 3).map((news, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.1 }}
                className="p-3 rounded-lg bg-secondary/50 hover:bg-secondary/80 transition-colors cursor-pointer group"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                    {news.title}
                  </p>
                  <ExternalLink className="w-3 h-3 text-muted-foreground flex-shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-muted-foreground">{news.source}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{new Date(news.time).toLocaleDateString()}</span>
                    <span className={cn(
                      'text-xs font-medium font-mono',
                      getSentimentColor(news.sentiment)
                    )}>
                      {news.sentiment > 0 ? '+' : ''}{news.sentiment.toFixed(2)}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </Card>
    </motion.div>
  );
};

export default SentimentPanel;
