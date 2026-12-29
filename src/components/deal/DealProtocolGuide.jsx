import React from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DEAL_STEPS } from "@/lib/dealBehindDeal";

export default function DealProtocolGuide({ open, onClose }) {
  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent className="w-full max-w-sm overflow-y-auto">
        <SheetHeader className="text-left pr-6">
          <SheetTitle>Real Deal Protocol</SheetTitle>
          <SheetDescription>Six steps to find the deal behind the deal.</SheetDescription>
        </SheetHeader>
        <ol className="mt-6 space-y-3">
          {DEAL_STEPS.map((step) => (
            <li key={step.number} className="flex gap-3 rounded-lg border p-3">
              <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                {step.number}
              </span>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">{step.label}</p>
                <p className="text-sm text-slate-700">{step.prompt}</p>
                <p className="text-xs italic text-slate-500">{step.hint}</p>
              </div>
            </li>
          ))}
        </ol>
      </SheetContent>
    </Sheet>
  );
}