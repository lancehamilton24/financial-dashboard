# Competitive advantage calculator — metrics migration

Keep all 15 calculated metrics in the frontend until work begins on the competitive advantage calculator. Move them to the backend as part of that feature.

## Migration checklist

- Capture the current annual and quarterly behavior of `apps/web/src/metrics.ts` in regression tests, including fiscal date and currency matching, missing inputs, growth comparisons, and trailing earnings.
- Move the formulas and report alignment into one backend calculation module. Reuse it for both the Calculated metrics tab and the competitive advantage rules.
- Define the results in `packages/api-contracts`. Reuse statement data across requests to avoid duplicate provider calls.
- Compare all 15 results against the frontend using identical reports. Switch the tab to the API and remove the browser formulas once the results agree.
- Keep period selection, display formatting, collapsible sections, and explanations in the frontend.
