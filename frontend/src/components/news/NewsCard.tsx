/**
 * NewsCard Component
 * Displays financial news article with clickable link, sentiment indicator, and metadata
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ExternalLink,
  TrendingUp,
  TrendingDown,
  Minus,
  Calendar,
  Newspaper,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { FinancialNewsArticle } from '@/services/newsService';
import {
  formatNewsDate,
  getSentimentColor,
  getCategoryColor,
} from '@/services/newsService';
import { NewsDetailModal } from './NewsDetailModal';

interface NewsCardProps {
  article: FinancialNewsArticle;
  index?: number;
}

export function NewsCard({ article, index = 0 }: NewsCardProps) {
  const [showDetail, setShowDetail] = useState(false);

  // Get sentiment icon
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
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        className="group relative"
      >
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition-all hover:shadow-md dark:border-slate-700 dark:bg-slate-950 cursor-pointer"
          onClick={() => setShowDetail(true)}
        >
          {/* Header with source and date */}
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Newspaper className="w-3.5 h-3.5" />
              <span>{article.source}</span>
              <span>•</span>
              <Calendar className="w-3.5 h-3.5" />
              <span>{formatNewsDate(article.publishedAt)}</span>
            </div>

            {/* Sentiment badge */}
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
          </div>

          {/* Title - clickable link */}
          <div className="group/link mb-2 block">
            <h3 className="line-clamp-2 text-sm font-semibold text-slate-900 transition-colors group-hover/link:text-blue-600 dark:text-slate-50 dark:group-hover/link:text-blue-400">
              {article.title}
            </h3>
          </div>

          {/* Description */}
          <p className="mb-3 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
            {article.description}
          </p>

          {/* Badges and metadata */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Category badge */}
            {article.category && (
              <Badge
                variant="outline"
                className={`text-xs font-medium ${categoryColor.bg} ${categoryColor.text} border-0 ${categoryColor.border} border`}
              >
                {article.category.charAt(0).toUpperCase() + article.category.slice(1)}
              </Badge>
            )}

            {/* Symbol badge */}
            {article.symbol && (
              <Badge
                variant="outline"
                className="border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
              >
                {article.symbol}
              </Badge>
            )}

            {/* Relevance score */}
            {article.relevanceScore && (
              <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">
                Relevance: <span className="font-semibold">{article.relevanceScore}%</span>
              </span>
            )}
          </div>

          {/* External link indicator */}
          <div className="absolute bottom-3 right-3 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <ExternalLink className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
        </div>
      </motion.div>

      {/* Detail modal */}
      <NewsDetailModal
        article={article}
        open={showDetail}
        onOpenChange={setShowDetail}
      />
    </>
  );
}
