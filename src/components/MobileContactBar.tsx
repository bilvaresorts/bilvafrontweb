"use client";

import { leadPresets } from "@/lib/lead-presets";
import { site, telHref, whatsappHref } from "@/lib/site";
import { useLead } from "./leads/LeadProvider";
import { ChatIcon, PhoneIcon, cn } from "./ui";
import { WhatsAppGlyph } from "./WhatsApp";

const item = "flex flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold";

/** Fixed to the bottom of the screen on phones. Wider screens keep the round WhatsApp button instead. */
export function MobileContactBar() {
  const { openLead } = useLead();
  const whatsapp = whatsappHref("Hello, I would like to know more about the villas at Bilva Resorts.");
  const [phone] = site.contact.phones;
  return (
    <nav
      aria-label="Contact Bilva Resorts"
      className="fixed inset-x-0 bottom-0 z-40 flex h-16 border-t border-paper/20 shadow-[0_-6px_20px_rgb(0_0_0/0.25)] md:hidden"
    >
      {whatsapp ? (
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={cn(item, "bg-whatsapp text-ink")}>
          <WhatsAppGlyph className="h-5 w-5" />
          WhatsApp
        </a>
      ) : null}
      {phone ? (
        <a href={telHref(phone)} className={cn(item, "bg-white text-ink")}>
          <PhoneIcon className="h-5 w-5" />
          Call
        </a>
      ) : null}
      <button
        type="button"
        aria-haspopup="dialog"
        className={cn(item, "bg-ink text-paper")}
        onClick={() => openLead(leadPresets.mobileBar)}
      >
        <ChatIcon className="h-5 w-5" />
        Enquire now
      </button>
    </nav>
  );
}
