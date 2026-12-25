# The commands of the Quick Start. The test runs each region in the project of this folder.

# #region scaffold
npx speckeeper scaffold --source requirements.md
# #endregion

# #region validate
# Validate design integrity
npx speckeeper lint

# Check the specs against the sources, with the coverage
npx speckeeper check --coverage

# Analyze change impact
npx speckeeper impact FR-001
# #endregion

# #region prompt
# Inspect the prompt without calling the LLM
npx speckeeper audit-requirements --show-prompt
# #endregion
