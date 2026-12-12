"use client";

import { ConfirmButton } from "@/components/confirm-button";
import { blockContact, deleteContact } from "./actions";

export function ContactActions({ id, email, blocked }: { id: string; email: string; blocked: boolean }) {
  return (
    <div className="-ml-3 flex sm:ml-0">
      {!blocked && (
        <ConfirmButton
          label="Stop emailing"
          fullLabel={`Stop emailing ${email}`}
          question={`Stop emailing ${email}?`}
          consequence="They'll go on your do-not-email list for good, even if you import them again. You can't undo this."
          action={() => blockContact(id)}
        />
      )}
      <ConfirmButton
        label="Delete"
        fullLabel={`Delete ${email}`}
        question={`Delete ${email}?`}
        consequence={
          blocked
            ? "Their details will be removed. They'll stay on your do-not-email list."
            : "Their details will be removed from every list. You can add them again later by importing them."
        }
        action={() => deleteContact(id)}
      />
    </div>
  );
}
