import { useState } from "react";
import type { SiteSettings } from "../../content/types";
import { Icon } from "./ui";

/** The two floating buttons: WhatsApp opens the contact list, and the one below goes to Contact Us. */
export function FloatingContacts({ settings }: { settings: SiteSettings }) {
  const [open, setOpen] = useState(false);
  const message = encodeURIComponent(settings.whatsapp_message);
  return (
    <div className="floating-contacts" onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
      <ul id="whatsapp-contacts" aria-label="WhatsApp contacts" data-open={open}>
        {settings.whatsapp_contacts.map((contact) => <li key={contact.number}>
          <a href={`https://wa.me/${contact.number.replace(/\D/g, "")}?text=${message}`} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
            <strong>{contact.name}</strong>
            <span>{contact.number}</span>
          </a>
        </li>)}
      </ul>
      <button type="button" className="whatsapp-float" aria-label="Contact Roofseal on WhatsApp" aria-expanded={open} aria-controls="whatsapp-contacts" onClick={() => setOpen(!open)}>
        <Icon name={open ? "close" : "whatsapp"} />
      </button>
      <a className="contact-float" href="/contact-us" aria-label="Go to Contact Us">
        <svg viewBox="0 0 24 24" width="55%" height="55%" aria-hidden="true">
          <path fill="currentColor" d="M12 3C6.5 3 2 6.7 2 11.25c0 2.4 1.25 4.55 3.25 6.05L4.5 21l4.2-2.05c1.05.3 2.15.45 3.3.45 5.5 0 10-3.65 10-8.15S17.5 3 12 3Z" />
          <path fill="#ee1d24" d="M7 12.5a1.35 1.35 0 1 0 0-2.7 1.35 1.35 0 0 0 0 2.7Zm5 0a1.35 1.35 0 1 0 0-2.7 1.35 1.35 0 0 0 0 2.7Zm5 0a1.35 1.35 0 1 0 0-2.7 1.35 1.35 0 0 0 0 2.7Z" />
        </svg>
      </a>
    </div>
  );
}
