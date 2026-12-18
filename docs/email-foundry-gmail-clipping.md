# Email Foundry — Designing a check-in email within Gmail’s size limits

Portfolio case study brief · Draft · 18 December 2026

**Next step** — Audit the compiled HTML of E2 and E3 before implementing E4. Keep the approved designs intact.

## Editorial angle

A traveller opens a check-in confirmation in Gmail. The boarding passes are ready, but Gmail hides the end of the message behind “View entire message”. What information did the traveller lose sight of, and how much of the original design can we preserve?

Frame this as a design handoff exercise. Treat the approved artwork as a client brief and present the trade-offs a developer would bring back to the designer. Identify the flyadeal example as an independent portfolio concept. No client engagement or endorsement is implied.

## Evidence so far

Gmail web clipped a test delivery of E3. Earlier work reduced compiled HTML by replacing standalone dividers with borders and removing redundant formatting. A smaller build alone cannot establish that the received email displays in full.

The project uses a 95 KiB (97,280 byte) budget for compiled HTML. Keep this internal budget separate from Gmail’s approximate clipping threshold. Record the received result for each tested send. Avoid inferring a universal cutoff from one message.

## Investigation plan

1. **Establish the baseline.** Build E2 (white-label) and E3 (branded) with production asset URLs. Record the revision, scenario and exact output. Locate the last visible section in a clipped Gmail delivery. E2 and E3 have different booking data, so their size difference alone cannot isolate the cost of branding.
2. **Measure the markup.** Identify the largest sections and repeated wrappers, inline styles and Outlook fallbacks. Change one factor per experiment. Vary passenger and segment counts independently where valid. Record the additional bytes per repeated block.
3. **Capture reusable guidance.** Separate general email principles from MJML-specific findings and project-only evidence. Add verified patterns to the relevant development guidance. Automate measurable checks where useful. Consider a Claude Code skill only if the audit proves repeatable across templates.
4. **Apply the findings to E4.** Implement the full custom design using E3’s booking data. Record which guidance Claude applied during implementation and which issues still required manual review. Compare E3 and E4 with the same booking and build settings.
5. **Test content configurations.** Generate the variants below from the same E4 implementation. Omit unselected modules before rendering. CSS-hidden content still adds HTML bytes.
6. **Propose a design revision.** Give Claude Design the measured costs and mobile screenshots. Request a separate, simplified proposal targeting the most expensive structures. Compare it with the original using identical content before combining it with any content reductions.

## Options to present to a client

| E4 variant | What changes | Question |
| --- | --- | --- |
| Full | All approved sections | Can efficient markup preserve the entire brief? |
| Selected offers | Include only one relevant partner offer | How much does removing one offer save? |
| Operational | Omit optional commercial modules | Does the message fit for larger bookings? |

Keep boarding passes, itinerary, connection instructions, passenger details, purchased services, baggage information, help and required legal content available in every variant. Confirm business requirements before recommending omissions.

## Evidence to collect

For each build, record the scenario, enabled modules, compiled HTML bytes, local MIME estimate and actual Gmail result separately. Use a unique subject for each test. Keep screenshots of the clipping point and the fully expanded message with personal details removed.

Check desktop, 375 px and 320 px layouts, blocked images, reading order, contrast and the primary action. Record which inboxes and Outlook versions were actually tested. A browser screenshot cannot verify inbox behaviour.

## Portfolio presentation

Open with the Gmail screenshot and a caption naming the first hidden section. Follow with one measured markup change, a side-by-side comparison of the original and simplified designs, and a compact table showing bytes saved and inbox outcomes.

Close with a client recommendation based on the results. If the full design works across the tested scenarios, keep it and explain when a lighter configuration would help. If clipping persists, identify the smallest tested change that preserves the traveller’s essential tasks. Carry a representative large booking into future design reviews.

## References

- [Email Foundry — HTML size and delivery measurement work](https://github.com/adcortes/email-foundry/pull/23) — internal working reference. Check public access before linking from the article.
- [Mailchimp — Gmail is clipping my email](https://mailchimp.com/help/gmail-is-clipping-my-email/)
- [Klaviyo — Why is my email being clipped?](https://help.klaviyo.com/hc/en-us/articles/115000591251)
