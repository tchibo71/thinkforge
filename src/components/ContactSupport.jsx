import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Mail, Send, CheckCircle2 } from "lucide-react";

export default function ContactSupport({ triggerButton }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;

    setSending(true);
    try {
      // Send email notification to admin
      await base44.integrations.Core.SendEmail({
        from_name: "ThinkForge Contact Form",
        to: "admin@thinkforgeapp.com", // Replace with your actual admin email
        subject: `Contact Form: ${name}`,
        body: `
New contact form submission:

From: ${name}
Email: ${email}

Message:
${message}
        `
      });

      // Send confirmation to user
      await base44.integrations.Core.SendEmail({
        from_name: "ThinkForge",
        to: email,
        subject: "We received your message",
        body: `
Hi ${name},

Thank you for contacting ThinkForge! We've received your message and will get back to you as soon as possible.

Your message:
${message}

Best regards,
The ThinkForge Team
        `
      });

      setSent(true);
      setTimeout(() => {
        setOpen(false);
        setSent(false);
        setName("");
        setEmail("");
        setMessage("");
      }, 2000);
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Failed to send message. Please try emailing us directly at contact@thinkforgeapp.com");
    }
    setSending(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {triggerButton || (
          <Button variant="outline">
            <Mail className="w-4 h-4 mr-2" />
            Contact Us
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5" />
            Contact Support
          </DialogTitle>
          <DialogDescription>
            Have questions or feedback? Send us a message and we'll get back to you soon.
          </DialogDescription>
        </DialogHeader>

        {!sent ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                required
              />
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your.email@example.com"
                required
              />
            </div>

            <div>
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can help..."
                className="min-h-[120px]"
                required
              />
            </div>

            <div className="flex gap-3 justify-end">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={sending}>
                {sending ? (
                  <>Sending...</>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Send Message
                  </>
                )}
              </Button>
            </div>
          </form>
        ) : (
          <div className="py-8 text-center">
            <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Message Sent!</h3>
            <p className="text-slate-600">We'll get back to you soon.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}