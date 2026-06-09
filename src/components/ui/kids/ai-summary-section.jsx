import React, { useState } from "react";
import { generateAISummary } from "@/lib/kidsService";
import KidsButton from "./kids-button";

const AISummarySection = ({
  schoolId,
  classroomId,
  submission,
  onSummaryUpdate,
}) => {
  const [summary, setSummary] = useState(submission.ai_summary || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleGenerateSummary = async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const data = await generateAISummary(
        schoolId,
        classroomId,
        submission.id,
        force,
      );
      setSummary(data.ai_summary);
      if (onSummaryUpdate) {
        onSummaryUpdate(data.ai_summary); // Update parent state, e.g., to refetch submission
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to generate summary.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl border-2 border-border mt-4">
      {/* Header Section */}
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-black flex items-center gap-2">
          AI Summary
        </h3>

        {summary && (
          <KidsButton
            onClick={() => handleGenerateSummary(true)}
            loading={loading}
            variant="ghost"
            size="sm"
            icon="🔄"
          >
            Regenerate Summary
          </KidsButton>
        )}
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-3 rounded-xl mb-3 text-sm border border-red-200">
          ⚠️ {error}
        </div>
      )}

      {!summary ? (
        <div className="text-center py-8 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
          <p className="text-gray-500 mb-4 text-sm">
            No summary available for this submission.
          </p>
          <KidsButton
            onClick={() => handleGenerateSummary(false)}
            loading={loading}
            icon="✨"
            variant="primary"
            size="sm"
          >
            Generate AI Summary
          </KidsButton>
        </div>
      ) : (
        <div className="prose prose-sm max-w-none text-gray-700 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
          {/* Using whitespace-pre-wrap to handle newlines correctly */}
          <div className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
            {summary}
          </div>
        </div>
      )}
    </div>
  );
};

export default AISummarySection;
