import React from "react";
import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import { Button } from "./button";

const Pagination = ({ 
  currentPage, 
  totalPages, 
  onPageChange, 
  hasNext, 
  hasPrevious,
  className = "" 
}) => {
  if (totalPages <= 1) return null;

  const renderPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Logic for ellipsis
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, "ellipsis", totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, "ellipsis", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "ellipsis", currentPage - 1, currentPage, currentPage + 1, "ellipsis", totalPages);
      }
    }

    return pages.map((page, index) => {
      if (page === "ellipsis") {
        return (
          <div key={`ellipsis-${index}`} className="flex items-center justify-center w-9 h-9">
            <MoreHorizontal size={16} className="text-gray-400" />
          </div>
        );
      }

      const isActive = currentPage === page;

      return (
        <Button
          key={page}
          variant={isActive ? "default" : "outline"}
          size="icon"
          onClick={() => onPageChange(page)}
          className={`w-9 h-9 rounded-lg transition-all duration-200 ${
            isActive 
              ? "bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-200" 
              : "hover:bg-gray-100 text-gray-600 border-gray-200"
          }`}
        >
          {page}
        </Button>
      );
    });
  };

  return (
    <div className={`flex items-center justify-center gap-2 mt-8 mb-4 ${className}`}>
      <Button
        variant="outline"
        size="icon"
        disabled={!hasPrevious}
        onClick={() => onPageChange(currentPage - 1)}
        className="w-9 h-9 rounded-lg border-gray-200 text-gray-600 disabled:opacity-50"
      >
        <ChevronLeft size={18} />
      </Button>

      <div className="flex items-center gap-1 mx-1">
        {renderPageNumbers()}
      </div>

      <Button
        variant="outline"
        size="icon"
        disabled={!hasNext}
        onClick={() => onPageChange(currentPage + 1)}
        className="w-9 h-9 rounded-lg border-gray-200 text-gray-600 disabled:opacity-50"
      >
        <ChevronRight size={18} />
      </Button>
    </div>
  );
};

export default Pagination;
