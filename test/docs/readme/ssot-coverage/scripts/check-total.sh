# #region script
#!/bin/sh
# scripts/check-total.sh
# @verifies DS-1, FR-001-01

# Writes the name of the language in the name of the result, and the path of this file in the file attribute
result() {
  if grep -q "$3" "$2"; then failure=''; else failure='<failure/>'; fi
  echo "<testcase name=\"$1 total\" file=\"scripts/check-total.sh\">$failure</testcase>"
}

mkdir -p build
{
  echo '<testsuites><testsuite name="total">'
  result go src/total.go 'func Total('
  result rust src/total.rs 'fn total('
  echo '</testsuite></testsuites>'
} > build/script.xml
# #endregion
