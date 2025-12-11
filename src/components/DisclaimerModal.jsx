import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertTriangle } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function DisclaimerModal({ open, onAccept }) {
  const [hasRead, setHasRead] = useState(false);

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col" onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <DialogTitle className="text-2xl">Important Legal Disclaimer</DialogTitle>
              <DialogDescription>Please read carefully before proceeding</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="h-[300px] pr-4 flex-shrink-0">
          <div className="space-y-6 text-slate-700">
            <div>
              <h3 className="font-bold text-lg text-slate-900 mb-2">No Legal Advice</h3>
              <p>
                The information provided here is for informational purposes only and does not constitute legal advice. 
                Laws frequently change, and legal advice must be tailored to the specific facts of a particular situation. 
                Nothing on this website, in this document, or in any communication should be used as a substitute for the 
                advice of a competent attorney licensed to practice in Tennessee.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-lg text-slate-900 mb-2">No Attorney-Client Relationship</h3>
              <p>
                Viewing this information or communicating with ThinkForge does not create an attorney-client relationship. 
                Do not send any confidential information to us unless an attorney-client relationship has been formally 
                established in writing.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-lg text-slate-900 mb-2">Disclaimer of Liability</h3>
              <p>
                By engaging with our services, you understand and agree to assume all risks associated with your participation. 
                You agree to waive and release ThinkForge and its employees, agents, and representatives from any and all 
                liability for injuries, damages, or losses you may sustain as a result of your participation.
              </p>
              <p className="mt-2">
                This waiver includes, but is not limited to, claims based on the negligence of ThinkForge. This app is to 
                be used solely in accordance with applicable law. Under absolutely no circumstances does ThinkForge accept 
                responsibility for use not in accordance with current applicable law. Use of this material signifies and 
                acknowledges the user's agreement to these terms and full acceptance of responsibility.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-lg text-slate-900 mb-2">Important Limitation</h3>
              <p>
                Under Tennessee law, this waiver of liability does not apply to and cannot protect against claims of gross 
                negligence or intentional misconduct.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-lg text-slate-900 mb-2">Governing Law</h3>
              <p>
                This agreement and all related disclaimers are to be construed in accordance with and governed by the laws 
                of the State of Tennessee.
              </p>
            </div>
          </div>
        </ScrollArea>

        <div className="flex-shrink-0 pt-4 border-t mt-4 space-y-4 pb-8">
          <div className="flex items-start gap-3 w-full">
            <Checkbox
              id="acknowledge"
              checked={hasRead}
              onCheckedChange={setHasRead}
              className="mt-1"
            />
            <label
              htmlFor="acknowledge"
              className="text-sm text-slate-700 cursor-pointer leading-relaxed"
            >
              I have read and understand this disclaimer. I acknowledge that I am using ThinkForge for informational 
              and educational purposes only, and I agree to all terms stated above.
            </label>
          </div>
          <Button
            onClick={onAccept}
            disabled={!hasRead}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-3"
          >
            Accept and Continue
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}