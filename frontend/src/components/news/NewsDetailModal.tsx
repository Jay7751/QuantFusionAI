/**
 * NewsDetailModal Component
 * Shows detailed information about a news article
 */

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ExternalLink,
  TrendingUp,
  TrendingDown,
  Minus,
  Calendar,
  Newspaper,
  X,
} from 'lucide-react';
import type { FinancialNewsArticle } from '@/services/newsService';
import {
  formatNewsDate,
  getSentimentColor,
  getCategoryColor,
} from '@/services/newsService';

interface NewsDetailModalProps {
  article: FinancialNewsArticle | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewsDetailModal({
  article,
  open,
  onOpenChange,
}: NewsDetailModalProps) {
  if (!article) return null;

  const getSentimentIcon = () => {
    switch (article.sentiment) {
      case 'positive':
        return <TrendingUp className="w-4 h-4" />;
      case 'negative':
        return <TrendingDown className="w-4 h-4" />;
      default:
        return <Minus className="w-4 h-4" />;
    }
  };

  const sentimentColor = getSentimentColor(article.sentiment);
  const categoryColor = getCategoryColor(article.category);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-96 overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="pr-8">{article.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Metadata */}
          <div className="space-y-3 border-b pb-4">
            <div className="flex flex-wrap items-center gap-2">
              {/* Source */}
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <Newspaper className="w-4 h-4" />
                <span className="font-medium">{article.source}</span>
              </div>

              {/* Date */}
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <Calendar className="w-4 h-4" />
                <span>{formatNewsDate(article.publishedAt)}</span>
              </div>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap gap-2">
              {/* Category */}
              {article.category && (
                <Badge
                  className={`text-xs font-medium ${categoryColor.bg} ${categoryColor.text} border-0 ${categoryColor.border} border`}
                >
                  {article.category.charAt(0).toUpperCase() + article.category.slice(1)}
                </Badge>
              )}

              {/* Symbol */}
              {article.symbol && (
                <Badge
                  variant="outline"
                  className="border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
                >
                  {article.symbol}
                </Badge>
              )}

              {/* Sentiment */}
              {article.sentiment && (
                <div
                  className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 ${sentimentColor.bg} border ${sentimentColor.border}`}
                >
                  <span className={sentimentColor.text}>{getSentimentIcon()}</span>
                  <span className={`text-xs font-medium capitalize ${sentimentColor.text}`}>
                    {article.sentiment}
                  </span>
                </div>
              )}

              {/* Relevance */}
              {article.relevanceScore && (
                <Badge variant="secondary" className="text-xs">
                  Relevance: {article.relevanceScore}%
                </Badge>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
              Summary
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {article.description}
            </p>
          </div>

          {/* Full content if available */}
          {article.content && (
            <div>
              <h4 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                Full Article
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-wrap">
                {article.content}
              </p>
            </div>
          )}

          {/* Read full article button */}
          {article.url && (
            <div className="flex gap-2 pt-2 border-t">
              <Button
                asChild
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  Read Full Article
                </a>
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
