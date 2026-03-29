import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import LogicSessionFlow from "./LogicSessionFlow";

export default function LogicSessionDialog({ user, initialLevel, onClose }) {
  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl flex flex-col p-0" style={{ maxHeight: '92vh' }}>
        <DialogHeader className="px-4 pt-4 pb-2 border-b shrink-0">
          <DialogTitle className="text-lg">AI Logic Session</DialogTitle>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto">
          <LogicSessionFlow user={user} initialLevel={initialLevel} onClose={onClose} />
        </div>
      </DialogContent>
    </Dialog>
  );
}