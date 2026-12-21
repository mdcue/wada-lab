# 0002. One source of colour values, joined by name

**Status:** accepted

**Context.** The two raw files disagree in places: the combinations file has an unreliable `index`, and 43 of its hex values are wrong (for example Citrine appears as `#000000`). One colour name differs between the files.

**Decision.** `colors.json` is the only source of colour values. `color_combos.json` says only which colours belong to a plate and in what order. Join by name, with one explicit alias, and fail the build on any unknown name, bad hex or disagreement with `colors.json`'s own reverse index.

**Consequences.** Wrong data cannot reach the interface silently. Five deliberately broken inputs are used to prove the build fails when it should.
