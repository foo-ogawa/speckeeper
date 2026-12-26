# The review commands. The test runs the region in the project of this folder, without credentials: nothing is judged.

# #region run
npx speckeeper review --dry-run                       # what would be judged, why, and the estimated tokens
npx speckeeper review                                 # judge missing and stale targets
npx speckeeper review --check req-verifiability --target REQ-012 --force
npx speckeeper review --show-packet --target REQ-012  # the exact input, no LLM call
npx speckeeper review --emit packets                  # hand packets to someone else ...
npx speckeeper review ingest packets                  # ... and record their results
npx speckeeper review rebaseline --reason "fixed a typo in the prompt"
npx speckeeper review --prune                         # remove records of checks or targets that are gone
# #endregion
