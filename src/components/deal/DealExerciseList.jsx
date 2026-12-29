import React from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Handshake, Loader2, Pencil, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import ExerciseCard from "@/components/ExerciseCard";
import { DEAL_TYPE } from "@/lib/dealBehindDeal";

export default function DealExerciseList({ level, getProgress, isAdmin, onOpen, onEdit, onDelete }) {
  const { data, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ["exercises", DEAL_TYPE, level],
    queryFn: ({ pageParam }) =>
      base44.entities.Exercise.filter({ type: DEAL_TYPE, level }, { sort: "-created_date", limit: 30, cursor: pageParam }),
    initialPageParam: null,
    getNextPageParam: (page) => (page.has_more ? page.next_cursor : undefined),
  });
  const exercises = data?.pages.flatMap((page) => page.items) ?? [];

  if (isLoading) return <Loader2 className="mx-auto my-16 h-8 w-8 animate-spin text-teal-600" />;
  if (isError) return <p className="py-16 text-center text-red-600">Exercises couldn't be loaded. Please refresh the page.</p>;
  if (exercises.length === 0) {
    return (
      <div className="py-16 text-center text-slate-600">
        <Handshake className="mx-auto mb-4 h-14 w-14 text-slate-300" />
        No exercises yet for this level
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {exercises.map((exercise) => (
          <div key={exercise.id}>
            <ExerciseCard exercise={exercise} progress={getProgress(exercise.id)} onClick={() => onOpen(exercise)} />
            {isAdmin && (
              <div className="mt-1 flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onEdit(exercise)}><Pencil /> Edit</Button>
                <Button variant="ghost" size="sm" onClick={() => onDelete(exercise)}><Trash2 /> Delete</Button>
              </div>
            )}
          </div>
        ))}
      </div>
      {hasNextPage && (
        <Button variant="outline" className="mx-auto mt-6 flex" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
          {isFetchingNextPage ? "Loading..." : "Load more"}
        </Button>
      )}
    </>
  );
}