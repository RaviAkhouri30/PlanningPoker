# 01 · Inception — Privacy and deletion

From the compliance audit of 2026-12-14 (GDPR, with India's DPDP Act in view). The owner answered the
audit's questions and asked for the changes the same day.

## Problem / goal

The site had no privacy policy, no way to delete anything, kept data forever, warned about
confidential data only in the terms, and sent each visitor's IP address to Google for fonts.

## What the owner decided

- Warn before a story is added; what people type is their choice and their responsibility.
- Forget deletes the room permanently.
- Accepting the terms comes before creating a room and before the anonymous sign-in.
- Contact `contact@planningpoker.in`, country India, data stored in India.
- Delete rooms after 12 months without use, with a scheduler if needed.

## User stories

1. As a moderator, when I forget a room it is gone for good, for everyone.
2. As a player, when I forget a room my seat and votes are gone, and my team keeps its room.
3. As a visitor, I can read what is stored, and nobody signs me in before I accept the terms.
4. As someone adding a story, I am reminded not to type anything confidential.
5. As the owner, rooms and guest accounts nobody uses disappear without any work from me.

## Risks

- Deleting is final: only the moderator may delete a room, and the dialog says it is for everyone.
- A wrong "deleted" message is worse than an error, so each message follows a confirmed write.
- Someone who cleared their browser can't prove which guest they were: they write to the contact.
