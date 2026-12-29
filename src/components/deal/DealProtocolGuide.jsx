import React, { useState } from "react";
import { ChevronDown, Handshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { DEAL_STEPS } from "@/lib/dealBehindDeal";

export default function DealProtocolGuide({ open, onClose }) {
  const [expanded, setExpanded] = useState(1);

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent className="flex w-full max-w-sm flex-col gap-0 p-0 [&>button]:!bg-transparent [&>button]:text-white">
        <div className="flex items-center gap-2 bg-gradient-to-r from-teal-600 to-emerald-700 p-4 pr-12">
          <Handshake className="h-5 w-5 flex-shrink-0 text-white" />
          <SheetTitle className="text-lg font-bold text-white">Deal Behind the Deal</SheetTitle>
        </div>
        <SheetDescription className="px-4 pt-3 text-xs">
          Answer each step in order. If an answer comes easily, look again.
        </SheetDescription>

        <ol className="flex-1 space-y-3 overflow-y-auto p-4">
          {DEAL_STEPS.map((step) => {
            const isOpen = expanded === step.number;
            return (
              <li key={step.number} className="overflow-hidden rounded-lg border">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpanded(isOpen ? null : step.number)}
                  className="flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-slate-50"
                >
                  <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                    {step.number}
                  </span>
                  <span className="flex-1 text-sm font-semibold text-slate-800">{step.label}</span>
                  <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <div className="space-y-2 bg-slate-50 px-4 pb-4 pt-2">
                    <p className="text-sm font-medium text-slate-700">{step.prompt}</p>
                    <p className="text-xs italic text-slate-500">{step.hint}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        <div className="border-t p-4">
          <Button variant="outline" className="w-full" onClick={onClose}>Close Guide</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}