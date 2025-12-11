import React, { useState, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

const ITEMS_PER_PAGE = 50;

export function usePagination(items, itemsPerPage = ITEMS_PER_PAGE) {
  const [currentPage, setCurrentPage] = useState(1);
  
  const totalPages = Math.ceil(items.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedItems = items.slice(startIndex, endIndex);

  return {
    currentPage,
    totalPages,
    paginatedItems,
    setCurrentPage,
    hasNext: currentPage < totalPages,
    hasPrev: currentPage > 1,
    startIndex,
    endIndex: Math.min(endIndex, items.length)
  };
}

export function PaginationControls({ pagination }) {
  const { currentPage, totalPages, setCurrentPage, hasNext, hasPrev, startIndex, endIndex } = pagination;

  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border mt-4">
      <div className="text-sm text-slate-600">
        Showing {startIndex + 1}-{endIndex} of {totalPages * ITEMS_PER_PAGE}
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCurrentPage(p => p - 1)}
          disabled={!hasPrev}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <Badge variant="outline">
          {currentPage} / {totalPages}
        </Badge>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCurrentPage(p => p + 1)}
          disabled={!hasNext}
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

// Progressive rendering for large lists
export function ProgressiveList({ items, renderItem, chunkSize = 20 }) {
  const [renderedCount, setRenderedCount] = useState(chunkSize);

  const visibleItems = useMemo(() => {
    return items.slice(0, renderedCount);
  }, [items, renderedCount]);

  const loadMore = () => {
    setRenderedCount(prev => Math.min(prev + chunkSize, items.length));
  };

  return (
    <>
      {visibleItems.map((item, index) => renderItem(item, index))}
      {renderedCount < items.length && (
        <Button variant="outline" onClick={loadMore} className="w-full mt-4">
          Load More ({items.length - renderedCount} remaining)
        </Button>
      )}
    </>
  );
}

// Virtualized list for very large datasets
export function VirtualizedList({ items, renderItem, itemHeight = 100 }) {
  const [scrollTop, setScrollTop] = useState(0);
  const containerHeight = 600;
  
  const startIndex = Math.floor(scrollTop / itemHeight);
  const endIndex = Math.min(startIndex + Math.ceil(containerHeight / itemHeight) + 1, items.length);
  
  const visibleItems = items.slice(startIndex, endIndex);
  const offsetY = startIndex * itemHeight;

  return (
    <div 
      className="relative overflow-y-auto border rounded-lg" 
      style={{ height: `${containerHeight}px` }}
      onScroll={(e) => setScrollTop(e.target.scrollTop)}
    >
      <div style={{ height: `${items.length * itemHeight}px`, position: 'relative' }}>
        <div style={{ transform: `translateY(${offsetY}px)` }}>
          {visibleItems.map((item, index) => renderItem(item, startIndex + index))}
        </div>
      </div>
    </div>
  );
}