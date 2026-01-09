/**
 * NewsWidget Component
 * Displays latest financial news in a compact widget format
 * Can be embedded in dashboard or other pages
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, Newspaper } from 'lucide-react';
import { useFinancialNews } from '@/hooks/useFinancialNews';
import { NewsCard } from './NewsCard';
import type { FinancialNewsArticle } from '@/services/newsService';

interface NewsWidgetProps {
  symbol?: string;
  maxItems?: number;
  showViewAll?: boolean;
}

export function NewsWidget({
  symbol,
  maxItems = 3,
  showViewAll = true,
}: NewsWidgetProps) {
  const { data: allNews = [], isLoading } = useFinancialNews({
    symbol,
  });

  const displayNews = allNews.slice(0, maxItems);

  return (
    <Card className="h-full overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Newspaper className="w-5 h-5" />
          Market News
        </CardTitle>
        {allNews.length > maxItems && showViewAll && (
          <Button
            variant="ghost"
            size="sm"
            className="text-xs"
            asChild
          >
            <a href="/dashboard/alerts">
              View All
              <ArrowRight className="ml-1 w-3 h-3" />
            </a>
          </Button>
        )}
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(maxItems)].map((_, i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded bg-slate-200 dark:bg-slate-800"
              />
            ))}
          </div>
        ) : displayNews.length > 0 ? (
          <div className="space-y-3">
            {displayNews.map((article, index) => (
              <NewsCard
                key={article.id}
                article={article}
                index={index}
              />
            ))}
          </div>
        ) : (
          <div className="flex h-32 items-center justify-center text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No news available
              {symbol && ` for ${symbol}`}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
