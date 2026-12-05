# Testing Checklist

Legend: [x] done and verified, [ ] pending (do before submission)

## Automated (`npm test`, 49 tests, all passing at time of writing)
- [x] Every public route renders (14)
- [x] Every traveller / organizer / admin route renders for the right role (26)
- [x] Logged-out access redirects to login; wrong role shows "Access denied"
- [x] Login validation and demo sign-in
- [x] Booking flow: required-date and phone validation, total ₹38,850 for 2 × ₹18,500 + 5% GST, pending booking with `YTR-` reference saved
- [x] Planner generates itinerary; remove and add activity work
- [x] Budget: add expense persists
- [x] Admin approves pending package; organizer cannot edit another organizer's package
- [x] Reset demo data restores seed
- [x] Production build succeeds (`npm run build`)

## Manual (not yet done, no real browser was used during the build)
- [ ] Visual check on desktop, tablet, phone widths (nav menu, dashboards, tables scroll)
- [ ] Check photos load (placeholders come from picsum.photos); replace with your own/licensed images
- [ ] Click through each button and form once in the browser, including modals and confirm dialogs
- [ ] Reload the page after changes and confirm persistence
- [ ] Browser console free of errors
- [ ] Keyboard navigation and focus visibility
- [ ] Image upload under 250 KB works; larger rejected

## Backend (pending: yours)
- [ ] Postman tests for every endpoint including 400/401/403/404/409 cases
- [ ] Role and ownership tests (organizer A cannot touch organizer B's data)
- [ ] Data persists in MongoDB after refresh/restart
- [ ] Deployment smoke test (live frontend talks to live API)
